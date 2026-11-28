'use client';

import { useState } from 'react';
import { Calendar, Clock, ChevronRight, Trophy, Info } from 'lucide-react';
import type { Workshop } from '@/lib/types';
import { RegistrationForm } from './registration-form';
import { WorkshopDetailsModal } from './workshop-details-modal';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function WorkshopCard({ workshop }: { workshop: Workshop }) {
  const [openRegister, setOpenRegister] = useState(false);
  const [openDetails, setOpenDetails] = useState(false);

  const now = new Date();
  const deadline = new Date(workshop.regDeadline);
  const isOpen = deadline > now && workshop.status !== 'completed';

  return (
    <>
      <div
        onClick={() => setOpenDetails(true)}
        className="glass-card overflow-hidden flex flex-col cursor-pointer group transition-all duration-300 hover:border-[#00f2fe]/40 hover:shadow-[0_4px_25px_rgba(0,242,254,0.12)]"
      >
        {workshop.bannerUrl ? (
          <div className="h-28 sm:h-44 overflow-hidden relative">
            <img
              src={workshop.bannerUrl}
              alt={workshop.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            {workshop.status === 'completed' && (
              <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-yellow-500/90 text-black flex items-center gap-1 shadow-md">
                <Trophy className="w-3 h-3" /> Winners Announced
              </div>
            )}
          </div>
        ) : (
          <div className="h-28 sm:h-44 bg-gradient-to-br from-[#00f2fe]/20 to-[#4facfe]/10 flex items-center justify-center relative">
            <Calendar className="w-8 h-8 sm:w-10 sm:h-10 accent-text opacity-50" />
            {workshop.status === 'completed' && (
              <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-yellow-500/90 text-black flex items-center gap-1 shadow-md">
                <Trophy className="w-3 h-3" /> Winners Announced
              </div>
            )}
          </div>
        )}

        <div className="p-3.5 sm:p-6 flex flex-col flex-1">
          <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
            <span
              className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-semibold ${
                workshop.status === 'upcoming'
                  ? 'bg-[#00f2fe]/15 text-[#00f2fe]'
                  : workshop.status === 'ongoing'
                  ? 'bg-green-500/15 text-green-400'
                  : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              }`}
            >
              {workshop.status.toUpperCase()}
            </span>

            <span className="text-[11px] text-gray-400 group-hover:text-[#00f2fe] flex items-center gap-1 font-medium transition-colors">
              <Info className="w-3 h-3" /> Details
            </span>
          </div>

          <h3 className="text-sm sm:text-xl font-bold mb-1.5 sm:mb-2 line-clamp-1 group-hover:text-[#00f2fe] transition-colors">
            {workshop.title}
          </h3>
          <p className="text-muted-custom text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2 leading-relaxed">
            {workshop.description}
          </p>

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

          {/* Action button */}
          <div className="mt-auto pt-2" onClick={(e) => e.stopPropagation()}>
            {isOpen ? (
              <button
                onClick={() => setOpenRegister(true)}
                className="btn-primary w-full flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg"
              >
                Register Now <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            ) : (
              <button
                onClick={() => setOpenDetails(true)}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg bg-white/10 hover:bg-[#00f2fe]/20 text-white hover:text-[#00f2fe] border border-white/10 transition-colors"
              >
                <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                {workshop.status === 'completed' ? 'View Winners & Details' : 'View Details'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Workshop Full Details & Quiz Winners Podium Modal */}
      <WorkshopDetailsModal
        workshop={workshop}
        open={openDetails}
        onOpenChange={setOpenDetails}
        onOpenRegister={() => setOpenRegister(true)}
      />

      {/* Registration Modal */}
      <RegistrationForm workshop={workshop} open={openRegister} onOpenChange={setOpenRegister} />
    </>
  );
}
