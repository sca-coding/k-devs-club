'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { GalleryItem } from '@/lib/types';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { ArrowLeft, Loader2, X, Images } from 'lucide-react';

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [previewItem, setPreviewItem] = useState<GalleryItem | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, 'gallery'), orderBy('order', 'asc'));
        const snap = await getDocs(q);
        const list: GalleryItem[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as GalleryItem);
        });
        setItems(list);
      } catch (err) {
        console.error('Failed to load gallery:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category).filter(Boolean)))];

  const filteredItems =
    activeCategory === 'All'
      ? items
      : items.filter((i) => i.category === activeCategory);

  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-28 pb-20 container mx-auto px-4 sm:px-6 max-w-6xl">
        <div className="mb-6">
          <Link
            href="/#gallery"
            className="inline-flex items-center gap-2 text-sm text-muted-custom hover:text-[#00f2fe] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>

        <h1 className="section-title">
          K{'{devs}'} <span>Gallery</span>
        </h1>
        <p className="section-subtitle">
          Explore all our event highlights, certifications, and team moments.
        </p>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap justify-center gap-2.5 mb-10">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-[#00f2fe] to-[#4facfe] text-black shadow-[0_0_20px_rgba(0,242,254,0.45)]'
                  : 'bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 accent-text animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="glass-card p-12 text-center rounded-2xl">
            <Images className="w-10 h-10 text-[#00f2fe] mx-auto mb-3 opacity-60" />
            <p className="text-muted-custom">No photos found in this category yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                onClick={() => setPreviewItem(item)}
                className="glass-card group rounded-2xl overflow-hidden border border-white/10 hover:border-[#00f2fe]/50 transition-all duration-300 cursor-pointer flex flex-col"
              >
                <div className="relative h-40 sm:h-52 w-full overflow-hidden bg-black/40">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-[10px] font-bold text-[#00f2fe] border border-[#00f2fe]/30">
                    {item.category}
                  </span>
                </div>
                <div className="p-3">
                  <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                    {item.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Lightbox Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-4xl w-full glass-card rounded-2xl overflow-hidden border border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewItem(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-white/20 transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewItem.imageUrl}
              alt={previewItem.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between bg-[#0b0f19]/90 border-t border-white/10">
              <h3 className="text-base font-bold text-white">{previewItem.title}</h3>
              <span className="px-3 py-1 rounded-full bg-[#00f2fe]/15 text-[#00f2fe] text-xs font-bold border border-[#00f2fe]/30">
                {previewItem.category}
              </span>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
