'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { GalleryItem } from '@/lib/types';
import { ArrowRight } from 'lucide-react';

export function GalleryPreview() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/gallery', { cache: 'no-store' });
        const data = await res.json();
        if (Array.isArray(data.items)) {
          const all: GalleryItem[] = data.items;
          const events = all.filter((i) => i.category?.toLowerCase() === 'event');
          const others = all.filter((i) => i.category?.toLowerCase() !== 'event');
          setItems([...events, ...others].slice(0, 4));
        }
      } catch (err) {
        console.error('Failed to load gallery preview:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <section id="gallery" className="container mx-auto px-4 sm:px-6 py-16 sm:py-20 max-w-6xl">
      <h2 className="section-title">
        Event &amp; Certification <span>Gallery</span>
      </h2>
      <p className="section-subtitle">
        Highlights from our workshops, certifications, and community milestones.
      </p>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card h-44 sm:h-56 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {items.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href="/gallery"
                className="glass-card group rounded-2xl overflow-hidden border border-white/10 hover:border-[#00f2fe]/50 transition-all duration-300 block"
              >
                <div className="relative h-40 sm:h-52 w-full overflow-hidden bg-black/40">
                  <img
                    src={item.imageUrl}
                    alt={item.category}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-[10px] font-bold text-[#00f2fe] border border-[#00f2fe]/30">
                    {item.category}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              href="/gallery"
              className="text-sm font-semibold text-[#00f2fe] hover:text-white inline-flex items-center gap-1.5 transition-colors group"
            >
              <span>Click to see more pics</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
