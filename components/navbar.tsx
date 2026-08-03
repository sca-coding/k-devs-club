'use client';

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container">
        <nav className="navbar">
          <a href="#home" className="logo">
            <div className="logo-img" style={{ background: 'transparent', border: 'none', padding: 0 }}>
              <img src="/Kdevs.png" alt="K{devs} Logo" style={{ height: '45px', width: 'auto', objectFit: 'contain' }} />
            </div>
            <h1>K<span>{'{devs}'}</span></h1>
          </a>

          <ul className={`nav-links ${mobileMenuOpen ? 'flex flex-col absolute top-full left-0 w-full bg-[#0b0f19] p-6 border-b border-white/5 gap-4' : 'hidden md:flex'}`}>
            <li><a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a></li>
            <li><a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a></li>
            <li><a href="#impact" onClick={() => setMobileMenuOpen(false)}>Impact</a></li>
            <li><a href="#workshops" onClick={() => setMobileMenuOpen(false)}>Workshops</a></li>
            <li><a href="/status" onClick={() => setMobileMenuOpen(false)}>My Status</a></li>
            <li><a href="#contact" onClick={() => setMobileMenuOpen(false)}>Contact</a></li>
          </ul>

          <div className="menu-toggle md:hidden block" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            {mobileMenuOpen ? <X className="w-6 h-6 text-white" /> : <Menu className="w-6 h-6 text-white" />}
          </div>
        </nav>
      </div>
    </header>
  );
}
