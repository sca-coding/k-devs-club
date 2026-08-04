'use client';

import { Terminal, ChevronDown } from 'lucide-react';

export function Hero() {
  return (
    <section id="home" className="hero relative">

      <div className="container hero-container">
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
