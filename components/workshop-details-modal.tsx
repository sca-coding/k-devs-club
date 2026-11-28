'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Award,
  Medal,
  Users,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Loader2,
} from 'lucide-react';
import type { Workshop } from '@/lib/types';

interface QuizWinner {
  id: string;
  userName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  duration: number;
  rank: number;
}

interface WorkshopQuizInfo {
  id: string;
  title: string;
  description: string;
  totalQuestions: number;
  totalParticipants: number;
  top3: QuizWinner[];
}

interface WorkshopDetailsModalProps {
  workshop: Workshop;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenRegister?: () => void;
}

function formatFullDate(d: string) {
  if (!d) return 'TBD';
  return new Date(d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTime(d: string) {
  if (!d) return '';
  return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function WorkshopDetailsModal({
  workshop,
  open,
  onOpenChange,
  onOpenRegister,
}: WorkshopDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [quizzes, setQuizzes] = useState<WorkshopQuizInfo[]>([]);

  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    setLoading(true);

    fetch(`/api/workshop/details?workshopId=${encodeURIComponent(workshop.id)}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) {
          setQuizzes(data.quizzes || []);
        }
      })
      .catch((err) => {
        console.error('Failed to load workshop quiz details:', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, workshop.id]);

  // Lock background body scroll
  useEffect(() => {
    if (open) {
      const original = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [open]);

  if (!open) return null;

  const now = new Date();
  const deadline = new Date(workshop.regDeadline);
  const isOpen = deadline > now && workshop.status !== 'completed';
  const isCompleted = workshop.status === 'completed';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 overflow-y-auto"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="bg-[#0b0f19] border border-cyan-500/30 max-w-2xl w-full p-6 sm:p-8 relative max-h-[92vh] overflow-y-auto my-auto rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.9),0_0_25px_rgba(0,242,254,0.15)] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={() => onOpenChange(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-colors z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Banner header if available */}
        {workshop.bannerUrl && (
          <div className="h-44 sm:h-52 w-full -mt-6 -mx-6 sm:-mt-8 sm:-mx-8 mb-5 overflow-hidden rounded-t-2xl relative">
            <img
              src={workshop.bannerUrl}
              alt={workshop.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19]/30 to-transparent" />
            <span
              className={`absolute bottom-3 left-6 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                workshop.status === 'upcoming'
                  ? 'bg-[#00f2fe] text-black shadow-lg'
                  : workshop.status === 'ongoing'
                  ? 'bg-green-500 text-black shadow-lg'
                  : 'bg-yellow-500 text-black shadow-lg'
              }`}
            >
              {workshop.status.toUpperCase()}
            </span>
          </div>
        )}

        {/* Title & Status */}
        <div className="mb-4">
          {!workshop.bannerUrl && (
            <span
              className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2.5 ${
                workshop.status === 'upcoming'
                  ? 'bg-[#00f2fe]/20 text-[#00f2fe] border border-[#00f2fe]/40'
                  : workshop.status === 'ongoing'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                  : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
              }`}
            >
              {workshop.status.toUpperCase()}
            </span>
          )}
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-wide">
            {workshop.title}
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed">
            {workshop.description}
          </p>
        </div>

        {/* Key Event Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[#070b13] border border-white/10 mb-6 text-xs text-gray-300">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-[#00f2fe] shrink-0" />
            <div>
              <span className="text-gray-400 block text-[10px] uppercase tracking-wider">Date</span>
              <span className="text-white font-medium">{formatFullDate(workshop.startAt)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#00f2fe] shrink-0" />
            <div>
              <span className="text-gray-400 block text-[10px] uppercase tracking-wider">Registration Deadline</span>
              <span className="text-white font-medium">{formatFullDate(workshop.regDeadline)}</span>
            </div>
          </div>

          {workshop.location && (
            <div className="flex items-center gap-2.5 sm:col-span-2 border-t border-white/5 pt-2.5 mt-1">
              <MapPin className="w-4 h-4 text-[#00f2fe] shrink-0" />
              <div>
                <span className="text-gray-400 block text-[10px] uppercase tracking-wider">Venue / Location</span>
                <span className="text-white font-medium">{workshop.location}</span>
              </div>
            </div>
          )}
        </div>

        {/* QUIZ COMPETITION WINNERS SECTION */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="w-5 h-5 text-yellow-400" />
            <h3 className="text-base font-bold text-white tracking-wide">
              Quiz Competition &amp; Winners
            </h3>
          </div>

          {loading ? (
            <div className="p-8 flex items-center justify-center bg-[#070b13] rounded-xl border border-white/10">
              <Loader2 className="w-6 h-6 text-[#00f2fe] animate-spin" />
            </div>
          ) : quizzes.length === 0 ? (
            <div className="p-5 text-center rounded-xl bg-[#070b13] border border-white/10 text-xs text-gray-400">
              <Sparkles className="w-6 h-6 text-gray-500 mx-auto mb-2 opacity-60" />
              <p>Quiz results &amp; leaderboard for this session will be announced once concluded.</p>
            </div>
          ) : (
            quizzes.map((quiz) => (
              <div key={quiz.id} className="rounded-xl bg-[#070b13] border border-white/10 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                  <div>
                    <h4 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#00f2fe]" /> {quiz.title}
                    </h4>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Total Questions: {quiz.totalQuestions} • Participants: {quiz.totalParticipants}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase tracking-widest text-[#00f2fe] px-2.5 py-0.5 rounded-full bg-[#00f2fe]/10 border border-[#00f2fe]/30 font-bold">
                    Official Results
                  </span>
                </div>

                {/* PODIUM CARDS: 1st, 2nd, 3rd Position */}
                {quiz.top3 && quiz.top3.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    {quiz.top3.map((winner) => {
                      const isFirst = winner.rank === 1;
                      const isSecond = winner.rank === 2;
                      const isThird = winner.rank === 3;

                      return (
                        <div
                          key={winner.id}
                          className={`p-3.5 rounded-xl flex flex-col items-center text-center relative transition-all ${
                            isFirst
                              ? 'bg-gradient-to-b from-yellow-500/20 via-[#0b0f19] to-[#0b0f19] border-2 border-yellow-400 shadow-[0_0_25px_rgba(250,204,21,0.25)] order-1 sm:order-2 sm:-translate-y-1'
                              : isSecond
                              ? 'bg-gradient-to-b from-slate-400/20 via-[#0b0f19] to-[#0b0f19] border border-slate-300 shadow-[0_0_15px_rgba(203,213,225,0.15)] order-2 sm:order-1'
                              : 'bg-gradient-to-b from-amber-700/20 via-[#0b0f19] to-[#0b0f19] border border-amber-600 shadow-[0_0_15px_rgba(180,83,9,0.15)] order-3'
                          }`}
                        >
                          {/* Rank Medal Badge */}
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center font-extrabold text-base mb-2 shadow-md ${
                              isFirst
                                ? 'bg-gradient-to-br from-yellow-300 to-amber-500 text-black ring-4 ring-yellow-400/30'
                                : isSecond
                                ? 'bg-gradient-to-br from-slate-200 to-slate-400 text-black ring-4 ring-slate-300/30'
                                : 'bg-gradient-to-br from-amber-600 to-amber-800 text-white ring-4 ring-amber-600/30'
                            }`}
                          >
                            {isFirst ? '🥇' : isSecond ? '🥈' : '🥉'}
                          </div>

                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1 ${
                              isFirst
                                ? 'bg-yellow-400 text-black'
                                : isSecond
                                ? 'bg-slate-300 text-black'
                                : 'bg-amber-600 text-white'
                            }`}
                          >
                            {isFirst ? '1st Place' : isSecond ? '2nd Place' : '3rd Place'}
                          </span>

                          <h5 className="font-bold text-white text-sm line-clamp-1 mt-1 w-full" title={winner.userName}>
                            {winner.userName}
                          </h5>

                          <div className="mt-1 text-xs">
                            <span className="text-[#00f2fe] font-bold">
                              {winner.score} / {winner.totalQuestions}
                            </span>
                            <span className="text-gray-400 text-[11px] block">
                              ({winner.percentage}%)
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 text-center py-2">
                    Participants attempts are being evaluated.
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-3 pt-3 border-t border-white/10">
          {isOpen ? (
            <button
              onClick={() => {
                onOpenChange(false);
                if (onOpenRegister) onOpenRegister();
              }}
              className="btn-primary flex-1 py-3 text-sm rounded-xl font-bold flex items-center justify-center gap-2"
            >
              Register For Event <ExternalLink className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex-1 py-2.5 px-4 rounded-xl bg-white/5 border border-white/10 text-center text-xs text-gray-300 font-medium">
              {isCompleted ? '✓ This Workshop has been successfully completed' : 'Registration Closed for this Session'}
            </div>
          )}

          <button
            onClick={() => onOpenChange(false)}
            className="btn-secondary py-3 px-6 text-sm rounded-xl font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
