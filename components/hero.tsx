'use client';

import { useEffect, useState } from 'react';
import { Terminal } from 'lucide-react';

interface HeroSlide {
  id: string;
  imageUrl: string;
  device: 'desktop' | 'mobile';
  order: number;
}

export function Hero() {
  const [desktopSlides, setDesktopSlides] = useState<HeroSlide[]>([]);
  const [mobileSlides, setMobileSlides] = useState<HeroSlide[]>([]);
  const [desktopIdx, setDesktopIdx] = useState(0);
  const [mobileIdx, setMobileIdx] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/hero-slides');
        const data = await res.json();
        if (Array.isArray(data.items)) {
          const desktop = data.items.filter((s: HeroSlide) => s.device === 'desktop');
          const mobile = data.items.filter((s: HeroSlide) => s.device === 'mobile');
          setDesktopSlides(desktop);
          setMobileSlides(mobile);
        }
      } catch (err) {
        console.error('Failed to load hero slides:', err);
      }
    })();
  }, []);

  useEffect(() => {
    if (desktopSlides.length <= 1) return;
    const timer = setInterval(() => {
      setDesktopIdx((prev) => (prev + 1) % desktopSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [desktopSlides.length]);

  useEffect(() => {
    if (mobileSlides.length <= 1) return;
    const timer = setInterval(() => {
      setMobileIdx((prev) => (prev + 1) % mobileSlides.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [mobileSlides.length]);

  return (
    <section id="home" className="hero relative overflow-hidden min-h-screen flex items-center justify-center">
      {/* Background Photo Slideshow: Separate Laptop & Mobile Slides */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0 select-none bg-[#0b0f19]">
        {/* Laptop / Desktop Slides */}
        <div className="hidden md:block absolute inset-0">
          {desktopSlides.length > 0 ? (
            desktopSlides.map((slide, idx) => (
              <img
                key={slide.id}
                src={slide.imageUrl}
                alt=""
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                  idx === desktopIdx
                    ? 'opacity-100 scale-100 translate-x-0'
                    : 'opacity-0 scale-105 translate-x-4'
                }`}
              />
            ))
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#0b0f19] via-[#0f172a] to-[#0b0f19]" />
          )}
        </div>

        {/* Mobile Slides */}
        <div className="block md:hidden absolute inset-0">
          {mobileSlides.length > 0 ? (
            mobileSlides.map((slide, idx) => (
              <img
                key={slide.id}
                src={slide.imageUrl}
                alt=""
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                  idx === mobileIdx
                    ? 'opacity-100 scale-100 translate-x-0'
                    : 'opacity-0 scale-105 translate-x-4'
                }`}
              />
            ))
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#0b0f19] via-[#0f172a] to-[#0b0f19]" />
          )}
        </div>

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
        <div className="hero-visual mt-12 md:mt-0 md:absolute md:bottom-6 md:right-6 md:w-[370px] z-20">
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
