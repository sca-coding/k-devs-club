'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs, doc, setDoc, updateDoc, deleteDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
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

// ===== Workshop Form =====
function WorkshopForm({ workshop, onClose, onSaved }: { workshop: Workshop | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: workshop?.title ?? '',
    description: workshop?.description ?? '',
    bannerUrl: workshop?.bannerUrl ?? '',
    startAt: workshop ? new Date(workshop.startAt).toISOString().slice(0, 16) : '',
    regDeadline: workshop ? new Date(workshop.regDeadline).toISOString().slice(0, 16) : '',
    status: workshop?.status ?? 'upcoming',
    meetLink: workshop?.meetLink ?? '',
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
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Google Meet / Live Link</label>
            <input placeholder="https://meet.google.com/..." value={form.meetLink} onChange={(e) => setForm({ ...form, meetLink: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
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

  useEffect(() => {
    (async () => {
      try {
        const q = query(
          collection(db, 'registrations'),
          where('workshopId', '==', workshop.id)
        );
        const querySnapshot = await getDocs(q);
        const list: Registration[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Registration);
        });
        // Sort registrations by registeredAt locally to avoid composite index requirements
        list.sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime());
        setRegs(list);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [workshop.id]);

  async function toggleCheckIn(r: Registration) {
    try {
      const updatedCheckedIn = !r.checkedIn;
      await updateDoc(doc(db, 'registrations', r.id), { checkedIn: updatedCheckedIn });
      setRegs(regs.map((x) => x.id === r.id ? { ...x, checkedIn: updatedCheckedIn } : x));
      toast.success(r.checkedIn ? 'Unchecked in' : 'Checked in');
    } catch {
      toast.error('Update failed');
    }
  }

  async function deleteRegistration(rId: string) {
    if (!window.confirm('Are you sure you want to delete this registration?')) return;
    try {
      await deleteDoc(doc(db, 'registrations', rId));
      setRegs(regs.filter((x) => x.id !== rId));
      toast.success('Registration deleted');
    } catch {
      toast.error('Failed to delete registration');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-3xl w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold">{workshop.title}</h3>
            <p className="text-muted-custom text-sm">{regs.length} registration{regs.length !== 1 ? 's' : ''}</p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 accent-text animate-spin" /></div>
        ) : regs.length === 0 ? (
          <p className="text-muted-custom text-center py-12">No registrations yet.</p>
        ) : (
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
        )}
      </div>
    </div>
  );
}
