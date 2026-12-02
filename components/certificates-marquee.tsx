'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { GalleryItem } from '@/lib/types';
import { ArrowRight } from 'lucide-react';

export function CertificatesMarquee() {
  const [certs, setCerts] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/gallery');
        const data = await res.json();
        if (Array.isArray(data.items)) {
          const filtered = data.items.filter(
            (item: GalleryItem) => item.category?.toLowerCase() === 'certification'
          );
          setCerts(filtered);
        }
      } catch (err) {
        console.error('Failed to load certificates:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (!loading && certs.length === 0) {
    return null;
  }

  // Ensure one half is always wide enough to fill any screen (>= 8 cards), then duplicate for seamless -50% loop
  const halfList: GalleryItem[] = [];
  if (certs.length > 0) {
    while (halfList.length < 8) {
      halfList.push(...certs);
    }
  }
  const loopCerts = [...halfList, ...halfList];

  return (
    <section id="certificates" className="py-16 sm:py-20 overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
        <h2 className="section-title">
          Our <span>Certificates</span>
        </h2>
        <p className="section-subtitle">
          Verified achievements and certifications earned by our community members.
        </p>
      </div>

      {loading ? (
        <div className="container mx-auto px-4 max-w-6xl flex gap-4 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card w-64 h-44 shrink-0 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="relative w-full overflow-hidden py-2">
            <div
              className="flex gap-4 w-max animate-[marquee_28s_linear_infinite] hover:[animation-play-state:paused]"
              style={{ willChange: 'transform' }}
            >
              {loopCerts.map((cert, idx) => (
                <Link
                  key={`${cert.id}-${idx}`}
                  href="/gallery?category=Certification"
                  className="glass-card group w-60 sm:w-72 h-40 sm:h-48 shrink-0 rounded-2xl overflow-hidden border border-white/10 hover:border-[#00f2fe]/50 transition-all duration-300 block"
                >
                  <img
                    src={cert.imageUrl}
                    alt="Certification"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <Link
              href="/gallery?category=Certification"
              className="text-sm font-semibold text-[#00f2fe] hover:text-white inline-flex items-center gap-1.5 transition-colors group"
            >
              <span>Click to see more certificates</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </>
      )}

      <style jsx global>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </section>
  );
}
