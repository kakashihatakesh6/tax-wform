'use client';

import React from 'react';
import { Settings, AlignLeft, AlignCenter, AlignRight, Type, CheckSquare, Coins, Calendar, ShieldAlert } from 'lucide-react';

interface Annotation {
  id: string;
  label: string;
  pageNumber: number;
  bounds: { x: number; y: number; width: number; height: number };
  binding: { path: string; defaultValue?: string };
  formatting: {
    type: 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'ssn' | 'ein';
    align?: 'left' | 'center' | 'right';
    fontSize?: number;
    fontFamily?: string;
    case?: 'upper' | 'lower' | 'none';
    dateFormat?: string;
    roundToWholeNumber?: boolean;
    combSpacing?: { enabled: boolean; charCount: number };
  };
}

interface InspectorSidebarProps {
  selectedAnnotation: Annotation | null;
  onUpdateAnnotation: (updated: Annotation) => void;
  onDeleteAnnotation: (id: string) => void;
  availablePaths: string[];
}

export default function InspectorSidebar({
  selectedAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  availablePaths,
}: InspectorSidebarProps) {
  if (!selectedAnnotation) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center bg-slate-900 border border-slate-800 rounded-xl">
        <Settings className="w-10 h-10 text-slate-500 mb-3 animate-pulse" />
        <span className="text-sm font-semibold text-slate-300">No Field Selected</span>
        <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
          Click an annotation box on the canvas or create a new one to inspect details.
        </p>
      </div>
    );
  }

  const updateBinding = (fields: Partial<Annotation['binding']>) => {
    onUpdateAnnotation({
      ...selectedAnnotation,
      binding: {
        ...selectedAnnotation.binding,
        ...fields,
      },
    });
  };

  const updateFormatting = (fields: Partial<Annotation['formatting']>) => {
    onUpdateAnnotation({
      ...selectedAnnotation,
      formatting: {
        ...selectedAnnotation.formatting,
        ...fields,
      },
    });
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950/80 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-teal-400" />
          <span className="font-semibold text-slate-100 text-sm">Field Inspector</span>
        </div>
        <button
          onClick={() => onDeleteAnnotation(selectedAnnotation.id)}
          className="text-xs font-semibold px-2 py-1 rounded bg-rose-950/40 border border-rose-900/30 text-rose-450 hover:bg-rose-900 hover:text-white transition-all"
        >
          Delete Box
        </button>
      </div>

      {/* Configuration Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs text-slate-350">
        {/* Field Identity */}
        <div className="space-y-2">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">Field Meta</label>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-slate-400 block mb-1">ID</span>
              <input
                type="text"
                value={selectedAnnotation.id}
                disabled
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-500 font-mono focus:outline-none"
              />
            </div>
            <div>
              <span className="text-slate-300 block mb-1">Label</span>
              <input
                type="text"
                value={selectedAnnotation.label}
                onChange={(e) => onUpdateAnnotation({ ...selectedAnnotation, label: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-teal-500 transition"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Bounds */}
        <div className="space-y-2">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">Normalized Geometry</label>
          <div className="grid grid-cols-4 gap-2 bg-slate-950/40 p-2.5 rounded border border-slate-850 font-mono text-[10px] text-center">
            <div>
              <span className="text-slate-500 block">X</span>
              <span className="text-teal-400 font-semibold">{(selectedAnnotation.bounds.x * 100).toFixed(1)}%</span>
            </div>
            <div>
              <span className="text-slate-500 block">Y</span>
              <span className="text-teal-400 font-semibold">{(selectedAnnotation.bounds.y * 100).toFixed(1)}%</span>
            </div>
            <div>
              <span className="text-slate-500 block">W</span>
              <span className="text-teal-400 font-semibold">{(selectedAnnotation.bounds.width * 100).toFixed(1)}%</span>
            </div>
            <div>
              <span className="text-slate-500 block">H</span>
              <span className="text-teal-400 font-semibold">{(selectedAnnotation.bounds.height * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Data Binding Path */}
        <div className="space-y-2">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">Data Mapping</label>
          <div>
            <span className="text-slate-300 block mb-1">JSON Data Path</span>
            <input
              type="text"
              list="json-paths"
              value={selectedAnnotation.binding.path}
              onChange={(e) => updateBinding({ path: e.target.value })}
              placeholder="e.g. taxpayer.ssn"
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-teal-500 transition font-mono"
            />
            <datalist id="json-paths">
              {availablePaths.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            
            {/* Clickable Quick-Suggestions Badges */}
            {availablePaths.length > 0 && (
              <div className="mt-1.5 space-y-1">
                <span className="text-[9px] text-slate-550 font-bold block select-none">Suggested Paths (Click to bind):</span>
                <div className="flex flex-wrap gap-1 max-h-[64px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-850">
                  {availablePaths.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => updateBinding({ path: p })}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition cursor-pointer select-none ${
                        selectedAnnotation.binding.path === p
                          ? 'bg-teal-950/40 text-teal-400 border-teal-500/30'
                          : 'bg-slate-950 hover:bg-slate-850 text-slate-400 border-slate-850 hover:border-slate-750'
                      }`}
                    >
                      {p.replace('taxpayer.', '')}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div>
            <span className="text-slate-300 block mb-1">Fallback Value</span>
            <input
              type="text"
              value={selectedAnnotation.binding.defaultValue || ''}
              onChange={(e) => updateBinding({ defaultValue: e.target.value })}
              placeholder="Defaults to empty"
              className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-250 focus:outline-none focus:border-teal-500 transition"
            />
          </div>
        </div>

        {/* Formatting Configurations */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider">Formatting Rules</label>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-slate-300 block mb-1">Data Type</span>
              <select
                value={selectedAnnotation.formatting.type}
                onChange={(e) => updateFormatting({ type: e.target.value as 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'ssn' | 'ein' })}
                className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-teal-500 transition"
              >
                <option value="text">Plain Text</option>
                <option value="number">Numeric</option>
                <option value="currency">Currency ($)</option>
                <option value="date">Date</option>
                <option value="boolean">Checkbox (X)</option>
                <option value="ssn">SSN Mask</option>
                <option value="ein">EIN Mask</option>
              </select>
            </div>

            <div>
              <span className="text-slate-300 block mb-1">Text Align</span>
              <div className="flex border border-slate-800 rounded overflow-hidden">
                <button
                  type="button"
                  onClick={() => updateFormatting({ align: 'left' })}
                  className={`flex-1 py-1.5 flex items-center justify-center transition-all ${
                    selectedAnnotation.formatting.align === 'left' ? 'bg-teal-950 text-teal-400' : 'bg-slate-950 text-slate-400 hover:text-slate-250'
                  }`}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateFormatting({ align: 'center' })}
                  className={`flex-1 py-1.5 flex items-center justify-center border-x border-slate-800 transition-all ${
                    selectedAnnotation.formatting.align === 'center' ? 'bg-teal-950 text-teal-400' : 'bg-slate-950 text-slate-400 hover:text-slate-250'
                  }`}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateFormatting({ align: 'right' })}
                  className={`flex-1 py-1.5 flex items-center justify-center transition-all ${
                    selectedAnnotation.formatting.align === 'right' ? 'bg-teal-950 text-teal-400' : 'bg-slate-950 text-slate-400 hover:text-slate-250'
                  }`}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-slate-300 block mb-1">Font Size (pt)</span>
              <input
                type="number"
                value={selectedAnnotation.formatting.fontSize || 10}
                onChange={(e) => updateFormatting({ fontSize: parseInt(e.target.value) || 10 })}
                min="4"
                max="40"
                className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-teal-500 transition"
              />
            </div>
            <div>
              <span className="text-slate-300 block mb-1">Character Case</span>
              <select
                value={selectedAnnotation.formatting.case || 'none'}
                onChange={(e) => updateFormatting({ case: e.target.value as 'upper' | 'lower' | 'none' })}
                className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded text-slate-200 focus:outline-none focus:border-teal-500 transition"
              >
                <option value="none">Standard Case</option>
                <option value="upper">UPPERCASE (IRS)</option>
                <option value="lower">lowercase</option>
              </select>
            </div>
          </div>

          {/* Conditional parameters based on types */}
          {selectedAnnotation.formatting.type === 'currency' && (
            <div className="flex items-center gap-2 p-2 rounded bg-slate-950/40 border border-slate-850">
              <input
                type="checkbox"
                id="round-toggle"
                checked={selectedAnnotation.formatting.roundToWholeNumber || false}
                onChange={(e) => updateFormatting({ roundToWholeNumber: e.target.checked })}
                className="w-3.5 h-3.5 accent-teal-500 cursor-pointer"
              />
              <label htmlFor="round-toggle" className="text-slate-300 cursor-pointer select-none">
                Round to nearest dollar ($)
              </label>
            </div>
          )}

          {/* Comb spacing structure */}
          <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-850 space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="comb-toggle"
                checked={selectedAnnotation.formatting.combSpacing?.enabled || false}
                onChange={(e) =>
                  updateFormatting({
                    combSpacing: {
                      enabled: e.target.checked,
                      charCount: selectedAnnotation.formatting.combSpacing?.charCount || 9,
                    },
                  })
                }
                className="w-3.5 h-3.5 accent-teal-500 cursor-pointer"
              />
              <label htmlFor="comb-toggle" className="text-slate-200 font-semibold cursor-pointer select-none">
                Grid Comb Spacing
              </label>
            </div>
            {selectedAnnotation.formatting.combSpacing?.enabled && (
              <div className="grid grid-cols-2 items-center gap-2 pt-1 border-t border-slate-850/60">
                <span className="text-slate-450">Character Boxes:</span>
                <input
                  type="number"
                  value={selectedAnnotation.formatting.combSpacing.charCount}
                  onChange={(e) =>
                    updateFormatting({
                      combSpacing: {
                        enabled: true,
                        charCount: parseInt(e.target.value) || 1,
                      },
                    })
                  }
                  min="1"
                  max="50"
                  className="w-full px-2 py-1 bg-slate-950 border border-slate-800 rounded text-slate-200 text-center font-mono focus:outline-none focus:border-teal-500"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
