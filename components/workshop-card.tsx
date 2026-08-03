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
          <div className="h-44 overflow-hidden">
            <img
              src={workshop.bannerUrl}
              alt={workshop.title}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="h-44 bg-gradient-to-br from-[#00f2fe]/20 to-[#4facfe]/10 flex items-center justify-center">
            <Calendar className="w-10 h-10 accent-text opacity-50" />
          </div>
        )}

        <div className="p-6 flex flex-col flex-1">
          <div className="flex items-center gap-2 mb-3">
            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
              workshop.status === 'upcoming' ? 'bg-[#00f2fe]/15 text-[#00f2fe]' :
              workshop.status === 'ongoing' ? 'bg-green-500/15 text-green-400' :
              'bg-gray-500/15 text-gray-400'
            }`}>
              {workshop.status}
            </span>
          </div>

          <h3 className="text-xl font-semibold mb-2">{workshop.title}</h3>
          <p className="text-muted-custom text-sm mb-4 line-clamp-2">{workshop.description}</p>

          <div className="space-y-2 mb-5 text-sm text-muted-custom">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 accent-text" />
              <span>{formatDate(workshop.startAt)} · {formatTime(workshop.startAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 accent-text" />
              <span>Register by {formatDate(workshop.regDeadline)}</span>
            </div>
          </div>

          <button
            onClick={() => setOpen(true)}
            disabled={!isOpen}
            className="btn-primary mt-auto flex items-center justify-center gap-2"
          >
            {isOpen ? 'Register' : 'Registration Closed'}
            {isOpen && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <RegistrationForm workshop={workshop} open={open} onOpenChange={setOpen} />
    </>
  );
}
