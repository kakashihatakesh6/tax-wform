import Groq from 'groq-sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { ChatMessage } from './types';

export interface LLMResponseStream {
  stream: ReadableStream;
  provider: 'groq' | 'gemini';
}

/**
 * Invokes the LLM to get a streaming response, with Groq as primary and Gemini as fallback.
 * Uses client-side conversation history + system prompt.
 */
export async function getLLMResponseStream(
  systemPrompt: string,
  messages: ChatMessage[],
  userMessage: string
): Promise<LLMResponseStream> {
  const hasGroq = !!process.env.GROQ_API_KEY;
  const hasGemini = !!process.env.GEMINI_API_KEY;

  if (!hasGroq && !hasGemini) {
    throw new Error('No LLM API keys configured. Please configure GROQ_API_KEY or GEMINI_API_KEY in your .env file.');
  }

  // Fallback to Gemini if Groq is unconfigured or fails
  const runGemini = async (): Promise<LLMResponseStream> => {
    if (!hasGemini) {
      throw new Error('Groq failed/unconfigured, and Gemini fallback is missing GEMINI_API_KEY.');
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    // Map role format: Gemini chat requires roles to be 'user' or 'model'
    const geminiHistory = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    // Use default reliable model for text generation
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const chat = model.startChat({
      history: geminiHistory,
      systemInstruction: systemPrompt,
    });

    const resultStream = await chat.sendMessageStream(userMessage);
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of resultStream.stream) {
            const text = chunk.text();
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return { stream: readable, provider: 'gemini' };
  };

  if (hasGroq) {
    try {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
      const groqMessages = [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ] as any[];

      const model = process.env.GROQ_MODEL || 'llama-3.1-70b-versatile';

      const completionStream = await groq.chat.completions.create({
        messages: groqMessages,
        model: model,
        stream: true,
      });

      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of completionStream) {
              const text = chunk.choices[0]?.delta?.content || '';
              if (text) {
                controller.enqueue(encoder.encode(text));
              }
            }
            controller.close();
          } catch (err) {
            controller.error(err);
          }
        },
      });

      return { stream: readable, provider: 'groq' };
    } catch (groqError) {
      console.error('Groq connection failed, falling back to Gemini:', groqError);
      return runGemini();
    }
  }

  // Fallback if GROQ_API_KEY is not defined in the environment
  return runGemini();
}
