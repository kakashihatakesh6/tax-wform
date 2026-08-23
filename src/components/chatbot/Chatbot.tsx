'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Trash2, Bot, User, Check, Copy, AlertCircle, RefreshCw } from 'lucide-react';
import { ChatMessage, Annotation, ChatContext, ChatbotAction } from '../../lib/ai/types';

interface ChatbotProps {
  template: 'w9' | 'f1040';
  annotations: Annotation[];
  jsonData: unknown;
  selectedAnnotation: Annotation | null;
  onApplyAction?: (action: ChatbotAction) => void;
}

// Sub-component to render code blocks with syntax look and quick copy button
function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="my-2 border border-slate-800 rounded-lg overflow-hidden bg-slate-950 font-mono text-[11px] text-slate-300">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[10px] text-slate-500 font-semibold select-none">
        <span>{language || 'code'}</span>
        <button
          onClick={handleCopy}
          type="button"
          className="flex items-center gap-1 hover:text-slate-300 transition focus:outline-none"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto select-text leading-normal">
        <code>{code.trim()}</code>
      </pre>
    </div>
  );
}

// Sub-component to parse simple markdown formatting (paragraphs, bolding, inline code, lists)
function FormattedMessage({ content }: { content: string }) {
  // Regex to split on code blocks: ```[lang]\n[code]```
  const parts = content.split(/(```[\s\S]*?```)/g);

  const formatInlineText = (text: string): string => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-950 font-mono text-[10px] text-teal-400 border border-slate-800">$1</code>')
      .replace(/\n/g, '<br />');
  };

  return (
    <div className="space-y-2 text-xs leading-relaxed text-slate-300">
      {parts.map((part, index) => {
        if (part.startsWith('```')) {
          const match = part.match(/```(\w*)\n([\s\S]*?)```/);
          const lang = match ? match[1] : '';
          const code = match ? match[2] : part.slice(3, -3);
          return <CodeBlock key={index} language={lang} code={code} />;
        }

        // Render plain text with inline tags
        return (
          <p
            key={index}
            className="break-words font-sans"
            dangerouslySetInnerHTML={{ __html: formatInlineText(part) }}
          />
        );
      })}
    </div>
  );
}

