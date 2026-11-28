'use client';

import { Terminal } from 'lucide-react';

export function Hero() {
  return (
    <section id="home" className="hero relative overflow-hidden">
      {/* Background Video Player: Full Screen, Muted, Autoplay, Looping */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
        <iframe
          src="https://www.youtube.com/embed/p6kiIAZSvk0?autoplay=1&mute=1&controls=0&loop=1&playlist=p6kiIAZSvk0&playsinline=1&rel=0&showinfo=0&modestbranding=1&enablejsapi=1"
          title="K{devs} Hero Background Video"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          className="absolute top-1/2 left-1/2 w-[150vw] h-[150vh] min-w-[100%] min-h-[100%] -translate-x-1/2 -translate-y-1/2 object-cover scale-125 pointer-events-none opacity-45"
          style={{ border: 'none' }}
        />
        {/* Black Blur Overlay over the entire background */}
        <div className="absolute inset-0 bg-[#0b0f19]/75 backdrop-blur-[6px]" />
        {/* Subtle Gradient Transition at Top and Bottom for smooth blending */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0f19]/80 via-transparent to-[#0b0f19]" />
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
