'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, User, Mail, Building2, Phone, Sparkles, LogIn, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface CheckInData {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  dept: string;
  checkedIn: boolean;
  registeredAt: string;
  workshopTitle: string;
  workshopStartAt: string;
  workshopStatus: string;
  meetLink?: string;
}

export default function CheckInPage() {
  const params = useParams();
  const code = params.code as string;
  const [data, setData] = useState<CheckInData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [now, setNow] = useState(Date.now());

  async function loadData() {
    try {
      const res = await fetch(`/api/checkin?code=${encodeURIComponent(code)}`);
      if (!res.ok) {
        setNotFound(true);
      } else {
        const result = await res.json();
        setData(result as CheckInData);
      }
    } catch (err) {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [code]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function handleCheckIn() {
    setCheckingIn(true);
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        toast.success('Successfully Joined Workshop! 🎉');
        if (data) {
          setData({ ...data, checkedIn: true });
          if (data.meetLink) {
            window.open(data.meetLink, '_blank');
          } else {
            toast.info('Meeting link is not configured for this workshop yet.');
          }
        }
      } else {
        toast.error('Check-in failed');
      }
    } catch (err) {
      toast.error('An error occurred during check-in');
    } finally {
      setCheckingIn(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-card p-12 text-center">
          <div className="w-8 h-8 border-2 border-[#00f2fe] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-custom">Loading registration...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="glass-card p-12 text-center max-w-md">
          <h1 className="text-2xl font-semibold mb-2 text-red-400">Registration Not Found</h1>
          <p className="text-muted-custom">This QR code is invalid or has been revoked.</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const startAt = new Date(data.workshopStartAt).getTime();
  const isStarted = now >= startAt;
  const isCompleted = data.workshopStatus === 'completed';

  let timeLabel = '';
  let timeValue = '';
  if (isCompleted) {
    timeLabel = 'Event Completed';
    timeValue = '';
  } else if (isStarted) {
    timeLabel = 'Event In Progress';
    const elapsed = now - startAt;
    const h = Math.floor(elapsed / 3600000);
    const m = Math.floor((elapsed % 3600000) / 60000);
    const s = Math.floor((elapsed % 60000) / 1000);
    timeValue = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  } else {
    timeLabel = 'Starts In';
    const remaining = startAt - now;
    const d = Math.floor(remaining / 86400000);
    const h = Math.floor((remaining % 86400000) / 3600000);
    const m = Math.floor((remaining % 3600000) / 60000);
    const s = Math.floor((remaining % 60000) / 1000);
    timeValue = d > 0 ? `${d}d ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="max-w-md w-full">
        <div className="glass-card p-8 text-center">
          <div className="text-2xl font-bold mb-1">
            K<span className="accent-text">{'{devs}'}</span>
          </div>
          <p className="text-muted-custom text-sm mb-6">Event Ticket &amp; Check-In</p>

          <h1 className="text-xl font-semibold mb-1">{data.workshopTitle}</h1>
          <p className="text-muted-custom text-sm mb-6">
            {new Date(data.workshopStartAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>

          {/* Timer */}
          <div className={`rounded-2xl p-6 mb-6 ${isCompleted ? 'bg-gray-500/10' : isStarted ? 'bg-green-500/10' : 'bg-[#00f2fe]/10'}`}>
            <p className="text-muted-custom text-sm mb-1">{timeLabel}</p>
            {timeValue && (
              <p className={`text-4xl font-bold font-mono ${isStarted ? 'text-green-400' : 'accent-text'}`}>
                {timeValue}
              </p>
            )}
            {isCompleted && <p className="text-2xl font-bold text-gray-400">Thank you for attending!</p>}
          </div>

          {/* Action button / Check-in status */}
          <div className="mb-6">
            {data.checkedIn ? (
              <div className="space-y-4">
                <div className="rounded-xl p-4 bg-green-500/15 border border-green-500/30">
                  <div className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                    <span className="text-green-400 font-semibold font-sans">Checked In / Joined</span>
                  </div>
                </div>
                {data.meetLink && (
                  <button
                    onClick={() => data.meetLink && window.open(data.meetLink, '_blank')}
                    className="w-full btn btn-primary py-4 px-6 rounded-xl flex items-center justify-center gap-2 text-black font-bold text-lg shadow-lg hover:scale-102 transition-transform"
                  >
                    <ExternalLink className="w-5 h-5" /> Open Meet Session
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={handleCheckIn}
                disabled={checkingIn}
                className="w-full btn btn-primary py-4 px-6 rounded-xl flex items-center justify-center gap-2 text-black font-bold text-lg shadow-lg hover:scale-102 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {checkingIn ? (
                  <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-5 h-5" /> Join Workshop Now
                  </>
                )}
              </button>
            )}
          </div>

          {/* Student details */}
          <div className="space-y-3 text-left text-sm bg-white/5 p-5 rounded-xl border border-white/5">
            <h4 className="text-xs font-semibold text-muted-custom uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 accent-text" /> Student Details
            </h4>
            <div className="flex items-center gap-3 text-muted-custom">
              <User className="w-4 h-4 accent-text" />
              <span className="text-white font-medium">{data.name}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-custom">
              <Mail className="w-4 h-4 accent-text" />
              <span>{data.email}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-custom">
              <Building2 className="w-4 h-4 accent-text" />
              <span>{data.dept}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-custom">
              <Phone className="w-4 h-4 accent-text" />
              <span>{data.whatsapp}</span>
            </div>
          </div>

          <p className="text-muted-custom text-xs mt-6 pt-6 border-t border-white/5">
            Registered on {new Date(data.registeredAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
          </p>
        </div>
      </div>
    </div>
  );
}
