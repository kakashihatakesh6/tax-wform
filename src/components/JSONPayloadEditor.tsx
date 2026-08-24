'use client';

import React, { useState, useEffect } from 'react';
import { extractPaths, SchemaPath } from '../utils/pathResolver';
import { Braces, AlertCircle, Copy, Check, Search } from 'lucide-react';

interface JSONPayloadEditorProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (newData: any) => void;
  onSelectPath?: (path: string) => void;
}

export default function JSONPayloadEditor({ initialData, onChange, onSelectPath }: JSONPayloadEditorProps) {
  const [jsonText, setJsonText] = useState(JSON.stringify(initialData, null, 2));
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Extract paths and syntax error dynamically from jsonText
  const { paths, error } = (() => {
    try {
      const parsed = JSON.parse(jsonText);
      return { paths: extractPaths(parsed), error: null };
    } catch (e) {
      const err = e as Error;
      return { paths: [] as SchemaPath[], error: err.message || 'Invalid JSON syntax' };
    }
  })();

  const handleTextChange = (text: string) => {
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      onChange(parsed);
    } catch (e) {
      // Syntax error is derived dynamically from jsonText
    }
  };

  const copyPath = (path: string) => {
    navigator.clipboard.writeText(path);
    setCopiedPath(path);
    if (onSelectPath) {
      onSelectPath(path);
    }
    setTimeout(() => setCopiedPath(null), 1500);
  };

  const filteredPaths = paths.filter((p) =>
    p.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full min-h-0 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950/80 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Braces className="w-5 h-5 text-teal-400" />
          <span className="font-semibold text-slate-100 text-sm">Taxpayer JSON Payload</span>
        </div>
        {error ? (
          <span className="flex items-center gap-1 text-xs text-rose-400 font-medium">
            <AlertCircle className="w-3.5 h-3.5" />
            Syntax Error
          </span>
        ) : (
          <span className="text-xs text-teal-400 font-semibold bg-teal-950/40 px-2 py-0.5 rounded border border-teal-900/30">
            Valid JSON
          </span>
        )}
      </div>

      {/* Editor & Browser Split */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden min-h-0">
        {/* RAW TEXT EDITOR */}
        <div className="flex flex-col min-h-0 border-r border-slate-800">
          <textarea
            value={jsonText}
            onChange={(e) => handleTextChange(e.target.value)}
            className="flex-1 p-4 bg-slate-950 text-teal-300 font-mono text-xs focus:outline-none resize-none leading-relaxed select-text overflow-y-auto"
            spellCheck={false}
          />
          {error && (
            <div className="p-3 bg-rose-950/20 border-t border-rose-900/50 text-rose-300 text-xs font-mono">
              {error}
            </div>
          )}
        </div>

        {/* NESTED PATHS BROWSER */}
        <div className="flex flex-col min-h-0 bg-slate-900">
          <div className="p-3 bg-slate-950/40 border-b border-slate-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search nested paths..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md text-xs text-slate-350 focus:outline-none focus:border-teal-500 transition placeholder:text-slate-650"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {filteredPaths.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No nested elements found.
              </div>
            ) : (
              filteredPaths.map((p) => (
                <div
                  key={p.path}
                  onClick={() => copyPath(p.path)}
                  className="group flex items-center justify-between p-2 rounded-lg bg-slate-950/50 hover:bg-slate-950 border border-slate-850 hover:border-slate-800 cursor-pointer transition-all"
                >
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="font-mono text-[10px] text-teal-400 truncate font-semibold" title={p.path}>
                      {p.path}
                    </span>
                    <span className="text-[10px] text-slate-450 truncate">
                      value: <span className="text-slate-300 font-mono">{String(p.value)}</span>
                    </span>
                  </div>
                  <button title="Copy Path" className="opacity-0 group-hover:opacity-100 flex items-center justify-center p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all">
                    {copiedPath === p.path ? (
                      <Check className="w-3.5 h-3.5 text-teal-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
