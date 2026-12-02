'use client';

import { useEffect, useState } from 'react';
import { Terminal } from 'lucide-react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { GalleryItem } from '@/lib/types';

export function Hero() {
  const [slides, setSlides] = useState<GalleryItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, 'gallery'), orderBy('order', 'asc'));
        const snap = await getDocs(q);
        const list: GalleryItem[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as GalleryItem);
        });
        setSlides(list);
      } catch (err) {
        console.error('Failed to load hero slides:', err);
      }
    })();
  }, []);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [slides.length]);

  return (
    <section id="home" className="hero relative overflow-hidden min-h-screen flex items-center justify-center">
      {/* Background Photo Slideshow: Uploaded Gallery Photos sliding one-by-one on Mobile & Laptop */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0 select-none bg-[#0b0f19]">
        {slides.length > 0 ? (
          slides.map((slide, idx) => (
            <img
              key={slide.id}
              src={slide.imageUrl}
              alt={slide.title}
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                idx === currentIndex
                  ? 'opacity-100 scale-100 translate-x-0'
                  : 'opacity-0 scale-105 translate-x-4'
              }`}
            />
          ))
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0b0f19] via-[#0f172a] to-[#0b0f19]" />
        )}
        {/* Subtle dark tint so foreground text and transparent code window stay crisp */}
        <div className="absolute inset-0 bg-[#0b0f19]/45 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0f19]/50 via-transparent to-[#0b0f19]/80 pointer-events-none" />
      </div>

      <div className="container hero-container relative z-10">
        <div className="hero-content text-left">
          <div className="badge">
            <Terminal className="w-4 h-4" />
            <span>Est. 2026 • Official Tech Community</span>
          </div>
          <h1 className="hero-title">From cursor to <span>creator.</span></h1>
          <p className="hero-description">
            We don&apos;t just teach syntax; we build builders. Join a community of
            problem-solvers bridging the gap between writing your first line of code and
            architecting real-world solutions.
          </p>
          <div className="hero-buttons">
            <a href="#registration" className="btn btn-primary">Compile Your Future</a>
            <a href="#workshops" className="btn btn-secondary">Explore Events -&gt;</a>
          </div>
        </div>
        <div className="hero-visual">
          <div className="code-window">
            <div className="window-header">
              <span className="dot red"></span>
              <span className="dot yellow"></span>
              <span className="dot green"></span>
              <span className="title">k_devs_init.py</span>
            </div>
            <div className="window-body">
              <code>
                <span className="keyword">class</span> <span className="class-name">Developer</span>:<br />
                &nbsp;&nbsp;&nbsp;&nbsp;<span className="keyword">def</span> <span className="function">__init__</span>(self, passion):<br />
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;self.skills = [<span className="string">&quot;Logic&quot;</span>, <span className="string">&quot;Design&quot;</span>]<br />
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;self.community = <span className="string">&quot;K{'{'}devs{'}'}&quot;</span><br /><br />
                &nbsp;&nbsp;&nbsp;&nbsp;<span className="keyword">def</span> <span className="function">build</span>(self):<br />
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<span className="keyword">return</span> <span className="string">&quot;Innovation unlocked&quot;</span><br />
              </code>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}
