'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs, doc, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Contributor } from '@/lib/types';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Github,
  Linkedin,
  Twitter,
  Instagram,
  Globe,
  Sparkles,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

const DEFAULT_POSITIONS = [
  { roleType: 'mentor', designation: 'Club Mentor & Advisor' },
  { roleType: 'president', designation: 'President' },
  { roleType: 'vice_president', designation: 'Vice President' },
  { roleType: 'coordinator', designation: 'Coordinator' },
  { roleType: 'secretary', designation: 'Secretary' },
  { roleType: 'web_developer', designation: 'Lead Web Developer' },
  { roleType: 'social_media', designation: 'Social Media Handler' },
];

const ROLE_WEIGHT: Record<string, number> = {
  mentor: 1,
  president: 2,
  vice_president: 3,
  coordinator: 4,
  secretary: 5,
  web_developer: 6,
  social_media: 7,
  other: 8,
};

export function AdminContributors() {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Contributor | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchSession, setBatchSession] = useState('2026-27');
  const [selectedFilterSession, setSelectedFilterSession] = useState<string>('all');
  const [reordering, setReordering] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/contributors', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setContributors(Array.isArray(data.items) ? data.items : []);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load contributors');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function del(c: Contributor) {
    if (!confirm(`Delete contributor "${c.name}"?`)) return;
    try {
      const res = await fetch(`/api/contributors?id=${encodeURIComponent(c.id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Contributor deleted');
      load();
    } catch {
      toast.error('Delete failed');
    }
  }

  // Delete an entire session batch
  async function deleteWholeSession(sessionName: string) {
    const toDelete = contributors.filter((c) => (c.session || '2026-27') === sessionName);
    if (toDelete.length === 0) {
      toast.error('No contributors found in this session');
      return;
    }

    if (
      !confirm(
        `Are you sure you want to completely DELETE Session "${sessionName}" and all ${toDelete.length} team members under it?`
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      const batch = writeBatch(db);
      toDelete.forEach((c) => {
        batch.delete(doc(db, 'contributors', c.id));
      });
      await batch.commit();

      toast.success(`Deleted Session ${sessionName} and ${toDelete.length} members`);
      setSelectedFilterSession('all');
      load();
    } catch (e) {
      console.error(e);
      toast.error('Failed to delete session');
    } finally {
      setLoading(false);
    }
  }

  // Slide / Reorder Contributor (Move Up or Down in Order)
  async function moveItem(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === filtered.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const currentItem = filtered[index];
    const targetItem = filtered[targetIndex];

    try {
      setReordering(true);
      const newCurrentOrder = targetIndex;
      const newTargetOrder = index;

      await updateDoc(doc(db, 'contributors', currentItem.id), { order: newCurrentOrder });
      await updateDoc(doc(db, 'contributors', targetItem.id), { order: newTargetOrder });

      // Optimistic state update
      setContributors((prev) =>
        prev.map((c) => {
          if (c.id === currentItem.id) return { ...c, order: newCurrentOrder };
          if (c.id === targetItem.id) return { ...c, order: newTargetOrder };
          return c;
        })
      );
      toast.success(`Shifted "${currentItem.name}" ${direction}!`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to change order');
    } finally {
      setReordering(false);
    }
  }

  // Create full team structure for a batch
  async function createBatchSlots() {
    if (!batchSession.trim()) {
      toast.error('Please enter a session name (e.g. 2026-27)');
      return;
    }

    try {
      setLoading(true);
      let orderIndex = 0;
      const batchPromises = DEFAULT_POSITIONS.map((p) => {
        const newRef = doc(collection(db, 'contributors'));
        orderIndex++;
        return setDoc(newRef, {
          name: `${p.designation} (Vacant)`,
          designation: p.designation,
          roleType: p.roleType,
          session: batchSession.trim(),
          order: orderIndex,
          picUrl: '',
          socialLinks: {},
          createdAt: new Date().toISOString(),
        });
      });

      await Promise.all(batchPromises);
      toast.success(`Generated ${DEFAULT_POSITIONS.length} team slots for Batch ${batchSession}!`);
      setShowBatchModal(false);
      setSelectedFilterSession(batchSession.trim());
      load();
    } catch (e) {
      console.error(e);
      toast.error('Failed to generate batch slots');
    } finally {
      setLoading(false);
    }
  }

  const sessions = Array.from(
    new Set(['2026-27', ...contributors.map((c) => c.session).filter(Boolean)])
  ) as string[];

  const filtered = contributors
    .filter((c) => {
      if (selectedFilterSession === 'all') return true;
      return (c.session || '2026-27') === selectedFilterSession;
    })
    .sort((a, b) => {
      const wA = ROLE_WEIGHT[a.roleType || 'other'] ?? 8;
      const wB = ROLE_WEIGHT[b.roleType || 'other'] ?? 8;
      if (wA !== wB) return wA - wB;
      return (a.order ?? 99) - (b.order ?? 99);
    });

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 accent-text animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Team &amp; Contributors Management</h2>
          <p className="text-xs text-muted-custom">
            Manage batches, organization hierarchy, mentors, leads, and custom slide ordering.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Generate Batch Structure */}
          <button
            onClick={() => setShowBatchModal(true)}
            className="btn-secondary flex items-center gap-2 text-xs py-2 px-3 rounded-lg border border-[#00f2fe]/30 text-[#00f2fe]"
          >
            <Sparkles className="w-3.5 h-3.5" /> Initialize Batch Hierarchy
          </button>

          <button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="btn-primary flex items-center gap-1.5 text-xs py-2 px-3 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Add Member
          </button>
        </div>
      </div>

      {/* Filter by Session & Delete Session Option */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3 rounded-xl bg-white/5 border border-white/10">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs text-muted-custom font-semibold">Filter Batch:</span>
          <button
            onClick={() => setSelectedFilterSession('all')}
            className={`px-3 py-1 text-xs rounded-lg transition-colors ${
              selectedFilterSession === 'all'
                ? 'bg-[#00f2fe]/20 text-[#00f2fe] border border-[#00f2fe]/40 font-bold'
                : 'bg-white/5 text-gray-400 hover:text-white'
            }`}
          >
            All Batches ({contributors.length})
          </button>
          {sessions.map((s) => (
            <button
              key={s}
              onClick={() => setSelectedFilterSession(s)}
              className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                selectedFilterSession === s
                  ? 'bg-[#00f2fe]/20 text-[#00f2fe] border border-[#00f2fe]/40 font-bold'
                  : 'bg-white/5 text-gray-400 hover:text-white'
              }`}
            >
              Batch {s}
            </button>
          ))}
        </div>

        {/* Delete Active Session Button (Only if a specific session is selected) */}
        {selectedFilterSession !== 'all' && (
          <button
            onClick={() => deleteWholeSession(selectedFilterSession)}
            className="px-3 py-1 text-xs rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30 font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3 h-3" /> Delete Session {selectedFilterSession}
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-muted-custom">No team members found for this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-gray-400 flex items-center gap-1">
            <span>💡 Tip: Click Up/Down arrows to slide and reorder contributors position.</span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c, index) => (
              <div
                key={c.id}
                className={`glass-card p-4 rounded-xl border relative transition-all ${
                  c.roleType === 'mentor'
                    ? 'border-[#ffbd2e]/50 bg-[#ffbd2e]/5'
                    : c.roleType === 'president' || c.roleType === 'vice_president'
                    ? 'border-[#00f2fe]/50 bg-[#00f2fe]/5'
                    : 'border-white/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Photo */}
                  <div className="w-14 h-14 rounded-full overflow-hidden flex-shrink-0 bg-white/5 border border-white/10">
                    {c.picUrl ? (
                      <img src={c.picUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center accent-text font-bold text-lg">
                        {c.name.charAt(0)}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-bold text-white text-sm truncate">{c.name}</h3>
                      {c.roleType === 'mentor' && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#ffbd2e] text-black font-extrabold uppercase">
                          Mentor
                        </span>
                      )}
                      {(c.roleType === 'president' || c.roleType === 'vice_president') && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#00f2fe] text-black font-extrabold uppercase">
                          {c.roleType === 'president' ? 'President' : 'VP'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#00f2fe] truncate mt-0.5">{c.designation}</p>
                    <p className="text-[11px] text-gray-400 mt-1">
                      Batch: <span className="text-gray-200 font-semibold">{c.session || '2026-27'}</span>
                    </p>
                  </div>

                  {/* Slide Reorder & Action Buttons */}
                  <div className="flex flex-col gap-1 items-end shrink-0">
                    <div className="flex gap-1">
                      <button
                        onClick={() => moveItem(index, 'up')}
                        disabled={index === 0 || reordering}
                        className="p-1 rounded bg-white/5 hover:bg-[#00f2fe]/20 text-gray-300 hover:text-[#00f2fe] disabled:opacity-20 transition-colors"
                        title="Slide Up / Previous"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => moveItem(index, 'down')}
                        disabled={index === filtered.length - 1 || reordering}
                        className="p-1 rounded bg-white/5 hover:bg-[#00f2fe]/20 text-gray-300 hover:text-[#00f2fe] disabled:opacity-20 transition-colors"
                        title="Slide Down / Next"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex gap-1 mt-1">
                      <button
                        onClick={() => {
                          setEditing(c);
                          setShowForm(true);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                        title="Edit Details"
                      >
                        <Pencil className="w-3.5 h-3.5 text-muted-custom" />
                      </button>
                      <button
                        onClick={() => del(c)}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 transition-colors"
                        title="Delete Member"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal to Initialize Full Batch Structure */}
      {showBatchModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowBatchModal(false)}
        >
          <div
            className="glass-card max-w-md w-full p-6 rounded-xl border border-[#00f2fe]/30"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00f2fe]" /> Initialize Batch Team Slots
              </h3>
              <button onClick={() => setShowBatchModal(false)}>
                <X className="w-4 h-4 text-muted-custom hover:text-white" />
              </button>
            </div>

            <p className="text-xs text-muted-custom mb-4 leading-relaxed">
              Creates slots for: 1 Mentor, President, Vice President, Coordinator, Secretary, Web Developer, Social Media Handler for a new session.
            </p>

            <div className="mb-4">
              <label className="text-xs font-semibold text-gray-300 block mb-1">Session / Batch Name</label>
              <input
                type="text"
                value={batchSession}
                onChange={(e) => setBatchSession(e.target.value)}
                placeholder="e.g. 2026-27"
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#00f2fe]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBatchModal(false)}
                className="btn-secondary py-2 px-3 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={createBatchSlots}
                className="btn-primary py-2 px-4 text-xs rounded-lg font-bold flex items-center gap-1.5"
              >
                Create Batch Slots
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <ContributorForm
          contributor={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function ContributorForm({
  contributor,
  onClose,
  onSaved,
}: {
  contributor: Contributor | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: contributor?.name ?? '',
    designation: contributor?.designation ?? '',
    roleType: contributor?.roleType ?? 'coordinator',
    session: contributor?.session ?? '2026-27',
    order: contributor?.order ?? 99,
    picUrl: contributor?.picUrl ?? '',
    github: contributor?.socialLinks?.github ?? '',
    linkedin: contributor?.socialLinks?.linkedin ?? '',
    twitter: contributor?.socialLinks?.twitter ?? '',
    instagram: contributor?.socialLinks?.instagram ?? '',
    website: contributor?.socialLinks?.website ?? '',
  });

  async function uploadPic(file: File) {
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
      setForm({ ...form, picUrl: data.url });
      toast.success('Photo uploaded');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        designation: form.designation.trim() || 'Core Member',
        roleType: form.roleType,
        session: form.session.trim() || '2026-27',
        order: Number(form.order) || 99,
        picUrl: form.picUrl,
        socialLinks: {
          github: form.github || null,
          linkedin: form.linkedin || null,
          twitter: form.twitter || null,
          instagram: form.instagram || null,
          website: form.website || null,
        },
        createdAt: contributor?.createdAt ?? new Date().toISOString(),
      };

      if (contributor) {
        await updateDoc(doc(db, 'contributors', contributor.id), payload);
      } else {
        const newDocRef = doc(collection(db, 'contributors'));
        await setDoc(newDocRef, payload);
      }
      toast.success(contributor ? 'Contributor updated' : 'Contributor added');
      onSaved();
    } catch {
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="glass-card max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-3">
          <h3 className="text-xl font-bold text-white">
            {contributor ? 'Edit Member Details' : 'Add Team Member'}
          </h3>
          <button onClick={onClose}>
            <X className="w-5 h-5 text-muted-custom hover:text-white" />
          </button>
        </div>

        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-300 mb-1 block">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Sumit Kumar"
                className="w-full px-3 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 mb-1 block">Session / Batch</label>
              <input
                required
                value={form.session}
                onChange={(e) => setForm({ ...form, session: e.target.value })}
                placeholder="e.g. 2026-27"
                className="w-full px-3 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-300 mb-1 block">Hierarchy Level / Role</label>
              <select
                value={form.roleType}
                onChange={(e) => setForm({ ...form, roleType: e.target.value as any })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#0b0f19] border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              >
                <option value="mentor">1. Club Mentor</option>
                <option value="president">2. President</option>
                <option value="vice_president">3. Vice President</option>
                <option value="coordinator">4. Coordinator</option>
                <option value="secretary">5. Secretary</option>
                <option value="web_developer">6. Web Developer</option>
                <option value="social_media">7. Social Media Handler</option>
                <option value="other">8. Core Member / Contributor</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 mb-1 block">Display Designation</label>
              <input
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                placeholder="e.g. President / Mentor"
                className="w-full px-3 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
          </div>

          {/* Picture Upload */}
          <div>
            <label className="text-xs font-semibold text-gray-300 mb-1 block">Profile Picture</label>
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && uploadPic(e.target.files[0])}
                className="text-xs text-muted-custom file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#00f2fe]/15 file:text-[#00f2fe] file:cursor-pointer"
              />
              {uploading && <Loader2 className="w-4 h-4 animate-spin text-[#00f2fe]" />}
            </div>
            {form.picUrl && (
              <div className="mt-2 flex items-center gap-2">
                <img
                  src={form.picUrl}
                  alt=""
                  className="w-14 h-14 object-cover rounded-full border border-[#00f2fe]/50"
                />
                <span className="text-xs text-green-400">Photo attached</span>
              </div>
            )}
          </div>

          {/* Social Links */}
          <div className="pt-2 border-t border-white/10">
            <h4 className="text-xs font-semibold text-gray-300 mb-2">Social Profiles</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-muted-custom shrink-0" />
                <input
                  placeholder="LinkedIn URL"
                  value={form.linkedin}
                  onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>
              <div className="flex items-center gap-2">
                <Github className="w-4 h-4 text-muted-custom shrink-0" />
                <input
                  placeholder="GitHub URL"
                  value={form.github}
                  onChange={(e) => setForm({ ...form, github: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full py-2.5 text-sm rounded-lg flex items-center justify-center gap-2 font-bold mt-4"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving...
              </>
            ) : (
              'Save Contributor'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
