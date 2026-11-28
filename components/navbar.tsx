'use client';

import { useEffect, useState, useRef } from 'react';
import { Menu, X, Sparkles, MessageSquare, Send, ChevronRight, CornerDownLeft } from 'lucide-react';

interface Message {
  sender: 'user' | 'ai';
  text: string;
  link?: string;
  linkLabel?: string;
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<Message[]>([
    {
      sender: 'ai',
      text: "Hey! I am the K{devs} AI Assistant. Ask me anything about our community, workshops, or membership!",
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleToggleAi = () => setAiOpen((prev) => !prev);
    const handleOpenAi = () => setAiOpen(true);
    window.addEventListener('toggle-ai-chat', handleToggleAi);
    window.addEventListener('open-ai-chat', handleOpenAi);
    return () => {
      window.removeEventListener('toggle-ai-chat', handleToggleAi);
      window.removeEventListener('open-ai-chat', handleOpenAi);
    };
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isTyping]);

  const aiPrompts = [
    {
      q: "📅 Tell me about Workshops",
      a: "We organize technical workshops on Web Development, AI, and Cloud Architecture. Click below to view active registrations and schedules!",
      link: "#workshops",
      linkLabel: "View Workshops",
    },
    {
      q: "🎓 How to become a Member?",
      a: "Official membership is open to all passionate KIIT students. Scroll down to fill out our registration form!",
      link: "#registration",
      linkLabel: "Register Now",
    },
    {
      q: "🏆 Get my Quiz Certificate",
      a: "If you successfully completed and passed a workshop's evaluation quiz, you can retrieve your certificate on the status page.",
      link: "/status",
      linkLabel: "Check My Status",
    },
    {
      q: "ℹ️ What is K{devs}?",
      a: "K{devs} is KIIT's premier coding community where students bridge the gap between syntax and software creator roles.",
      link: "#about",
      linkLabel: "About KDEVS",
    },
    {
      q: "📞 Contact the Team",
      a: "Have questions? You can easily contact our coordinators via email, Instagram, or WhatsApp at the bottom of the page.",
      link: "#contact",
      linkLabel: "Get Contact Info",
    },

  ];

  const handlePromptClick = (prompt: typeof aiPrompts[0]) => {
    if (isTyping) return;

    // Add User Message
    setChatHistory((prev) => [...prev, { sender: 'user', text: prompt.q }]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: prompt.a,
          link: prompt.link,
          linkLabel: prompt.linkLabel,
        },
      ]);

