'use client';

import { useRouter } from 'next/navigation';
import { Home, Calendar, Sparkles, UserCheck, Phone, UserPlus } from 'lucide-react';

export function Footer() {
  const router = useRouter();
  const year = new Date().getFullYear();

  return (
    <footer className="footer pb-24 md:pb-12">
      <div className="footer-container">
        <div className="brand-section">
          <div className="brand-logo-area">
            <img src="/Kdevs.png" alt="KDEVS Logo" className="kdevs-logo" />
          </div>
          <div className="brand-title">KIIT <span>Koding Club</span></div>
          <p className="brand-desc text-left">Official KIIT - Koding club community School of Computer Application</p>
        </div>

        <div className="contact-section">
          <h3>Contact Info</h3>
          <div className="contact-flex-layout">
            <div className="contact-columns text-left">
              <div className="contact-col">
                <a href="mailto:coding.fca@kiit.ac.in" className="contact-item hover-email">
                  <i className="fa-solid fa-envelope"></i>
                  <span>coding.fca@kiit.ac.in</span>
                </a>
                <a href="https://www.instagram.com/kdev_sca_26?igsh=MXJxa3hqbjJoZXJjZw%3D%3D" target="_blank" rel="noopener noreferrer" className="contact-item hover-ig">
                  <i className="fa-brands fa-instagram"></i>
                  <span>@kdev_sca_26</span>
                </a>
                <a href="https://www.linkedin.com/in/kdevs/" target="_blank" rel="noopener noreferrer" className="contact-item hover-email">
                  <i className="fa-brands fa-linkedin"></i>
                  <span>LinkedIn (K&#123;devs&#125;)</span>
                </a>
              </div>
              <div className="contact-col font-sans">
                <a href="https://wa.me/917366006363" target="_blank" rel="noopener noreferrer" className="contact-item hover-wa">
                  <i className="fa-brands fa-whatsapp"></i>
                  <span>+91 7366006363</span>
                </a>
                <a href="https://wa.me/916202839178" target="_blank" rel="noopener noreferrer" className="contact-item hover-wa">
                  <i className="fa-brands fa-whatsapp"></i>
                  <span>+91 6202839178</span>
                </a>
              </div>
            </div>
            <div className="contact-bottom text-left">
              <div className="contact-item hover-map">
                <i className="fa-solid fa-location-dot"></i>
                <span>Campus 15, KIIT University, School of<br />Computer Application</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <button
          onClick={() => router.push('/admin')}
          className="hover:opacity-75 transition-opacity inline"
          aria-label="Admin Access"
          title="Admin"
        >
          &copy;
        </button>{' '}
        {year} K{'{devs}'} KIIT Koding club. All rights reserved.
      </div>

      {/* Mobile Bottom Navigation Bar with Curved Protruding Center Ask AI Floating Button */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0b0f19]/95 backdrop-blur-lg border-t border-white/10 px-3 py-1 flex justify-around items-end z-50 shadow-[0_-5px_25px_rgba(0,0,0,0.7)] h-16">
        <a href="#home" className="flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-[#00f2fe] transition-colors py-1 flex-1">
          <Home className="w-5 h-5" />
          <span className="text-[9px] font-medium font-sans">Home</span>
        </a>
        <a href="#workshops" className="flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-[#00f2fe] transition-colors py-1 flex-1">
          <Calendar className="w-5 h-5" />
          <span className="text-[9px] font-medium font-sans">Workshop</span>
        </a>

        {/* Center Curved Elevated Ask AI Button (Balanced slight elevation above the footer bar) */}
        <div className="relative -top-2 flex flex-col items-center justify-center flex-1">
          {/* Subtle curved glow aura */}
          <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-[#00f2fe] via-[#4facfe] to-[#a855f7] opacity-60 blur-sm pointer-events-none animate-pulse" />
          
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-ai-chat'))}
            className="relative w-12 h-12 rounded-full bg-gradient-to-tr from-[#00f2fe] via-[#38bdf8] to-[#a855f7] text-black shadow-[0_0_20px_rgba(0,242,254,0.6)] border-2 border-[#0b0f19] flex flex-col items-center justify-center hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer"
            aria-label="Ask AI"
          >
            <Sparkles className="w-5 h-5 text-black drop-shadow-sm animate-spin-slow" />
          </button>
          <span className="text-[9px] font-bold font-sans text-[#00f2fe] mt-0.5 tracking-wider drop-shadow-sm">
            Ask AI
          </span>
        </div>

        <a href="/status" className="flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-[#00f2fe] transition-colors py-1 flex-1">
          <UserCheck className="w-5 h-5" />
          <span className="text-[9px] font-medium font-sans">My Status</span>
        </a>
        <a href="#contact" className="flex flex-col items-center justify-center gap-0.5 text-slate-400 hover:text-[#00f2fe] transition-colors py-1 flex-1">
          <Phone className="w-5 h-5" />
          <span className="text-[9px] font-medium font-sans">Contact</span>
        </a>
      </div>
    </footer>
  );
}
