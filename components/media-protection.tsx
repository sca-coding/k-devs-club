'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, Mail, X } from 'lucide-react';

export function MediaProtection() {
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    const triggerWarning = (e?: Event) => {
      if (e) e.preventDefault();
      setShowWarning(true);
    };

    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'IMG' ||
          target.tagName === 'VIDEO' ||
          target.closest('img') ||
          target.closest('video') ||
          true)
      ) {
        triggerWarning(e);
      }
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.tagName === 'VIDEO')) {
        triggerWarning(e);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Block F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U, Ctrl/Cmd+S
      if (
        e.key === 'F12' ||
        (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (ctrlOrMeta && e.altKey && (key === 'i' || key === 'j' || key === 'c' || key === 'u')) ||
        (ctrlOrMeta && (key === 'u' || key === 's'))
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerWarning();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  if (!showWarning) return null;

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
      onClick={() => setShowWarning(false)}
    >
      <div
        className="glass-card max-w-md w-full p-6 sm:p-7 rounded-2xl border-2 border-red-500/50 bg-[#0b0f19] shadow-[0_0_50px_rgba(239,68,68,0.3)] text-center space-y-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => setShowWarning(false)}
          className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-14 h-14 rounded-full bg-red-500/15 border border-red-500/40 flex items-center justify-center mx-auto text-red-400">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <h3 className="text-xl font-extrabold text-white">
          Caught Red-Handed! 🕵️‍♂️
        </h3>

        <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Don&apos;t try to be <span className="text-red-400 font-bold">oversmart</span>! If you are
          trying to download any pic/video or do any unnecessary inspect work, the{' '}
          <span className="text-[#00f2fe] font-semibold">Admin will find you</span> — because your
          Device ID, User Name, and Access Code are logged and shared with the Admin.
        </p>

        <p className="text-xs text-amber-300/90 font-medium">
          So please don&apos;t be oversmart! 😉 If you genuinely need any pic, please contact the
          Admin through Email or WhatsApp.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <a
            href="/#contact"
            onClick={() => setShowWarning(false)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#00f2fe] to-[#4facfe] text-black font-bold text-xs flex items-center justify-center gap-1.5 hover:scale-105 transition-transform"
          >
            <Mail className="w-4 h-4" /> Contact Admin
          </a>
          <button
            onClick={() => setShowWarning(false)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs cursor-pointer"
          >
            Okay, I&apos;ll Behave 😅
          </button>
        </div>
      </div>
    </div>
  );
}
