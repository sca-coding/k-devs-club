'use client';

import { useState } from 'react';
import { Calendar, Clock, MapPin, ChevronRight } from 'lucide-react';
import type { Workshop } from '@/lib/types';
import { RegistrationForm } from './registration-form';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatTime(d: string) {
  return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function WorkshopCard({ workshop }: { workshop: Workshop }) {
  const [open, setOpen] = useState(false);
  const now = new Date();
  const deadline = new Date(workshop.regDeadline);
  const isOpen = deadline > now && workshop.status !== 'completed';

  return (
    <>
      <div className="glass-card overflow-hidden flex flex-col">
        {workshop.bannerUrl ? (
          <div className="h-28 sm:h-44 overflow-hidden">
            <img
              src={workshop.bannerUrl}
              alt={workshop.title}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="h-28 sm:h-44 bg-gradient-to-br from-[#00f2fe]/20 to-[#4facfe]/10 flex items-center justify-center">
            <Calendar className="w-8 h-8 sm:w-10 sm:h-10 accent-text opacity-50" />
          </div>
        )}

        <div className="p-3.5 sm:p-6 flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-2 sm:mb-3">
            <span className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold ${
              workshop.status === 'upcoming' ? 'bg-[#00f2fe]/15 text-[#00f2fe]' :
              workshop.status === 'ongoing' ? 'bg-green-500/15 text-green-400' :
              'bg-gray-500/25 text-gray-300'
            }`}>
              {workshop.status.toUpperCase()}
            </span>
          </div>

          <h3 className="text-sm sm:text-xl font-bold mb-1.5 sm:mb-2 line-clamp-1">{workshop.title}</h3>
          <p className="text-muted-custom text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2 leading-relaxed">{workshop.description}</p>

          <div className="space-y-1 sm:space-y-2 mb-4 text-[11px] sm:text-sm text-muted-custom">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Calendar className="w-3.5 h-3.5 accent-text shrink-0" />
              <span className="truncate">{formatDate(workshop.startAt)}</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Clock className="w-3.5 h-3.5 accent-text shrink-0" />
              <span className="truncate">{formatDate(workshop.regDeadline)}</span>
            </div>
          </div>

          <button
            onClick={() => setOpen(true)}
            disabled={!isOpen}
            className={`btn-primary mt-auto flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg ${
              !isOpen ? 'opacity-60 cursor-not-allowed bg-gray-700 text-gray-300' : ''
            }`}
          >
            {isOpen ? 'Register' : workshop.status === 'completed' ? 'Workshop Completed' : 'Registration Closed'}
            {isOpen && <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
        </div>
      </div>

      <RegistrationForm workshop={workshop} open={open} onOpenChange={setOpen} />
    </>
  );
}