      // If it's a hash link, scroll smoothly
      if (prompt.link.startsWith('#')) {
        const el = document.querySelector(prompt.link);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }, 800);
  };

  return (
    <>
      <header className={`header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container">
          <nav className="navbar flex items-center justify-between">

            {/* Left side wrapper for Hamburger and Logo */}
            <div className="flex items-center gap-3">
              {/* Hamburger Icon on LEFT for Mobile */}
              <div
                className="menu-toggle md:hidden flex items-center justify-center p-1.5 rounded-lg bg-white/5 border border-white/10"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-5 h-5 text-white" /> : <Menu className="w-5 h-5 text-white" />}
              </div>

              <a href="#home" className="logo flex items-center gap-2">
                <div className="logo-img" style={{ background: 'transparent', border: 'none', padding: 0 }}>
                  <img src="/Kdevs.png" alt="K{devs} Logo" style={{ height: '40px', width: 'auto', objectFit: 'contain' }} />
                </div>
                <h1 className="text-xl font-bold font-sans tracking-wide">K<span>{'{devs}'}</span></h1>
              </a>
            </div>

            {/* Desktop Menu list */}
            <ul className="hidden md:flex nav-links">
              <li><a href="#home">Home</a></li>
              <li><a href="#about">About</a></li>
              <li><a href="#impact">Impact</a></li>
              <li><a href="#workshops">Workshops</a></li>
              <li><a href="#registration">Registration</a></li>
              <li><a href="/status">My Status</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>

            {/* Mobile Dropdown Menu (Clean, Compact popup list, not full-screen) */}
            {mobileMenuOpen && (
              <ul className="md:hidden flex flex-col absolute top-full left-4 w-48 bg-[#0b0f19]/95 backdrop-blur-md p-4 border border-white/10 rounded-2xl gap-3 shadow-2xl z-50 mt-2 font-sans text-xs">
                <li><a href="#home" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>Home</a></li>
                <li><a href="#about" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>About</a></li>
                <li><a href="#impact" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>Impact</a></li>
                <li><a href="#workshops" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>Workshops</a></li>
                <li><a href="#registration" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>Registration</a></li>
                <li><a href="/status" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>My Status</a></li>
                <li><a href="#contact" className="block py-1 hover:text-[#00f2fe] transition-colors" onClick={() => setMobileMenuOpen(false)}>Contact</a></li>
              </ul>
            )}

            {/* Right side Buttons: Ask AI on Laptop/Desktop, Register on Mobile */}
            <div className="flex items-center gap-2.5">
              {/* Ask AI: visible on laptop/desktop (md and up) */}
              <button
                onClick={() => setAiOpen(!aiOpen)}
                className="hidden md:flex py-2 px-4 rounded-xl bg-gradient-to-r from-[#00f2fe] to-[#4facfe] text-black font-bold text-xs items-center gap-1.5 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#00f2fe]/20"
              >
                <Sparkles className="w-3.5 h-3.5" /> Ask AI
              </button>

              {/* Register: visible on mobile in header */}
              <a
                href="#registration"
                className="md:hidden py-1.5 px-3 rounded-xl bg-gradient-to-r from-[#00f2fe] via-[#4facfe] to-[#a855f7] text-black font-extrabold text-xs flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-[#00f2fe]/30 border border-white/20"
              >
                <div className="w-4 h-4 rounded-full bg-black/80 p-0.5 flex items-center justify-center shrink-0">
                  <img src="/Kdevs.png" alt="K{devs}" className="w-full h-full object-contain" />
                </div>
                <span>Register</span>
              </a>
            </div>
          </nav>
        </div>
      </header>

      {/* Floating K{devs} AI Assistant Panel */}
      {aiOpen && (
        <div className="fixed right-4 bottom-4 md:right-8 md:bottom-8 z-50 max-w-sm w-[90vw] md:w-96 glass-card border border-white/10 shadow-2xl flex flex-col overflow-hidden max-h-[80vh] md:max-h-[600px] animate-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#00f2fe]/10 to-[#4facfe]/10 p-4 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#00f2fe]/20 text-[#00f2fe]">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white">K{'{devs}'} Assistant</h4>
                <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Online
                </p>
              </div>
            </div>
            <button
              onClick={() => setAiOpen(false)}
              className="p-1 rounded-lg hover:bg-white/5 text-muted-custom hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[40vh] md:max-h-[350px]">
            {chatHistory.map((msg, i) => (
              <div
                key={i}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs ${msg.sender === 'user'
                      ? 'bg-[#00f2fe] text-black font-semibold rounded-tr-none'
                      : 'bg-white/5 border border-white/5 text-gray-200 rounded-tl-none space-y-2'
                    }`}
                >
                  <p>{msg.text}</p>

                  {msg.link && (
                    <div className="pt-1.5">
                      <a
                        href={msg.link}
                        onClick={() => {
                          if (msg.link?.startsWith('#')) {
                            setAiOpen(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[10px] bg-[#00f2fe]/10 hover:bg-[#00f2fe]/20 border border-[#00f2fe]/20 text-[#00f2fe] font-bold py-1 px-2.5 rounded-lg transition-colors"
                      >
                        {msg.linkLabel} <ChevronRight className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-start">
                <div className="bg-white/5 border border-white/5 text-gray-400 rounded-2xl rounded-tl-none px-4 py-3 text-xs flex gap-1">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick FAQ Options */}
          <div className="p-4 bg-black/40 border-t border-white/5 space-y-2">
            <p className="text-[10px] text-muted-custom font-semibold uppercase tracking-wider">Tap to Ask</p>
            <div className="grid grid-cols-2 gap-2">
              {aiPrompts.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePromptClick(prompt)}
                  disabled={isTyping}
                  className="p-2 text-left text-[11px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 text-gray-300 hover:text-white transition-colors truncate font-medium disabled:opacity-50"
                  title={prompt.q}
                >
                  {prompt.q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
