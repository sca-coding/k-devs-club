'use client';

import { useState } from 'react';
import { Search, CheckCircle2, Clock, Calendar, ArrowLeft } from 'lucide-react';
import type { RegistrationWithWorkshop } from '@/lib/types';

export default function StatusPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RegistrationWithWorkshop[] | null>(null);
  const [searched, setSearched] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!email.toLowerCase().endsWith('@kiit.ac.in')) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/status?email=${encodeURIComponent(email.toLowerCase())}`);
      if (!res.ok) throw new Error('Failed to fetch status');
      const data = await res.json();
      setResults(data);
    } catch (err) {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="max-w-lg w-full">
        <a href="/" className="text-muted-custom hover:accent-text transition-colors text-sm flex items-center gap-2 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to home
        </a>

        <div className="glass-card p-8">
          <h1 className="text-2xl font-semibold mb-2">Check Your Registration</h1>
          <p className="text-muted-custom text-sm mb-6">Enter your KIIT email to see your event registrations.</p>

          <form onSubmit={search} className="space-y-4">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="1234567@kiit.ac.in"
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-muted-custom focus:outline-none focus:border-[#00f2fe]"
            />
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? 'Searching...' : <><Search className="w-4 h-4" /> Check Status</>}
            </button>
          </form>

          {searched && !loading && (
            <div className="mt-8 space-y-3">
              {results && results.length === 0 ? (
                <p className="text-muted-custom text-center py-4">No registrations found for this email.</p>
              ) : (
                results?.map((r) => (
                  <div key={r.id} className="rounded-xl bg-white/5 border border-white/10 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{r.workshopTitle}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        r.checkedIn ? 'bg-green-500/15 text-green-400' : 'bg-white/5 text-muted-custom'
                      }`}>
                        {r.checkedIn ? 'Checked In' : 'Not Checked In'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-custom">
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3 accent-text" /> {new Date(r.workshopStartAt).toLocaleDateString()}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3 accent-text" /> {r.dept}</span>
                      <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 accent-text" /> Registered {new Date(r.registeredAt).toLocaleDateString()}</span>
                    </div>
                    <a href={`/checkin/${r.qrCode}`} className="text-sm accent-text hover:opacity-70 mt-3 inline-block">
                      View QR / Check-in page →
                    </a>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
