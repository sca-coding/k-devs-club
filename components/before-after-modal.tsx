'use client';

import { useState } from 'react';
import { X, ZoomIn, ZoomOut, Sparkles } from 'lucide-react';

interface BeforeAfterModalProps {
  originalUrl: string;
  enhancedUrl: string;
  modelUsed?: string;
  onClose: () => void;
}

export function BeforeAfterModal({
  originalUrl,
  enhancedUrl,
  modelUsed,
  onClose,
}: BeforeAfterModalProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [zoom, setZoom] = useState(1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="glass-card max-w-3xl w-full p-5 sm:p-6 rounded-2xl border border-white/15 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00f2fe]" />
              Before &amp; After AI Enhancement
            </h3>
            {modelUsed && (
              <p className="text-[11px] text-muted-custom mt-0.5">
                Pipeline: <span className="text-[#00f2fe] font-semibold">{modelUsed}</span>
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-white w-10 text-center">{zoom}x</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Interactive Comparison Container */}
        <div className="relative w-full h-[55vh] rounded-xl overflow-hidden bg-black border border-white/10 select-none">
          {/* Enhanced (After) Full Layer */}
          <img
            src={enhancedUrl}
            alt="Enhanced"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            className="absolute inset-0 w-full h-full object-contain transition-transform duration-200"
          />

          {/* Original (Before) Clipped Layer */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          >
            <img
              src={originalUrl}
              alt="Original"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              className="absolute inset-0 w-full h-full object-contain transition-transform duration-200"
            />
          </div>

          {/* Vertical Divider Line */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#00f2fe] shadow-[0_0_10px_#00f2fe] pointer-events-none"
            style={{ left: `${sliderPos}%` }}
          />

          {/* Labels */}
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 text-[10px] font-bold text-gray-300 border border-white/15">
            BEFORE (Original)
          </span>
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#00f2fe]/20 text-[10px] font-bold text-[#00f2fe] border border-[#00f2fe]/40">
            AFTER (Enhanced)
          </span>
        </div>

        {/* Slider Control */}
        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={100}
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            className="w-full accent-[#00f2fe] cursor-pointer"
          />
          <p className="text-[11px] text-center text-muted-custom">
            Slide left or right to compare Original vs Enhanced quality
          </p>
        </div>
      </div>
    </div>
  );
}
