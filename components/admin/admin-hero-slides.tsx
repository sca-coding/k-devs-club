'use client';

import { useEffect, useState } from 'react';
import { Monitor, Smartphone, Upload, Trash2, ArrowLeft, ArrowRight, Loader2, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';

interface HeroSlide {
  id: string;
  imageUrl: string;
  device: 'desktop' | 'mobile';
  order: number;
  objectPosition?: string;
}

export function AdminHeroSlides() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [deviceTab, setDeviceTab] = useState<'desktop' | 'mobile'>('desktop');
  const [uploading, setUploading] = useState(false);

  // Crop / Position preview modal state
  const [adjustingSlide, setAdjustingSlide] = useState<HeroSlide | null>(null);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);
  const [savingPos, setSavingPos] = useState(false);

  async function loadSlides() {
    setLoading(true);
    try {
      const res = await fetch('/api/hero-slides');
      const data = await res.json();
      if (Array.isArray(data.items)) {
        setSlides(data.items);
      }
    } catch {
      toast.error('Failed to load hero slides');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSlides();
  }, []);

  const currentSlides = slides.filter((s) => s.device === deviceTab);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const maxOrder = currentSlides.reduce((m, s) => Math.max(m, s.order ?? 0), 0);
      for (let i = 0; i < files.length; i++) {
        const fd = new FormData();
        fd.append('file', files[i]);
        const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
        const rawText = await upRes.text();
        let upData: any = {};
        try {
          upData = JSON.parse(rawText);
        } catch {
          throw new Error(`Upload failed (${upRes.status}): ${rawText.slice(0, 120)}`);
        }
        if (!upRes.ok || !upData.url) {
          throw new Error(upData.error || 'Upload failed');
        }

        const saveRes = await fetch('/api/hero-slides', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl: upData.url,
            device: deviceTab,
            order: maxOrder + i + 1,
          }),
        });
        if (!saveRes.ok) throw new Error('Failed to save hero slide');
      }
      toast.success(`${files.length} ${deviceTab === 'desktop' ? 'Laptop' : 'Mobile'} slide(s) uploaded!`);
      await loadSlides();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function moveSlide(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= currentSlides.length) return;

    const a = currentSlides[index];
    const b = currentSlides[target];
    const orderA = a.order ?? index;
    const orderB = b.order ?? target;

    try {
      const res = await fetch('/api/hero-slides', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updates: [
            { id: a.id, order: orderB === orderA ? target : orderB },
            { id: b.id, order: orderB === orderA ? index : orderA },
          ],
        }),
      });
      if (!res.ok) throw new Error('Reorder failed');
      await loadSlides();
    } catch {
      toast.error('Failed to reorder slides');
    }
  }

  async function replaceSlide(id: string, file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.url) {
        throw new Error(upData.error || 'Upload failed');
      }
      const patchRes = await fetch('/api/hero-slides', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, imageUrl: upData.url }),
      });
      if (!patchRes.ok) throw new Error('Failed to replace slide');
      toast.success('Photo exchanged! Old photo removed.');
      await loadSlides();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Exchange failed');
    } finally {
      setUploading(false);
    }
  }

  function openAdjuster(slide: HeroSlide) {
    const parts = (slide.objectPosition || '50% 50%').split(' ');
    setPosX(parseInt(parts[0], 10) || 50);
    setPosY(parseInt(parts[1], 10) || 50);
    setAdjustingSlide(slide);
  }

  async function savePosition() {
    if (!adjustingSlide) return;
    setSavingPos(true);
    try {
      const objectPosition = `${posX}% ${posY}%`;
      const res = await fetch('/api/hero-slides', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: adjustingSlide.id, objectPosition }),
      });
      if (!res.ok) throw new Error('Failed to save position');
      toast.success('Screen crop position saved!');
      setAdjustingSlide(null);
      await loadSlides();
    } catch {
      toast.error('Failed to save position');
    } finally {
      setSavingPos(false);
    }
  }

  async function deleteSlide(id: string) {
    if (!confirm('Remove this slide from landing page?')) return;
    try {
      const res = await fetch(`/api/hero-slides?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Slide removed');
      setSlides((prev) => prev.filter((s) => s.id !== id));
    } catch {
      toast.error('Failed to remove slide');
    }
  }

  return (
    <div className="glass-card p-6 rounded-2xl border border-[#00f2fe]/30 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            {deviceTab === 'desktop' ? (
              <Monitor className="w-5 h-5 text-[#00f2fe]" />
            ) : (
              <Smartphone className="w-5 h-5 text-[#00f2fe]" />
            )}
            Landing Page Hero Slides (Laptop &amp; Mobile)
          </h2>
          <p className="text-xs text-muted-custom mt-1">
            Set separate background slideshow photos for Laptop/Desktop and Mobile screens.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDeviceTab('desktop')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              deviceTab === 'desktop'
                ? 'bg-[#00f2fe] text-black shadow-[0_0_15px_rgba(0,242,254,0.4)]'
                : 'bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10'
            }`}
          >
            <Monitor className="w-4 h-4" /> Laptop ({slides.filter((s) => s.device === 'desktop').length})
          </button>
          <button
            type="button"
            onClick={() => setDeviceTab('mobile')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              deviceTab === 'mobile'
                ? 'bg-[#00f2fe] text-black shadow-[0_0_15px_rgba(0,242,254,0.4)]'
                : 'bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10'
            }`}
          >
            <Smartphone className="w-4 h-4" /> Mobile ({slides.filter((s) => s.device === 'mobile').length})
          </button>
        </div>
      </div>

      <label className="flex flex-col items-center justify-center w-full p-5 border-2 border-dashed border-white/20 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] hover:border-[#00f2fe]/50 transition-all cursor-pointer">
        {uploading ? (
          <Loader2 className="w-7 h-7 text-[#00f2fe] animate-spin mb-1" />
        ) : (
          <Upload className="w-7 h-7 text-[#00f2fe] mb-1" />
        )}
        <span className="text-xs sm:text-sm font-semibold text-white">
          {uploading
            ? 'Uploading slides...'
            : `Upload ${deviceTab === 'desktop' ? 'Laptop / Desktop' : 'Mobile'} Hero Slides (Multiple)`}
        </span>
        <input
          type="file"
          multiple
          accept="image/*"
          disabled={uploading}
          onChange={handleUpload}
          className="hidden"
        />
      </label>

      {loading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="w-6 h-6 accent-text animate-spin" />
        </div>
      ) : currentSlides.length === 0 ? (
        <p className="text-xs text-muted-custom text-center py-4">
          No {deviceTab === 'desktop' ? 'Laptop' : 'Mobile'} hero slides uploaded yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {currentSlides.map((slide, idx) => (
            <div
              key={slide.id}
              className="bg-black/40 border border-white/15 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="relative h-28 w-full bg-black">
                <img
                  src={slide.imageUrl}
                  alt=""
                  style={{ objectPosition: slide.objectPosition || '50% 50%' }}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-bold text-[#00f2fe]">
                  #{idx + 1}
                </span>
              </div>
              <div className="p-2 flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => moveSlide(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-gray-300 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSlide(idx, 1)}
                  disabled={idx === currentSlides.length - 1}
                  className="p-1.5 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-gray-300 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openAdjuster(slide)}
                  className="p-1.5 rounded bg-white/5 hover:bg-amber-500/20 text-amber-400 cursor-pointer"
                  title="Preview & Adjust Crop"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
                <label
                  className="p-1.5 rounded bg-white/5 hover:bg-[#00f2fe]/20 text-[#00f2fe] cursor-pointer"
                  title="Exchange / Replace Photo"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={(e) => e.target.files?.[0] && replaceSlide(slide.id, e.target.files[0])}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => deleteSlide(slide.id)}
                  className="p-1.5 rounded bg-white/5 hover:bg-red-500/20 text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Mobile / Laptop Screen Preview & Crop Position Modal */}
      {adjustingSlide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setAdjustingSlide(null)}
        >
          <div
            className="glass-card max-w-lg w-full p-6 rounded-2xl border border-white/15 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                {adjustingSlide.device === 'mobile' ? (
                  <Smartphone className="w-4 h-4 text-[#00f2fe]" />
                ) : (
                  <Monitor className="w-4 h-4 text-[#00f2fe]" />
                )}
                {adjustingSlide.device === 'mobile' ? 'Mobile Screen Preview & Crop' : 'Laptop Screen Preview & Crop'}
              </h3>
              <button
                type="button"
                onClick={() => setAdjustingSlide(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Screen Frame Preview */}
            <div className="flex justify-center">
              <div
                className={`relative overflow-hidden rounded-2xl border-2 border-[#00f2fe]/50 bg-black shadow-2xl ${
                  adjustingSlide.device === 'mobile'
                    ? 'w-[210px] h-[373px]'
                    : 'w-full aspect-video'
                }`}
              >
                <img
                  src={adjustingSlide.imageUrl}
                  alt="Preview"
                  style={{ objectPosition: `${posX}% ${posY}%` }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-[#0b0f19]/35 pointer-events-none flex items-center justify-center p-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/80 bg-black/50 px-2.5 py-1 rounded-full">
                    Live {adjustingSlide.device === 'mobile' ? 'Phone' : 'Laptop'} View
                  </span>
                </div>
              </div>
            </div>

            {/* Slide / Crop Sliders */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs text-gray-300 mb-1">
                  <span>Horizontal Slide (Left ↔ Right)</span>
                  <span className="text-[#00f2fe] font-bold">{posX}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={posX}
                  onChange={(e) => setPosX(Number(e.target.value))}
                  className="w-full accent-[#00f2fe] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-gray-300 mb-1">
                  <span>Vertical Slide (Top ↕ Bottom)</span>
                  <span className="text-[#00f2fe] font-bold">{posY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={posY}
                  onChange={(e) => setPosY(Number(e.target.value))}
                  className="w-full accent-[#00f2fe] cursor-pointer"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdjustingSlide(null)}
                className="px-4 py-2 rounded-lg bg-white/5 text-gray-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePosition}
                disabled={savingPos}
                className="btn-primary px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {savingPos && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Crop Position
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
