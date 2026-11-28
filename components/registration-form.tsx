'use client';

import { useState } from 'react';
import { X, Loader2, CheckCircle2, QrCode } from 'lucide-react';
import type { Workshop } from '@/lib/types';
import { DEPARTMENTS } from '@/lib/types';
import { toast } from 'sonner';
import { triggerCelebrationCrackers } from '@/lib/confetti';

interface Props {
  workshop: Workshop;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function RegistrationForm({ workshop, open, onOpenChange }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({ name: '', whatsapp: '', email: '', dept: '' });

  if (!open) return null;

  function validate() {
    if (!form.name.trim()) return 'Full name is required';
    if (!/^\d{10,15}$/.test(form.whatsapp.replace(/\D/g, ''))) return 'Valid WhatsApp number required (10-15 digits)';
    if (!form.email.trim().toLowerCase().endsWith('@kiit.ac.in')) return 'Must use your KIIT email (@kiit.ac.in)';
    if (!form.dept) return 'Please select your department';
    return null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) { toast.error(err); return; }
    setSubmitting(true);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workshopId: workshop.id,
          name: form.name.trim(),
          whatsapp: form.whatsapp.trim(),
          email: form.email.trim().toLowerCase(),
          dept: form.dept,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      setDone(true);
      triggerCelebrationCrackers();
      toast.success('Registered! Check your KIIT email for the QR code.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  function close() {
    onOpenChange(false);
    setDone(false);
    setForm({ name: '', whatsapp: '', email: '', dept: '' });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={close}>
      <div className="glass-card max-w-md w-full p-8 relative max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} className="absolute top-4 right-4 text-muted-custom hover:text-white"><X className="w-5 h-5" /></button>

        {done ? (
          <div className="text-center py-8">
            <CheckCircle2 className="w-16 h-16 accent-text mx-auto mb-4" />
            <h3 className="text-2xl font-semibold mb-2">You&apos;re Registered!</h3>
            <p className="text-muted-custom text-sm mb-6">
              A confirmation email with your QR code has been sent to <span className="accent-text">{form.email}</span>.
              Scan it at the event to check in.
            </p>
            <button onClick={close} className="btn-primary">Close</button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-1">
              <QrCode className="w-5 h-5 accent-text" />
              <h3 className="text-xl font-semibold">Register for {workshop.title}</h3>
            </div>
            <p className="text-muted-custom text-sm mb-6">Use your official KIIT email ID only.</p>
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="text-sm text-muted-custom mb-1 block">Full Name</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]" placeholder="Your full name" />
              </div>
              <div>
                <label className="text-sm text-muted-custom mb-1 block">WhatsApp Number</label>
                <input required value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]" placeholder="10-digit mobile number" />
              </div>
              <div>
                <label className="text-sm text-muted-custom mb-1 block">KIIT Email</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]" placeholder="1234567@kiit.ac.in" />
              </div>
              <div>
                <label className="text-sm text-muted-custom mb-1 block">Department</label>
                <select required value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]">
                  <option value="" className="bg-[#0b0f19]">Select department</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d} className="bg-[#0b0f19]">{d}</option>
                  ))}
                </select>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full flex items-center justify-center gap-2">
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Registering...</> : 'Complete Registration'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