export default function Chatbot({
  template,
  annotations,
  jsonData,
  selectedAnnotation,
  onApplyAction,
}: ChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Hi! I am your Instead Specification Co-Pilot. Ask me anything about this tax form, mapping paths, bounds, or how to generate ReportLab/pdf-lib compilation code!',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Handle textarea height auto-scaling
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  const handleClearHistory = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Conversation history cleared. Workspace context remains active. How can I help you next?',
      },
    ]);
    setErrorMsg(null);
  };

  const handleSend = async (e?: React.FormEvent, overrideValue?: string) => {
    if (e) e.preventDefault();
    const query = overrideValue || inputValue;
    if (!query.trim() || isLoading) return;

    const userMessageContent = query.trim();
    if (!overrideValue) {
      setInputValue('');
    }
    setErrorMsg(null);

    const newMessages: ChatMessage[] = [
      ...messages,
      { role: 'user', content: userMessageContent },
    ];

    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Gather active workspace context
      const context: ChatContext = {
        template,
        annotations,
        jsonData,
        selectedAnnotation,
      };

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: newMessages,
          context,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Readable stream is not supported by the browser.');
      }

      // Add a blank placeholder assistant message for streaming
      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      const decoder = new TextDecoder();
      let assistantResponseText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const textChunk = decoder.decode(value, { stream: true });
        // eslint-disable-next-line react-hooks/immutability
        assistantResponseText += textChunk;

        // Progressively stream text into the last message item
        setMessages((prev) => {
          const updated = [...prev];
          if (updated.length > 0) {
            updated[updated.length - 1] = {
              role: 'assistant',
              content: assistantResponseText,
            };
          }
          return updated;
        });
      }

      // Parse action tags from the final response text when stream completes
      const match = assistantResponseText.match(/<apply_action>([\s\S]*?)<\/apply_action>/);
      if (match && match[1]) {
        try {
          const actionObj = JSON.parse(match[1].trim());
          if (actionObj && onApplyAction) {
            if (Array.isArray(actionObj)) {
              actionObj.forEach((action) => {
                if (action && action.action) {
                  onApplyAction(action);
                }
              });
            } else if (actionObj.action) {
              onApplyAction(actionObj);
            }
          }
        } catch (parseError) {
          console.error('Failed to parse applied action JSON:', parseError);
        }
      }


    } catch (err) {
      console.error('Chat error:', err);
      const error = err as Error;
      setErrorMsg(error.message || 'Failed to retrieve response from co-pilot.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0B0F19] rounded-lg border border-slate-800 overflow-hidden shadow-2xl">
      {/* Chat header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 select-none">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-teal-400" />
          <span className="text-xs font-bold text-slate-200">Specification Co-Pilot</span>
        </div>
        <button
          onClick={handleClearHistory}
          type="button"
          title="Clear Conversation History"
          className="p-1 text-slate-500 hover:text-slate-300 hover:bg-slate-800 rounded transition focus:outline-none"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {messages.map((msg, index) => {
          const isAssistant = msg.role === 'assistant';
          return (
            <div
              key={index}
              className={`flex gap-3 ${isAssistant ? 'justify-start' : 'justify-end'}`}
            >
              {isAssistant && (
                <div className="w-6 h-6 rounded-lg bg-teal-950/40 border border-teal-500/20 flex items-center justify-center flex-shrink-0 text-teal-400 select-none">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl border text-xs shadow ${
                  isAssistant
                    ? 'bg-slate-900/60 border-slate-850/80 text-slate-100 rounded-tl-none'
                    : 'bg-slate-800 border-slate-700 text-slate-100 rounded-tr-none'
                }`}
              >
                {!isAssistant && (
                  <div className="flex items-center gap-1.5 mb-1 text-[9px] text-slate-400 font-bold select-none">
                    <User className="w-2.5 h-2.5" />
                    <span>You</span>
                  </div>
                )}
                {isAssistant && msg.content === '' ? (
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold select-none">
                    <RefreshCw className="w-3 h-3 animate-spin text-teal-500" />
                    <span>Streaming response...</span>
                  </div>
                ) : (
                  <FormattedMessage content={msg.content} />
                )}
              </div>
            </div>
          );
        })}

        {messages.length === 1 && !isLoading && (
          <div className="mt-4 pt-4 border-t border-slate-800/60 space-y-2.5 animate-fadeIn">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Suggested Questions</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: '✍️ Bind W-9 Signature', query: 'Directly add the signature and signature date fields to Form W-9' },
                { label: '📄 Bind W-9 Profile', query: 'Directly add the legal name, address, and city fields to Form W-9' },
                { label: '⚙️ Format Selected Field', query: 'Update my selected annotation to be uppercase, centered, and font size 12' },
                { label: '🔍 Review Annotations', query: 'Review my current annotations. Are there any errors or missing fields?' },
                { label: '🛠️ TS pdf-lib compiler', query: 'Generate a TypeScript function using pdf-lib to compile and burn my active annotations on a blank PDF.' },
                { label: '🐍 Python ReportLab compiler', query: 'Generate Python ReportLab code for compiling my current annotations.' }
              ].map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    handleSend(undefined, s.query);
                  }}
                  className="p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/20 hover:bg-slate-800/60 hover:border-slate-700 text-[10px] leading-snug text-slate-350 text-left hover:text-slate-100 transition cursor-pointer active:scale-[0.98]"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error notification badge */}
        {errorMsg && (
          <div className="flex gap-2 p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-red-200 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
            <div className="space-y-1">
              <p className="font-bold">Execution Error</p>
              <p className="text-[11px] leading-relaxed text-red-350">{errorMsg}</p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <form onSubmit={handleSend} className="p-3 bg-slate-900 border-t border-slate-800">
        <div className="flex gap-2 items-end">
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              selectedAnnotation
                ? `Ask about field "${selectedAnnotation.label}"...`
                : 'Ask about paths, specs, formats...'
            }
            disabled={isLoading}
            className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500/50 resize-none max-h-[120px] transition scrollbar-none"
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className={`p-2.5 rounded-lg flex items-center justify-center transition-all ${
              isLoading || !inputValue.trim()
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-850'
                : 'bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold active:scale-95 shadow shadow-teal-500/10'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
