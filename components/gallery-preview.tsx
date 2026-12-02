'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { GalleryItem } from '@/lib/types';
import { ArrowRight, Images } from 'lucide-react';

export function GalleryPreview() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, 'gallery'), orderBy('order', 'asc'), limit(4));
        const snap = await getDocs(q);
        const list: GalleryItem[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as GalleryItem);
        });
        setItems(list);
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
                className="glass-card group rounded-2xl overflow-hidden border border-white/10 hover:border-[#00f2fe]/50 transition-all duration-300 flex flex-col"
              >
                <div className="relative h-36 sm:h-48 w-full overflow-hidden bg-black/40">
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
              </Link>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <Link
              href="/gallery"
              className="py-3 px-7 rounded-xl bg-gradient-to-r from-[#00f2fe] via-[#4facfe] to-[#a855f7] text-black font-extrabold text-sm inline-flex items-center gap-2 shadow-[0_0_25px_rgba(0,242,254,0.4)] hover:scale-105 active:scale-95 transition-all duration-300"
            >
              <Images className="w-4 h-4" />
              <span>More</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
