'use client';

import { useState } from 'react';
import { X, Loader2, Sparkles, KeyRound, QrCode } from 'lucide-react';
import type { Workshop } from '@/lib/types';
import { toast } from 'sonner';

interface Props {
  workshop: Workshop;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function JoinModal({ workshop, open, onOpenChange }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [method, setMethod] = useState<'passcode' | 'qrcode'>('passcode');
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [qrCode, setQrCode] = useState('');

  if (!open) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload: any = { workshopId: workshop.id };
      if (method === 'passcode') {
        if (!email.trim().toLowerCase().endsWith('@kiit.ac.in')) {
          toast.error('Must use your KIIT email (@kiit.ac.in)');
          setSubmitting(false);
          return;
        }
        if (passcode.trim().length !== 4) {
          toast.error('Passcode must be 4 digits');
          setSubmitting(false);
          return;
        }
        payload.email = email.trim().toLowerCase();
        payload.passcode = passcode.trim();
      } else {
        if (!qrCode.trim()) {
          toast.error('Please enter your Registration ID / Code');
          setSubmitting(false);
          return;
        }
        payload.qrCode = qrCode.trim();
      }

      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');

      toast.success('Successfully Authenticated! Redirecting to event...');
      window.open(data.meetLink, '_blank');
      close();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to join');
    } finally {
      setSubmitting(false);
    }
  }

  function close() {
    onOpenChange(false);
    setEmail('');
    setPasscode('');
    setQrCode('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={close}>
      <div className="glass-card max-w-md w-full p-8 relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} className="absolute top-4 right-4 text-muted-custom hover:text-white"><X className="w-5 h-5" /></button>

        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-5 h-5 accent-text" />
          <h3 className="text-xl font-semibold">Join Live Session</h3>
        </div>
        <p className="text-muted-custom text-sm mb-6">{workshop.title}</p>

        {/* Method Toggle */}
        <div className="grid grid-cols-2 gap-2 mb-6 p-1 bg-white/5 rounded-lg border border-white/5">
          <button
            type="button"
            onClick={() => setMethod('passcode')}
            className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
              method === 'passcode' ? 'bg-[#00f2fe]/15 text-[#00f2fe] border border-[#00f2fe]/30' : 'text-muted-custom hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> Email &amp; Passcode
          </button>
          <button
            type="button"
            onClick={() => setMethod('qrcode')}
            className={`py-2 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
              method === 'qrcode' ? 'bg-[#00f2fe]/15 text-[#00f2fe] border border-[#00f2fe]/30' : 'text-muted-custom hover:text-white'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" /> Ticket ID / Code
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4 text-left">
          {method === 'passcode' ? (
            <>
              <div>
                <label className="text-xs font-medium text-muted-custom mb-1 block">KIIT Email ID *</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]"
                  placeholder="e.g. coding.fca@kiit.ac.in"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-custom mb-1 block">4-Digit Passcode *</label>
                <input
                  required
                  maxLength={4}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white font-mono text-center text-xl tracking-widest placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]"
                  placeholder="XXXX"
                />
                <span className="text-[10px] text-muted-custom mt-1 block">Sent to your registered email.</span>
              </div>
            </>
          ) : (
            <div>
              <label className="text-xs font-medium text-muted-custom mb-1 block">Ticket ID / QR Code string *</label>
              <input
                required
                value={qrCode}
                onChange={(e) => setQrCode(e.target.value)}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]"
                placeholder="Paste or type your 12-char ticket code"
              />
              <span className="text-[10px] text-muted-custom mt-1 block">Found on your ticket or under the QR code image.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary w-full py-4 text-black font-bold text-base mt-2 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Verify & Join Meeting'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
