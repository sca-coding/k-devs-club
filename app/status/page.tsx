'use client';

import { useState, useEffect } from 'react';
import {
  Search,
  CheckCircle2,
  Clock,
  Calendar,
  ArrowLeft,
  Sparkles,
  Video,
  ExternalLink,
  AlertCircle,
  Briefcase,
} from 'lucide-react';
import type { RegistrationWithWorkshop } from '@/lib/types';

interface RecruitmentStatusItem {
  type: 'recruitment';
  id: string;
  name: string;
  rollNo: string;
  department: string;
  kiitEmail: string;
  position: string;
  year: string;
  status: 'pending' | 'shortlisted' | 'selected' | 'rejected';
  createdAt: string;
  meetLink: string;
  meetTime: string;
  showMeetButton: boolean;
}

export default function StatusPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [workshopResults, setWorkshopResults] = useState<RegistrationWithWorkshop[]>([]);
  const [recruitmentResults, setRecruitmentResults] = useState<RecruitmentStatusItem[]>([]);
  const [meetSettings, setMeetSettings] = useState<{
    meetLink: string;
    meetTime: string;
    showMeetButton: boolean;
  }>({
    meetLink: 'https://meet.google.com/pwq-tnnk-hjc',
    meetTime: '2026-12-05T10:00:00+05:30',
    showMeetButton: false,
  });
  const [searched, setSearched] = useState(false);

  // Countdown timer calculation for Meet
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isPassed: boolean;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: false });

  useEffect(() => {
    function calculate() {
      const target = new Date(meetSettings.meetTime).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: true });
      } else {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ days, hours, minutes, seconds, isPassed: false });
      }
    }

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [meetSettings.meetTime]);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!email.toLowerCase().endsWith('@kiit.ac.in')) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/status?email=${encodeURIComponent(email.toLowerCase().trim())}`);
      if (!res.ok) throw new Error('Failed to fetch status');
      const data = await res.json();

      // Support both legacy array format and unified object format
      if (Array.isArray(data)) {
        setWorkshopResults(data);
        setRecruitmentResults([]);
      } else {
        setWorkshopResults(data.workshops || []);
        setRecruitmentResults(data.recruitments || []);
        if (data.settings) {
          setMeetSettings(data.settings);
        }
      }
    } catch (err) {
      setWorkshopResults([]);
      setRecruitmentResults([]);
    } finally {
      setLoading(false);
    }
  }

  // Determine whether to show the Join Google Meet button (either manually enabled by admin OR time has arrived)
  const isMeetLive = meetSettings.showMeetButton || timeLeft.isPassed;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="max-w-xl w-full">
        <a
          href="/"
          className="text-muted-custom hover:accent-text transition-colors text-sm flex items-center gap-2 mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to home
        </a>

        <div className="glass-card p-6 sm:p-8 rounded-2xl border border-white/10 shadow-2xl">
          <h1 className="text-2xl font-bold mb-2 text-white">Check Your Registration Status</h1>
          <p className="text-muted-custom text-sm mb-6">
            Enter your official KIIT email ID (@kiit.ac.in) to verify your event registrations and recruitment application status.
          </p>

          <form onSubmit={search} className="space-y-4">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. 2305101@kiit.ac.in"
              className="w-full px-4 py-3 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe] text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold"
            >
              {loading ? (
                'Searching...'
              ) : (
                <>
                  <Search className="w-4 h-4" /> Check Status
                </>
              )}
            </button>
          </form>

          {searched && !loading && (
            <div className="mt-8 space-y-6">
              {/* RECRUITMENT STATUS RESULTS */}
              {recruitmentResults.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#00f2fe] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Recruitment 2027 Cohort
                  </h3>

                  {recruitmentResults.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-[#0b0f19] border border-cyan-500/30 p-5 shadow-lg space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-white text-base">{r.name}</h4>
                          <div className="flex items-center gap-2 flex-wrap mt-1">
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#00f2fe]/15 text-[#00f2fe] font-semibold border border-[#00f2fe]/30">
                              {r.position}
                            </span>
                            <span className="text-xs text-gray-400">Roll: {r.rollNo}</span>
                            <span className="text-xs text-gray-400">• Dept: {r.department}</span>
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                            r.status === 'selected'
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.3)]'
                              : r.status === 'shortlisted'
                              ? 'bg-green-500/20 text-green-400 border-green-500/40 shadow-[0_0_10px_rgba(34,197,94,0.3)]'
                              : r.status === 'rejected'
                              ? 'bg-red-500/20 text-red-400 border-red-500/40'
                              : 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>

                      {/* GOOGLE MEET SESSION & TIMER CARD (Dec 5 Saturday) */}
                      <div className="mt-3 p-4 rounded-xl bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-purple-950/40 border border-[#00f2fe]/30 text-center space-y-3">
                        <div className="flex items-center justify-center gap-2 text-white font-semibold text-sm">
                          <Video className="w-4 h-4 text-[#00f2fe]" />
                          <span>Google Meet Interaction Session</span>
                        </div>
                        <p className="text-xs text-gray-300">
                          Date: <strong className="text-white">Saturday, 5th December 2026</strong> • Official KIIT Email Login Required
                        </p>

                        {isMeetLive ? (
                          /* JOIN MEET BUTTON (Active when live or enabled by admin) */
                          <div className="pt-1">
                            <a
                              href={r.meetLink || meetSettings.meetLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-primary bg-gradient-to-r from-[#00f2fe] to-[#4facfe] hover:from-[#00c8d6] hover:to-[#3b8fd9] text-black font-extrabold flex items-center justify-center gap-2 py-3 px-6 rounded-xl shadow-[0_0_20px_rgba(0,242,254,0.4)] transition-all w-full text-sm"
                            >
                              <Video className="w-4 h-4" /> Join Google Meet Now
                            </a>
                            <p className="text-[11px] text-gray-400 mt-2">
                              Make sure you are signed into Chrome with your @kiit.ac.in account before joining.
                            </p>
                          </div>
                        ) : (
                          /* TIMER COUNTDOWN (Before meeting goes live) */
                          <div className="pt-1 space-y-2">
                            <p className="text-[11px] text-[#00f2fe] font-semibold tracking-wide uppercase">
                              Join Meeting Button Opens In:
                            </p>
                            <div className="flex items-center justify-center gap-2">
                              <div className="bg-[#0b0f19] border border-white/10 px-3 py-1.5 rounded-lg text-center min-w-[50px]">
                                <span className="text-base font-bold text-white block">
                                  {String(timeLeft.days).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] text-gray-400 uppercase">Days</span>
                              </div>
                              <span className="text-white font-bold">:</span>
                              <div className="bg-[#0b0f19] border border-white/10 px-3 py-1.5 rounded-lg text-center min-w-[50px]">
                                <span className="text-base font-bold text-white block">
                                  {String(timeLeft.hours).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] text-gray-400 uppercase">Hours</span>
                              </div>
                              <span className="text-white font-bold">:</span>
                              <div className="bg-[#0b0f19] border border-white/10 px-3 py-1.5 rounded-lg text-center min-w-[50px]">
                                <span className="text-base font-bold text-white block">
                                  {String(timeLeft.minutes).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] text-gray-400 uppercase">Mins</span>
                              </div>
                              <span className="text-white font-bold">:</span>
                              <div className="bg-[#0b0f19] border border-white/10 px-3 py-1.5 rounded-lg text-center min-w-[50px]">
                                <span className="text-base font-bold text-white block">
                                  {String(timeLeft.seconds).padStart(2, '0')}
                                </span>
                                <span className="text-[9px] text-gray-400 uppercase">Secs</span>
                              </div>
                            </div>
                            <p className="text-[11px] text-gray-400">
                              Meeting link will unlock automatically right here on 5th Dec Saturday.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* WORKSHOP REGISTRATION RESULTS */}
              {workshopResults.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-purple-400" /> Workshops &amp; Hackathons
                  </h3>

                  {workshopResults.map((r) => (
                    <div key={r.id} className="rounded-xl bg-white/5 border border-white/10 p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-white">{r.workshopTitle}</h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            r.checkedIn ? 'bg-green-500/15 text-green-400' : 'bg-white/5 text-muted-custom'
                          }`}
                        >
                          {r.checkedIn ? 'Checked In' : 'Not Checked In'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-muted-custom">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 accent-text" />{' '}
                          {new Date(r.workshopStartAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 accent-text" /> {r.dept}
                        </span>
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 accent-text" /> Registered{' '}
                          {new Date(r.registeredAt).toLocaleDateString()}
                        </span>
                      </div>
                      <a
                        href={`/checkin/${r.qrCode}`}
                        className="text-sm accent-text hover:opacity-70 mt-3 inline-block font-medium"
                      >
                        View QR / Check-in page →
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {/* EMPTY STATE */}
              {recruitmentResults.length === 0 && workshopResults.length === 0 && (
                <div className="text-center py-6">
                  <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-2 opacity-80" />
                  <p className="text-white font-medium">No registrations found for this email.</p>
                  <p className="text-xs text-muted-custom mt-1">
                    Please make sure you entered the exact official KIIT Email ID (@kiit.ac.in) used during registration.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
