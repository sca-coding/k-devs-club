'use client';

import { Terminal } from 'lucide-react';

export function Hero() {
  return (
    <section id="home" className="hero relative overflow-hidden min-h-screen flex items-center justify-center">
      {/* Background Video Player: 100% Native 4K Full HD Video, Zero YouTube controls, Zero Pause Icons, Zero Subtitles */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0 flex items-center justify-center select-none">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover pointer-events-none opacity-90"
        >
          <source src="/hero-bg.mp4" type="video/mp4" />
        </video>
        {/* Light Dark Blur Overlay */}
        <div className="absolute inset-0 bg-[#0b0f19]/35 backdrop-blur-[1px]" />
        {/* Soft edge gradients for smooth blending */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0f19]/60 via-transparent to-[#0b0f19]/80" />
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
