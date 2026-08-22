import { NextRequest, NextResponse } from 'next/server';
import { getLLMResponseStream } from '../../../lib/ai/llm';
import { sanitizeContext } from '../../../lib/ai/context';
import { SYSTEM_PROMPT } from '../../../lib/ai/prompts';
import { ChatMessage, ChatContext } from '../../../lib/ai/types';

// Rate limiting & abuse protection thresholds
const MAX_MESSAGE_LENGTH = 3000;
const MAX_HISTORY_LENGTH = 15; // keep last 15 messages max

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, context } = body as {
      messages: ChatMessage[];
      context?: ChatContext;
    };

    // 1. Basic request validation
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request: messages array is required and cannot be empty.' },
        { status: 400 }
      );
    }

    const latestMessage = messages[messages.length - 1];
    if (!latestMessage || !latestMessage.content || latestMessage.role !== 'user') {
      return NextResponse.json(
        { error: 'Invalid request: last message must be from user.' },
        { status: 400 }
      );
    }

    // 2. Validate input size (Abuse prevention)
    if (latestMessage.content.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message is too long. Maximum characters allowed is ${MAX_MESSAGE_LENGTH}.` },
        { status: 400 }
      );
    }

    // Trim history length to fit limits
    const trimmedHistory = messages.slice(0, -1).slice(-MAX_HISTORY_LENGTH);
    const userMessageContent = latestMessage.content.trim();

    // 3. Sanitizing Context
    let contextString = '';
    if (context) {
      const sanitized = sanitizeContext(context, userMessageContent);
      contextString = `
---
[WORKSPACE CONTEXT]
Active Template: ${sanitized.template || 'None'}
Selected Field (selectedAnnotation): ${
        sanitized.selectedAnnotation 
          ? JSON.stringify(sanitized.selectedAnnotation, null, 2) 
          : 'None selected'
      }
Active Annotation Specs (annotations): ${
        sanitized.annotations 
          ? JSON.stringify(sanitized.annotations, null, 2) 
          : 'None loaded'
      }
Taxpayer Payload (jsonData): ${
        sanitized.jsonData 
          ? JSON.stringify(sanitized.jsonData, null, 2) 
          : 'None loaded'
      }
---
`;
    }

    const finalSystemPrompt = `${SYSTEM_PROMPT}\n${contextString}`;

    // 4. Invoke LLM Response Stream
    const { stream, provider } = await getLLMResponseStream(
      finalSystemPrompt,
      trimmedHistory,
      userMessageContent
    );

    // Return ReadableStream response
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'x-llm-provider': provider,
      },
    });

  } catch (error: unknown) {
    console.error('API /api/chat error:', error);
    
    const err = error as Error;
    // Safety guard: Never expose raw stack traces or internal secrets
    const userFriendlyError = err.message && err.message.includes('API key')
      ? 'LLM Service authorization error. Please check your server environment keys.'
      : 'An error occurred on the server side while generating the co-pilot response.';
      
    return NextResponse.json(
      { error: userFriendlyError },
      { status: 500 }
    );
  }
}
