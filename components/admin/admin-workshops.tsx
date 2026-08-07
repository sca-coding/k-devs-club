'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs, doc, setDoc, updateDoc, deleteDoc, where } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import type { Workshop, Registration, WorkshopStatus } from '@/lib/types';
import { Plus, Pencil, Trash2, Users, X, Loader2, CheckCircle2, Clock, Calendar } from 'lucide-react';
import { toast } from 'sonner';

export function AdminWorkshops() {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Workshop | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [viewing, setViewing] = useState<Workshop | null>(null);

  async function load() {
    setLoading(true);
    try {
      const q = query(collection(db, 'workshops'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const list: Workshop[] = [];
      querySnapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Workshop);
      });
      setWorkshops(list);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load workshops');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function del(w: Workshop) {
    if (!confirm(`Delete "${w.title}"? This also removes all registrations.`)) return;
    try {
      await deleteDoc(doc(db, 'workshops', w.id));
      toast.success('Workshop deleted');
      load();
    } catch {
      toast.error('Delete failed');
    }
  }

  async function markCompleted(w: Workshop) {
    try {
      await updateDoc(doc(db, 'workshops', w.id), { status: 'completed' });
      toast.success('Marked as completed');
      load();
    } catch {
      toast.error('Update failed');
    }
  }

  function fmt(d: string) {
    return new Date(d).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 accent-text animate-spin" /></div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Workshops &amp; Hackathons</h2>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> New Event
        </button>
      </div>

      {workshops.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-muted-custom">No events yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {workshops.map((w) => (
            <div key={w.id} className="glass-card p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-white/5">
                {w.bannerUrl ? (
                  <img src={w.bannerUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"><Calendar className="w-6 h-6 accent-text opacity-50" /></div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{w.title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-custom mt-1">
                  <span className={`px-2 py-0.5 rounded-full ${w.status === 'upcoming' ? 'bg-[#00f2fe]/15 text-[#00f2fe]' : w.status === 'ongoing' ? 'bg-green-500/15 text-green-400' : 'bg-gray-500/15 text-gray-400'}`}>{w.status}</span>
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {fmt(w.startAt)}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Deadline: {fmt(w.regDeadline)}</span>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => setViewing(w)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors" title="View registrations">
                  <Users className="w-4 h-4 accent-text" />
                </button>
                <button onClick={() => { setEditing(w); setShowForm(true); }} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors" title="Edit">
                  <Pencil className="w-4 h-4 text-muted-custom" />
                </button>
                {w.status !== 'completed' && (
                  <button onClick={() => markCompleted(w)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors" title="Mark completed">
                    <CheckCircle2 className="w-4 h-4 text-green-400" />
                  </button>
                )}
                <button onClick={() => del(w)} className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 transition-colors" title="Delete">
                  <Trash2 className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <WorkshopForm
          workshop={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={() => { setShowForm(false); setEditing(null); load(); }}
        />
      )}

      {viewing && (
        <RegistrationsModal workshop={viewing} onClose={() => setViewing(null)} />
      )}
    </div>
  );
}

import { toLocalISOString } from '@/lib/utils';

// ===== Workshop Form =====
function WorkshopForm({ workshop, onClose, onSaved }: { workshop: Workshop | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: workshop?.title ?? '',
    description: workshop?.description ?? '',
    bannerUrl: workshop?.bannerUrl ?? '',
    startAt: workshop ? toLocalISOString(workshop.startAt) : '',
    regDeadline: workshop ? toLocalISOString(workshop.regDeadline) : '',
    status: workshop?.status ?? 'upcoming',
    meetLink: workshop?.meetLink ?? '',
    meetStartAt: workshop?.meetStartAt ? toLocalISOString(workshop.meetStartAt) : '',
  });

  async function uploadBanner(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setForm({ ...form, bannerUrl: data.url });
      toast.success('Banner uploaded');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.startAt || !form.regDeadline) { toast.error('Fill all required fields'); return; }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        bannerUrl: form.bannerUrl,
        startAt: new Date(form.startAt).toISOString(),
        regDeadline: new Date(form.regDeadline).toISOString(),
        status: form.status as WorkshopStatus,
        meetLink: form.meetLink,
        meetStartAt: form.meetStartAt ? new Date(form.meetStartAt).toISOString() : '',
        createdAt: workshop?.createdAt ?? new Date().toISOString(),
      };
      
      if (workshop) {
        await updateDoc(doc(db, 'workshops', workshop.id), payload);
      } else {
        const newDocRef = doc(collection(db, 'workshops'));
        await setDoc(newDocRef, payload);
      }
      toast.success(workshop ? 'Workshop updated' : 'Workshop created');
      onSaved();
    } catch (err) {
      console.error(err);
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold">{workshop ? 'Edit Event' : 'New Event'}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Banner Image</label>
            <div className="flex gap-3">
              <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadBanner(e.target.files[0])} className="text-sm text-muted-custom file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#00f2fe]/15 file:text-[#00f2fe] file:cursor-pointer" />
              {uploading && <Loader2 className="w-4 h-4 animate-spin accent-text" />}
            </div>
            {form.bannerUrl && <img src={form.bannerUrl} alt="" className="mt-3 w-full h-32 object-cover rounded-lg" />}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Start Date/Time *</label>
              <input required type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Reg Deadline *</label>
              <input required type="datetime-local" value={form.regDeadline} onChange={(e) => setForm({ ...form, regDeadline: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Google Meet / Live Link</label>
              <input placeholder="https://meet.google.com/..." value={form.meetLink} onChange={(e) => setForm({ ...form, meetLink: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Meet Activation Time</label>
              <input type="datetime-local" value={form.meetStartAt} onChange={(e) => setForm({ ...form, meetStartAt: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
            </div>
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WorkshopStatus })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]">
              <option value="upcoming" className="bg-[#0b0f19]">Upcoming</option>
              <option value="ongoing" className="bg-[#0b0f19]">Ongoing</option>
              <option value="completed" className="bg-[#0b0f19]">Completed</option>
            </select>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ===== Registrations Modal =====
function RegistrationsModal({ workshop, onClose }: { workshop: Workshop; onClose: () => void }) {
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [testEmail, setTestEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState<'test' | 'all' | null>(null);
  const [customMessage, setCustomMessage] = useState(
    `Dear {{name}},\n\nWe are excited to welcome you to our upcoming workshop: {{workshopTitle}}!\n\n🗓️ Event Details:\n• Date & Time: {{date}}\n• Venue: {{venue}}\n\n🚀 Event Access Steps:\n1. Click the "View Ticket & Join Event" button below to open your dashboard.\n2. On your dashboard, a direct "Join Workshop" link will become active. Make sure to attend using your registered KIIT Mail ID.\n3. Once the workshop concludes, a live Quiz will start on the same dashboard.\n4. Complete the Quiz, and upon passing, your verified instant certificate will be generated and available for download immediately!\n\nYour Entry Passcode: {{passcode}}\nVerification ID: {{verificationId}}`
  );

  async function handleSendTestEmail() {
    if (!testEmail) {
      toast.error('Please enter a test email address');
      return;
    }
    setSendingEmail('test');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('/api/admin/registrations/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          workshopId: workshop.id,
          mode: 'dry-run',
          testEmail: testEmail,
          customMessage: customMessage,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to send test email');
      }

      toast.success(`Test email sent successfully to ${testEmail}! 🎓`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to send email');
    } finally {
      setSendingEmail(null);
    }
  }

  async function handleSendAllEmails() {
    if (!window.confirm(`Are you sure you want to send joining instructions to all ${regs.length} registered members?`)) return;
    setSendingEmail('all');
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('/api/admin/registrations/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          workshopId: workshop.id,
          mode: 'send',
          customMessage: customMessage,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to send emails');
      }

      const data = await res.json();
      toast.success(`Instructions sent successfully to all ${data.count} members! 🚀`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to send emails');
    } finally {
      setSendingEmail(null);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const token = await auth.currentUser?.getIdToken();
        if (!token) throw new Error('Not authenticated');

        const res = await fetch(`/api/admin/registrations?workshopId=${encodeURIComponent(workshop.id)}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to fetch registrations');
        }
        const list = await res.json();
        setRegs(list);
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || 'Failed to load registrations');
      } finally {
        setLoading(false);
      }
    })();
  }, [workshop.id]);

  async function toggleCheckIn(r: Registration) {
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const updatedCheckedIn = !r.checkedIn;
      const res = await fetch(`/api/admin/registrations?id=${encodeURIComponent(r.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ checkedIn: updatedCheckedIn }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update check-in');
      }
      setRegs(regs.map((x) => x.id === r.id ? { ...x, checkedIn: updatedCheckedIn } : x));
      toast.success(r.checkedIn ? 'Unchecked in' : 'Checked in');
    } catch (err: any) {
      toast.error(err.message || 'Update failed');
    }
  }

  async function deleteRegistration(rId: string) {
    if (!window.confirm('Are you sure you want to delete this registration?')) return;
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(`/api/admin/registrations?id=${encodeURIComponent(rId)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete registration');
      }
      setRegs(regs.filter((x) => x.id !== rId));
      toast.success('Registration deleted');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete registration');
    }
  }

  async function markAllCheckedIn() {
    if (!window.confirm('Are you sure you want to mark all registrations as checked in?')) return;
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(`/api/admin/registrations?workshopId=${encodeURIComponent(workshop.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ checkedIn: true }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update registrations');
      }
      setRegs(regs.map((x) => ({ ...x, checkedIn: true })));
      toast.success('All registrations marked as checked in');
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-3xl w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl font-semibold">{workshop.title}</h3>
            <p className="text-muted-custom text-sm">{regs.length} registration{regs.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="flex items-center gap-3">
            {regs.length > 0 && (
              <button
                onClick={markAllCheckedIn}
                className="px-4 py-2 rounded-lg bg-green-500/15 text-green-400 hover:bg-green-500/25 transition-colors text-xs font-semibold"
              >
                Mark All Checked In
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 accent-text animate-spin" /></div>
        ) : regs.length === 0 ? (
          <p className="text-muted-custom text-center py-12">No registrations yet.</p>
        ) : (
          <div className="space-y-6">
            {/* Email Blast Utility Section */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4">
              <h4 className="text-xs font-semibold text-[#00f2fe] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                📧 Send Event Joining Instructions Email
              </h4>
              <p className="text-xs text-muted-custom mb-3">
                Send details on how to join the workshop, entry passcodes, and instant certificate unlock steps to participants.
              </p>
              <div className="mb-4">
                <label className="block text-[10px] text-muted-custom uppercase mb-1">
                  Email Message Template (Placeholders: <code className="text-[#00f2fe] lowercase">{"{{name}}, {{workshopTitle}}, {{date}}, {{venue}}, {{passcode}}, {{verificationId}}"}</code>)
                </label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Type custom instructions here..."
                  rows={8}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-white/5 border border-white/10 text-white font-mono focus:outline-none focus:border-[#00f2fe] resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-[10px] text-muted-custom uppercase mb-1">Test Email Recipient</label>
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Enter email to test (e.g. your-email@kiit.ac.in)"
                    className="w-full px-3 py-2 text-xs rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
                  />
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    disabled={!!sendingEmail}
                    onClick={handleSendTestEmail}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-all disabled:opacity-50 font-medium whitespace-nowrap"
                  >
                    {sendingEmail === 'test' ? 'Sending...' : 'Test Send'}
                  </button>
                  <button
                    type="button"
                    disabled={!!sendingEmail}
                    onClick={handleSendAllEmails}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs rounded-lg bg-[#00f2fe] hover:bg-[#00f2fe]/90 text-black font-bold transition-all disabled:opacity-50 whitespace-nowrap"
                  >
                    {sendingEmail === 'all' ? 'Sending...' : `Send to All (${regs.length})`}
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-custom text-left border-b border-white/5">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Email</th>
                  <th className="pb-3 pr-4">Dept</th>
                  <th className="pb-3 pr-4">WhatsApp</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {regs.map((r) => (
                  <tr key={r.id} className="border-b border-white/5">
                    <td className="py-3 pr-4">{r.name}</td>
                    <td className="py-3 pr-4 text-muted-custom">{r.email}</td>
                    <td className="py-3 pr-4">{r.dept}</td>
                    <td className="py-3 pr-4 text-muted-custom">{r.whatsapp}</td>
                    <td className="py-3 text-right flex items-center justify-end gap-2">
                      <button
                        onClick={() => toggleCheckIn(r)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                          r.checkedIn ? 'bg-green-500/15 text-green-400 hover:bg-green-500/25' : 'bg-white/5 text-muted-custom hover:bg-white/10'
                        }`}
                      >
                        {r.checkedIn ? 'Checked In' : 'Mark In'}
                      </button>
                      <button
                        onClick={() => deleteRegistration(r.id)}
                        className="px-3 py-1 rounded-full text-xs font-medium bg-red-500/15 text-red-400 hover:bg-red-500/25 transition-colors"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
