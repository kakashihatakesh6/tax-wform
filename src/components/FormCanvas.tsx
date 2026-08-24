'use client';

import React, { useRef, useState, useEffect } from 'react';
import { resolvePath } from '../utils/pathResolver';
import { Maximize2, Move, ZoomIn, ZoomOut } from 'lucide-react';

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

interface FormCanvasProps {
  template: 'w9' | 'f1040' | 'w4' | 'w2' | '1099nec';
  annotations: Annotation[];
  onAddAnnotation: (newAnn: Annotation) => void;
  onUpdateAnnotation: (updated: Annotation) => void;
  selectedId: string | null;
  onSelectId: (id: string | null) => void;
  jsonData: unknown;
}

export default function FormCanvas({
  template,
  annotations,
  onAddAnnotation,
  onUpdateAnnotation,
  selectedId,
  onSelectId,
  jsonData,
}: FormCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [drawRect, setDrawRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Dragging / Resizing State
  const [dragState, setDragState] = useState<{
    annId: string;
    type: 'move' | 'resize';
    startX: number;
    startY: number;
    initialBounds: { x: number; y: number; width: number; height: number };
  } | null>(null);

  // Safe path resolving + format application
  const getRenderValue = (ann: Annotation): string => {
    const rawValue = resolvePath(jsonData, ann.binding.path) ?? ann.binding.defaultValue ?? '';
    if (ann.formatting.type === 'boolean') {
      return rawValue ? 'X' : '';
    }
    
    let str = String(rawValue);

    if (ann.formatting.type === 'currency') {
      const num = parseFloat(str) || 0;
      if (ann.formatting.roundToWholeNumber) {
        return `$${Math.round(num).toLocaleString()}`;
      }
      return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }

    if (ann.formatting.type === 'ssn') {
      const clean = str.replace(/\D/g, '');
      if (ann.formatting.combSpacing?.enabled) {
        return clean;
      }
      return clean.length === 9 ? `${clean.slice(0, 3)}-${clean.slice(3, 5)}-${clean.slice(5)}` : str;
    }

    if (ann.formatting.type === 'ein') {
      const clean = str.replace(/\D/g, '');
      if (ann.formatting.combSpacing?.enabled) {
        return clean;
      }
      return clean.length === 9 ? `${clean.slice(0, 2)}-${clean.slice(2)}` : str;
    }

    if (ann.formatting.type === 'date') {
      try {
        const dateObj = new Date(str);
        if (!isNaN(dateObj.getTime())) {
          const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
          const dd = String(dateObj.getDate()).padStart(2, '0');
          const yyyy = dateObj.getFullYear();
          if (ann.formatting.dateFormat === 'YYYY-MM-DD') {
            str = `${yyyy}-${mm}-${dd}`;
          } else if (ann.formatting.dateFormat === 'MMDDYYYY') {
            str = `${mm}${dd}${yyyy}`;
          } else {
            str = `${mm}/${dd}/${yyyy}`;
          }
        }
      } catch (e) {
        // Fall back to original string
      }
    }

    if (ann.formatting.case === 'upper') str = str.toUpperCase();
    if (ann.formatting.case === 'lower') str = str.toLowerCase();

    return str;
  };

  // Convert client cursor coords to container-relative coords
  const getRelativeCoords = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / zoom,
      y: (e.clientY - rect.top) / zoom,
    };
  };

  // Drag to draw box handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // If user clicks a resize handle, let that handle it instead
    if ((e.target as HTMLElement).closest('.drag-handle') || (e.target as HTMLElement).closest('.resize-handle')) {
      return;
    }

    onSelectId(null);
    setIsDrawing(true);
    const coords = getRelativeCoords(e);
    setStartPos(coords);
    setDrawRect({ x: coords.x, y: coords.y, w: 0, h: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDrawing && drawRect) {
      const coords = getRelativeCoords(e);
      const x = Math.min(startPos.x, coords.x);
      const y = Math.min(startPos.y, coords.y);
      const w = Math.abs(coords.x - startPos.x);
      const h = Math.abs(coords.y - startPos.y);
      setDrawRect({ x, y, w, h });
    } else if (dragState && containerRef.current) {
      const coords = getRelativeCoords(e);
      const dx = (coords.x - dragState.startX) / containerRef.current.clientWidth;
      const dy = (coords.y - dragState.startY) / containerRef.current.clientHeight;
      
      const ann = annotations.find(a => a.id === dragState.annId);
      if (!ann) return;

      if (dragState.type === 'move') {
        const nextX = Math.max(0, Math.min(1 - dragState.initialBounds.width, dragState.initialBounds.x + dx));
        const nextY = Math.max(0, Math.min(1 - dragState.initialBounds.height, dragState.initialBounds.y + dy));
        onUpdateAnnotation({
          ...ann,
          bounds: { ...ann.bounds, x: nextX, y: nextY }
        });
      } else if (dragState.type === 'resize') {
        const nextW = Math.max(0.01, Math.min(1 - dragState.initialBounds.x, dragState.initialBounds.width + dx));
        const nextH = Math.max(0.01, Math.min(1 - dragState.initialBounds.y, dragState.initialBounds.height + dy));
        onUpdateAnnotation({
          ...ann,
          bounds: { ...ann.bounds, width: nextW, height: nextH }
        });
      }
    }
  };

  const handleMouseUp = () => {
    if (isDrawing && drawRect && containerRef.current) {
      setIsDrawing(false);
      const wPx = drawRect.w;
      const hPx = drawRect.h;
      
      // Minimum draw size (e.g. 10x10 px) to prevent accidental micro-clicks
      if (wPx > 10 && hPx > 10) {
        const widthPercent = wPx / containerRef.current.clientWidth;
        const heightPercent = hPx / containerRef.current.clientHeight;
        const xPercent = drawRect.x / containerRef.current.clientWidth;
        const yPercent = drawRect.y / containerRef.current.clientHeight;

        const newId = `field_${Date.now()}`;
        const newAnn: Annotation = {
          id: newId,
          label: `Field ${annotations.length + 1}`,
          pageNumber: 1,
          bounds: { x: xPercent, y: yPercent, width: widthPercent, height: heightPercent },
          binding: { path: '' },
          formatting: { type: 'text', align: 'left', fontSize: 10 },
        };
        onAddAnnotation(newAnn);
        onSelectId(newId);
      }
      setDrawRect(null);
    }
    
    if (dragState) {
      setDragState(null);
    }
  };

  // Keyboard controls for fine tuning selected annotation bounds
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedId) return;
      const active = annotations.find(a => a.id === selectedId);
      if (!active) return;

      // Guard: ignore keybind events if focused on input/textarea
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTag === 'input' || targetTag === 'textarea' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }

      const step = e.shiftKey ? 0.002 : 0.01; // fine adjustments with Shift
      let dx = 0;
      let dy = 0;
      let dw = 0;
      let dh = 0;

      if (e.ctrlKey || e.altKey) {
        // Resize Mode
        if (e.key === 'ArrowUp') dh = -step;
        if (e.key === 'ArrowDown') dh = step;
        if (e.key === 'ArrowLeft') dw = -step;
        if (e.key === 'ArrowRight') dw = step;
      } else {
        // Move Mode
        if (e.key === 'ArrowUp') dy = -step;
        if (e.key === 'ArrowDown') dy = step;
        if (e.key === 'ArrowLeft') dx = -step;
        if (e.key === 'ArrowRight') dx = step;
      }

      if (dx !== 0 || dy !== 0 || dw !== 0 || dh !== 0) {
        e.preventDefault();
        onUpdateAnnotation({
          ...active,
          bounds: {
            x: Math.max(0, Math.min(1 - active.bounds.width, active.bounds.x + dx)),
            y: Math.max(0, Math.min(1 - active.bounds.height, active.bounds.y + dy)),
            width: Math.max(0.005, Math.min(1 - active.bounds.x, active.bounds.width + dw)),
            height: Math.max(0.005, Math.min(1 - active.bounds.y, active.bounds.height + dh)),
          }
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, annotations, onUpdateAnnotation]);

  return (
    <div className="flex flex-col h-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl relative select-none">
      {/* Top Controller Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 z-10">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Template Form:</span>
          <span className="text-xs font-bold text-teal-400 bg-teal-950/40 px-2 py-0.5 rounded border border-teal-900/30 uppercase">
            {template === 'w9' 
              ? 'IRS Form W-9' 
              : template === 'f1040' 
              ? 'IRS Form 1040' 
              : template === 'w4' 
              ? 'IRS Form W-4' 
              : template === 'w2' 
              ? 'IRS Form W-2' 
              : 'IRS Form 1099-NEC'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[10px] font-mono text-slate-400 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom(Math.min(2.0, zoom + 0.1))}
            className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas Scroll Area */}
      <div className="flex-1 overflow-auto p-6 flex justify-center items-start">
        <div
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          style={{ width: 680, height: 880, transform: `scale(${zoom})`, transformOrigin: 'top center' }}
          className="relative bg-white shadow-2xl overflow-hidden cursor-crosshair select-none transition-transform duration-100 flex-shrink-0"
        >
          {/* Base Mock Form SVG Graphics */}
          {template === 'w9' ? (
            <W9SvgTemplate />
          ) : template === 'f1040' ? (
            <Form1040SvgTemplate />
          ) : template === 'w4' ? (
            <FormW4SvgTemplate />
          ) : template === 'w2' ? (
            <FormW2SvgTemplate />
          ) : (
            <Form1099NecSvgTemplate />
          )}

          {/* Render Active Annotations Overlays */}
          {annotations.map((ann) => {
            const isSelected = selectedId === ann.id;
            const textVal = getRenderValue(ann);
            
            return (
              <div
                key={ann.id}
                style={{
                  left: `${ann.bounds.x * 100}%`,
                  top: `${ann.bounds.y * 100}%`,
                  width: `${ann.bounds.width * 100}%`,
                  height: `${ann.bounds.height * 100}%`,
                }}
                className={`absolute group cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-2 border-teal-500 bg-teal-500/10 shadow-[0_0_12px_rgba(20,184,166,0.3)] z-30'
                    : 'border border-dashed border-teal-500/40 hover:border-teal-500 hover:bg-teal-500/5 z-20'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectId(ann.id);
                }}
              >
                {/* Overlay Text inside drawing box */}
                <div
                  style={{
                    fontSize: `${ann.formatting.fontSize || 10}px`,
                    color: '#0f172a',
                    fontFamily: 'monospace',
                    fontWeight: 'bold',
                  }}
                  className={`w-full h-full flex items-center p-0.5 leading-none select-none overflow-hidden ${
                    ann.formatting.align === 'center'
                      ? 'justify-center'
                      : ann.formatting.align === 'right'
                      ? 'justify-end text-right'
                      : 'justify-start'
                  }`}
                >
                  {ann.formatting.combSpacing?.enabled && ann.formatting.combSpacing.charCount ? (
                    (() => {
                      const cleanText = textVal.replace(/[^a-zA-Z0-9]/g, '');
                      const chars = cleanText.split('');
                      
                      if (ann.formatting.type === 'ssn') {
                        const gridItems = [
                          chars[0] || '',
                          chars[1] || '',
                          chars[2] || '',
                          '', // gap
                          chars[3] || '',
                          chars[4] || '',
                          '', // gap
                          chars[5] || '',
                          chars[6] || '',
                          chars[7] || '',
                          chars[8] || '',
                        ];
                        return (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '22fr 22fr 22fr 13fr 22fr 22fr 13fr 22fr 22fr 22fr 22fr',
                              width: '100%',
                              height: '100%',
                              textAlign: 'center',
                            }}
                            className="items-center"
                          >
                            {gridItems.map((char, charIdx) => (
                              <span key={charIdx} className="font-mono">
                                {char}
                              </span>
                            ))}
                          </div>
                        );
                      }
                      
                      if (ann.formatting.type === 'ein') {
                        const gridItems = [
                          chars[0] || '',
                          chars[1] || '',
                          '', // gap
                          chars[2] || '',
                          chars[3] || '',
                          chars[4] || '',
                          chars[5] || '',
                          chars[6] || '',
                          chars[7] || '',
                          chars[8] || '',
                        ];
                        return (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '22fr 22fr 12fr 22fr 22fr 22fr 22fr 22fr 22fr 22fr',
                              width: '100%',
                              height: '100%',
                              textAlign: 'center',
                            }}
                            className="items-center"
                          >
                            {gridItems.map((char, charIdx) => (
                              <span key={charIdx} className="font-mono">
                                {char}
                              </span>
                            ))}
                          </div>
                        );
                      }

                      // Standard fallback
                      return (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: `repeat(${ann.formatting.combSpacing.charCount}, 1fr)`,
                            width: '100%',
                            height: '100%',
                            textAlign: 'center',
                          }}
                          className="items-center"
                        >
                          {cleanText
                            .split('')
                            .slice(0, ann.formatting.combSpacing.charCount)
                            .map((char, charIdx) => (
                              <span key={charIdx} className="font-mono">
                                {char}
                              </span>
                            ))}
                        </div>
                      );
                    })()
                  ) : (
                    <span>{textVal}</span>
                  )}
                </div>

                {/* Box Meta-tag badge */}
                <div className="absolute -top-4 left-0 bg-slate-900 text-[8px] font-mono font-bold text-teal-400 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity z-40 truncate max-w-full">
                  {ann.label} ({ann.binding.path || 'unbound'})
                </div>

                {/* Resizing & Drag Handles */}
                {isSelected && (
                  <>
                    {/* Move handle */}
                    <div
                      className="drag-handle absolute -top-2.5 -right-2.5 bg-teal-500 text-white rounded-full p-0.5 shadow hover:scale-110 cursor-move transition-transform"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        const coords = getRelativeCoords(e);
                        setDragState({
                          annId: ann.id,
                          type: 'move',
                          startX: coords.x,
                          startY: coords.y,
                          initialBounds: { ...ann.bounds }
                        });
                      }}
                    >
                      <Move className="w-2.5 h-2.5" />
                    </div>

                    {/* Corner resize handle */}
                    <div
                      className="resize-handle absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-teal-500 border border-white rounded-sm cursor-se-resize shadow"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        const coords = getRelativeCoords(e);
                        setDragState({
                          annId: ann.id,
                          type: 'resize',
                          startX: coords.x,
                          startY: coords.y,
                          initialBounds: { ...ann.bounds }
                        });
                      }}
                    />
                  </>
                )}
              </div>
            );
          })}

          {/* Dotted drawing box overlay */}
          {isDrawing && drawRect && (
            <div
              style={{
                left: drawRect.x,
                top: drawRect.y,
                width: drawRect.w,
                height: drawRect.h,
              }}
              className="absolute border border-dashed border-teal-500 bg-teal-500/5 pointer-events-none z-30"
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Crisp, structured high-fidelity Vector SVGs simulating Tax Forms to mapping coordinates visually

function W9SvgTemplate() {
  return (
    <svg id="tax-form-svg" width="680" height="880" viewBox="0 0 680 880" fill="none" xmlns="http://www.w3.org/2000/svg" className="border border-slate-300">
      <rect width="680" height="880" fill="white" />
      {/* Top segment header */}
      <rect x="20" y="20" width="640" height="80" fill="#f8fafc" stroke="#000" strokeWidth="1.5" />
      <text x="30" y="55" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">Form W-9</text>
      <text x="30" y="72" fontFamily="Helvetica" fontSize="8" fill="black">Request for Taxpayer Identification Number and Certification</text>
      <text x="560" y="50" fontFamily="Helvetica" fontSize="9" fontWeight="bold" fill="black">Department of the Treasury</text>
      <text x="560" y="62" fontFamily="Helvetica" fontSize="8" fill="black">Internal Revenue Service</text>

      {/* Box lines and label fields */}
      {/* 1. Name */}
      <line x1="20" y1="135" x2="660" y2="135" stroke="black" strokeWidth="1" />
      <text x="25" y="115" fontFamily="Helvetica" fontSize="7" fontWeight="bold" fill="#334155">1. Name (as shown on your income tax return). Name is required on this line; do not leave this line blank.</text>

      {/* 2. Business Name */}
      <line x1="20" y1="175" x2="660" y2="175" stroke="black" strokeWidth="1" />
      <text x="25" y="152" fontFamily="Helvetica" fontSize="7" fontWeight="bold" fill="#334155">2. Business name/disregarded entity name, if different from above</text>

      {/* 3. Classification Checkboxes */}
      <line x1="20" y1="260" x2="660" y2="260" stroke="black" strokeWidth="1" />
      <text x="25" y="190" fontFamily="Helvetica" fontSize="7" fontWeight="bold" fill="#334155">3. Check appropriate box for federal tax classification of the person whose name is entered on line 1.</text>
      
      {/* Class Checkbox Grid Mock */}
      <rect x="35" y="205" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="50" y="213" fontFamily="Helvetica" fontSize="7" fill="black">Individual/sole proprietor or single-member LLC</text>
      
      <rect x="35" y="225" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="50" y="233" fontFamily="Helvetica" fontSize="7" fill="black">C Corporation</text>

      <rect x="230" y="225" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="245" y="233" fontFamily="Helvetica" fontSize="7" fill="black">S Corporation</text>

      <rect x="380" y="225" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="395" y="233" fontFamily="Helvetica" fontSize="7" fill="black">Partnership</text>

      {/* 5. Address */}
      <line x1="20" y1="315" x2="660" y2="315" stroke="black" strokeWidth="1" />
      <text x="25" y="275" fontFamily="Helvetica" fontSize="7" fontWeight="bold" fill="#334155">5. Address (number, street, and apt. or suite no.)</text>

      {/* 6. City, State, Zip */}
      <line x1="20" y1="370" x2="660" y2="370" stroke="black" strokeWidth="1" />
      <text x="25" y="330" fontFamily="Helvetica" fontSize="7" fontWeight="bold" fill="#334155">6. City, state, and ZIP code</text>

      {/* Part I Header */}
      <rect x="20" y="400" width="640" height="25" fill="#f1f5f9" stroke="black" strokeWidth="1.2" />
      <text x="30" y="416" fontFamily="Helvetica" fontSize="10" fontWeight="bold" fill="black">Part I - Taxpayer Identification Number (TIN)</text>

      {/* Social Security Number comb structures */}
      <text x="25" y="445" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="black">Social Security Number (SSN)</text>
      {/* 9 columns grids */}
      {[...Array(9)].map((_, i) => (
        <rect key={i} x={35 + i * 25 + (i >= 3 ? 10 : 0) + (i >= 5 ? 10 : 0)} y={460} width="22" height="26" stroke="black" strokeWidth="0.8" fill="none" />
      ))}
      <text x="112" y="478" fontFamily="Helvetica" fontSize="10" fill="black">-</text>
      <text x="172" y="478" fontFamily="Helvetica" fontSize="10" fill="black">-</text>

      {/* Employer Identification Number (EIN) */}
      <text x="380" y="445" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="black">Employer Identification Number (EIN)</text>
      {[...Array(9)].map((_, i) => (
        <rect key={i} x={390 + i * 25 + (i >= 2 ? 12 : 0)} y={460} width="22" height="26" stroke="black" strokeWidth="0.8" fill="none" />
      ))}
      <text x="444" y="478" fontFamily="Helvetica" fontSize="10" fill="black">-</text>

      {/* Part II Signature Section */}
      <rect x="20" y="520" width="640" height="25" fill="#f1f5f9" stroke="black" strokeWidth="1.2" />
      <text x="30" y="536" fontFamily="Helvetica" fontSize="10" fontWeight="bold" fill="black">Part II - Certification</text>
      <text x="25" y="565" fontFamily="Helvetica" fontSize="8" fill="#475569">Under penalties of perjury, I certify that:</text>
      <text x="25" y="580" fontFamily="Helvetica" fontSize="7.5" fill="#475569">1. The number shown on this form is my correct taxpayer identification number...</text>

      <line x1="25" y1="675" x2="350" y2="675" stroke="black" strokeWidth="1" />
      <text x="25" y="690" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Signature of U.S. Person</text>

      <line x1="420" y1="675" x2="620" y2="675" stroke="black" strokeWidth="1" />
      <text x="420" y="690" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Date</text>
    </svg>
  );
}

function Form1040SvgTemplate() {
  return (
    <svg id="tax-form-svg" width="680" height="880" viewBox="0 0 680 880" fill="none" xmlns="http://www.w3.org/2000/svg" className="border border-slate-300">
      <rect width="680" height="880" fill="white" />
      {/* Top Segment Header */}
      <rect x="20" y="20" width="640" height="80" fill="#f8fafc" stroke="#000" strokeWidth="1.5" />
      <text x="30" y="55" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">Form 1040</text>
      <text x="30" y="72" fontFamily="Helvetica" fontSize="8" fill="black">U.S. Individual Income Tax Return</text>
      <text x="560" y="45" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">2025</text>
      
      {/* Filing Status checkboxes */}
      <text x="25" y="115" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Filing Status:</text>
      <rect x="100" y="108" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="115" y="116" fontFamily="Helvetica" fontSize="7" fill="black">Single</text>

      <rect x="170" y="108" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="185" y="116" fontFamily="Helvetica" fontSize="7" fill="black">Married filing jointly</text>

      <rect x="280" y="108" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="295" y="116" fontFamily="Helvetica" fontSize="7" fill="black">Married filing separately</text>

      {/* Taxpayer personal details */}
      <line x1="20" y1="165" x2="660" y2="165" stroke="black" strokeWidth="1" />
      <text x="25" y="140" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Your first name and middle initial</text>
      <text x="350" y="140" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Last name</text>
      <line x1="340" y1="125" x2="340" y2="165" stroke="black" strokeWidth="0.8" />

      {/* SSN Box right */}
      <line x1="480" y1="125" x2="480" y2="165" stroke="black" strokeWidth="0.8" />
      <text x="490" y="140" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Your Social Security Number</text>

      {/* Address details */}
      <line x1="20" y1="210" x2="660" y2="210" stroke="black" strokeWidth="1" />
      <text x="25" y="185" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Home address (number and street). If you have a P.O. box, see instructions.</text>

      <line x1="20" y1="255" x2="660" y2="255" stroke="black" strokeWidth="1" />
      <text x="25" y="230" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">City, town, or post office, state, and ZIP code.</text>

      {/* Table grid rows for mapping values */}
      <rect x="20" y="300" width="640" height="280" stroke="black" strokeWidth="1.2" fill="none" />
      <line x1="20" y1="340" x2="660" y2="340" stroke="black" strokeWidth="1" />
      <text x="30" y="325" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Income Structure</text>
      
      {/* Columns */}
      <line x1="500" y1="300" x2="500" y2="580" stroke="black" strokeWidth="1" />
      <line x1="380" y1="340" x2="380" y2="580" stroke="black" strokeWidth="0.8" />

      {/* Row 1 - Wages */}
      <text x="25" y="365" fontFamily="Helvetica" fontSize="8" fill="black">1a  Wages, salaries, tips, etc. Attach Form(s) W-2</text>
      <text x="480" y="365" fontFamily="Helvetica" fontSize="8" fill="black">1a</text>
      <line x1="20" y1="385" x2="660" y2="385" stroke="black" strokeWidth="0.8" />

      {/* Row 2 - Interest */}
      <text x="25" y="410" fontFamily="Helvetica" fontSize="8" fill="black">2b  Taxable interest</text>
      <text x="480" y="410" fontFamily="Helvetica" fontSize="8" fill="black">2b</text>
      <line x1="20" y1="430" x2="660" y2="430" stroke="black" strokeWidth="0.8" />

      {/* Row 3 - Dividends */}
      <text x="25" y="455" fontFamily="Helvetica" fontSize="8" fill="black">3b  Ordinary dividends</text>
      <text x="480" y="455" fontFamily="Helvetica" fontSize="8" fill="black">3b</text>
      <line x1="20" y1="475" x2="660" y2="475" stroke="black" strokeWidth="0.8" />

      {/* Row 8 - Total Income */}
      <text x="25" y="500" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">9  Total income. Add lines 1z, 2b, 3b, 4b, 5b, 6b, 7, and 8</text>
      <text x="480" y="500" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">9</text>
      <line x1="20" y1="520" x2="660" y2="520" stroke="black" strokeWidth="0.8" />

      {/* Row 11 - Adjusted Gross Income */}
      <text x="25" y="545" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">11  Adjusted gross income</text>
      <text x="480" y="545" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">11</text>
      <line x1="20" y1="565" x2="660" y2="565" stroke="black" strokeWidth="0.8" />
    </svg>
  );
}

function FormW4SvgTemplate() {
  return (
    <svg id="tax-form-svg" width="680" height="880" viewBox="0 0 680 880" fill="none" xmlns="http://www.w3.org/2000/svg" className="border border-slate-300">
      <rect width="680" height="880" fill="white" />
      {/* Top segment header */}
      <rect x="20" y="20" width="640" height="80" fill="#f8fafc" stroke="#000" strokeWidth="1.5" />
      <text x="30" y="55" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">Form W-4</text>
      <text x="30" y="72" fontFamily="Helvetica" fontSize="8" fill="black">Employee's Withholding Certificate</text>
      <text x="560" y="50" fontFamily="Helvetica" fontSize="9" fontWeight="bold" fill="black">Department of the Treasury</text>
      <text x="560" y="62" fontFamily="Helvetica" fontSize="8" fill="black">Internal Revenue Service</text>

      {/* Personal Info Segment */}
      <line x1="20" y1="165" x2="660" y2="165" stroke="black" strokeWidth="1" />
      <text x="25" y="140" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Your first name and middle initial</text>
      <text x="350" y="140" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Last name</text>
      <line x1="340" y1="125" x2="340" y2="165" stroke="black" strokeWidth="0.8" />

      {/* SSN Box */}
      <line x1="480" y1="125" x2="480" y2="165" stroke="black" strokeWidth="0.8" />
      <text x="490" y="140" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Your Social Security Number</text>

      {/* Address */}
      <line x1="20" y1="210" x2="660" y2="210" stroke="black" strokeWidth="1" />
      <text x="25" y="185" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">Home address (number and street). If you have a P.O. box, see instructions.</text>

      <line x1="20" y1="255" x2="660" y2="255" stroke="black" strokeWidth="1" />
      <text x="25" y="230" fontFamily="Helvetica" fontSize="7.5" fontWeight="bold" fill="#334155">City, town, or post office, state, and ZIP code.</text>

      {/* Filing Status checkboxes */}
      <line x1="20" y1="340" x2="660" y2="340" stroke="black" strokeWidth="1" />
      <text x="25" y="278" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Filing Status / Step 1 (c):</text>
      
      {/* Single */}
      <rect x="35" y="308" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="50" y="316" fontFamily="Helvetica" fontSize="7" fill="black">Single or Married filing separately</text>

      {/* Married filing jointly */}
      <rect x="260" y="308" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="275" y="316" fontFamily="Helvetica" fontSize="7" fill="black">Married filing jointly</text>

      {/* Head of household */}
      <rect x="480" y="308" width="10" height="10" stroke="black" strokeWidth="0.8" />
      <text x="495" y="316" fontFamily="Helvetica" fontSize="7" fill="black">Head of household</text>

      {/* Steps 2-4 Mock */}
      <rect x="20" y="360" width="640" height="280" stroke="black" strokeWidth="1.2" fill="none" />
      <text x="30" y="385" fontFamily="Helvetica" fontSize="9" fontWeight="bold" fill="black">Steps 2-4: Adjustments & Multiple Jobs Mock Section</text>
      <text x="35" y="415" fontFamily="Helvetica" fontSize="7.5" fill="#475569">Complete Steps 2-4 only if they apply to you. Otherwise, skip to Step 5.</text>

      {/* Step 5 Signatures */}
      <line x1="25" y1="735" x2="350" y2="735" stroke="black" strokeWidth="1" />
      <text x="25" y="750" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Employee's Signature (Sign Here)</text>

      <line x1="420" y1="735" x2="620" y2="735" stroke="black" strokeWidth="1" />
      <text x="420" y="750" fontFamily="Helvetica" fontSize="8" fontWeight="bold" fill="black">Date</text>
    </svg>
  );
}

function FormW2SvgTemplate() {
  return (
    <svg id="tax-form-svg" width="680" height="880" viewBox="0 0 680 880" fill="none" xmlns="http://www.w3.org/2000/svg" className="border border-slate-300">
      <rect width="680" height="880" fill="white" />
      {/* Top segment header */}
      <rect x="20" y="20" width="640" height="50" fill="#f8fafc" stroke="#000" strokeWidth="1.5" />
      <text x="30" y="48" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">Form W-2</text>
      <text x="120" y="46" fontFamily="Helvetica" fontSize="9" fontWeight="bold" fill="black">Wage and Tax Statement</text>
      <text x="560" y="48" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">2025</text>

      {/* Main Grid structure */}
      <rect x="20" y="90" width="640" height="600" stroke="black" strokeWidth="1.2" fill="none" />
      
      {/* Horizontal divider lines */}
      <line x1="20" y1="150" x2="660" y2="150" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="210" x2="660" y2="210" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="330" x2="660" y2="330" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="390" x2="660" y2="390" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="450" x2="660" y2="450" stroke="black" strokeWidth="0.8" />

      {/* Vertical divider lines */}
      <line x1="340" y1="90" x2="340" y2="690" stroke="black" strokeWidth="1" />

      {/* Labels Left Columns (Moved up to y = grid_line + 11 to avoid overlap) */}
      <text x="25" y="101" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">a  Employee's social security number</text>
      <text x="25" y="161" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">b  Employer identification number (EIN)</text>
      <text x="25" y="221" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">c  Employer's name, address, and ZIP code</text>
      <text x="25" y="341" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">e  Employee's first name and initial, last name</text>
      <text x="25" y="401" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">f  Employee's address and ZIP code</text>

      {/* Labels Right Columns */}
      <text x="345" y="101" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">1  Wages, tips, other compensation</text>
      <text x="345" y="161" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">2  Federal income tax withheld</text>
      <text x="345" y="221" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">3  Social security wages</text>
      <text x="345" y="281" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">4  Social security tax withheld</text>
      <line x1="340" y1="270" x2="660" y2="270" stroke="black" strokeWidth="0.8" />
    </svg>
  );
}

function Form1099NecSvgTemplate() {
  return (
    <svg id="tax-form-svg" width="680" height="880" viewBox="0 0 680 880" fill="none" xmlns="http://www.w3.org/2000/svg" className="border border-slate-300">
      <rect width="680" height="880" fill="white" />
      {/* Top segment header */}
      <rect x="20" y="20" width="640" height="50" fill="#f8fafc" stroke="#000" strokeWidth="1.5" />
      <text x="30" y="48" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">Form 1099-NEC</text>
      <text x="160" y="46" fontFamily="Helvetica" fontSize="9" fontWeight="bold" fill="black">Nonemployee Compensation</text>
      <text x="560" y="48" fontFamily="Helvetica" fontSize="16" fontWeight="bold" fill="black">2025</text>

      {/* Main Grid structure */}
      <rect x="20" y="90" width="640" height="600" stroke="black" strokeWidth="1.2" fill="none" />
      
      {/* Horizontal divider lines */}
      <line x1="20" y1="210" x2="660" y2="210" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="270" x2="660" y2="270" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="330" x2="660" y2="330" stroke="black" strokeWidth="0.8" />
      <line x1="20" y1="390" x2="660" y2="390" stroke="black" strokeWidth="0.8" />

      {/* Vertical divider lines */}
      <line x1="340" y1="90" x2="340" y2="690" stroke="black" strokeWidth="1" />
      <line x1="180" y1="210" x2="180" y2="270" stroke="black" strokeWidth="0.8" />

      {/* Labels Left Columns (Moved up to y = grid_line + 11 to avoid overlap) */}
      <text x="25" y="101" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">PAYER'S name, street address, city, state, ZIP code</text>
      <text x="25" y="221" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">PAYER'S TIN</text>
      <text x="185" y="221" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">RECIPIENT'S TIN</text>
      <text x="25" y="281" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">RECIPIENT'S name</text>
      <text x="25" y="341" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">Street address (including apt. no.)</text>

      {/* Labels Right Columns */}
      <text x="345" y="101" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">1  Nonemployee compensation</text>
      <text x="345" y="221" fontFamily="Helvetica" fontSize="6.5" fontWeight="bold" fill="#334155">4  Federal income tax withheld</text>
      <line x1="340" y1="210" x2="660" y2="210" stroke="black" strokeWidth="0.8" />
    </svg>
  );
}
