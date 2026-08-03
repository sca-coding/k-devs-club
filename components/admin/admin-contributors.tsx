'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs, doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Contributor } from '@/lib/types';
import { Plus, Pencil, Trash2, X, Loader2, Github, Linkedin, Twitter, Instagram, Globe } from 'lucide-react';
import { toast } from 'sonner';

export function AdminContributors() {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Contributor | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const q = query(collection(db, 'contributors'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const list: Contributor[] = [];
      querySnapshot.forEach((doc) => {
        list.push({ id: doc.id, ...doc.data() } as Contributor);
      });
      setContributors(list);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load contributors');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function del(c: Contributor) {
    if (!confirm(`Delete contributor "${c.name}"?`)) return;
    try {
      await deleteDoc(doc(db, 'contributors', c.id));
      toast.success('Contributor deleted');
      load();
    } catch {
      toast.error('Delete failed');
    }
  }

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 accent-text animate-spin" /></div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Contributors</h2>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add Contributor
        </button>
      </div>

      {contributors.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-muted-custom">No contributors yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {contributors.map((c) => (
            <div key={c.id} className="glass-card p-5">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-white/5">
                  {c.picUrl ? (
                    <img src={c.picUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center accent-text font-bold">{c.name.charAt(0)}</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{c.name}</h3>
                  <p className="text-muted-custom text-xs truncate">{c.designation}</p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => { setEditing(c); setShowForm(true); }} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                    <Pencil className="w-3.5 h-3.5 text-muted-custom" />
                  </button>
                  <button onClick={() => del(c)} className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <ContributorForm
          contributor={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={() => { setShowForm(false); setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

function ContributorForm({ contributor, onClose, onSaved }: { contributor: Contributor | null; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    name: contributor?.name ?? '',
    designation: contributor?.designation ?? '',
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
    if (!form.name) { toast.error('Name is required'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        designation: form.designation,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold">{contributor ? 'Edit Contributor' : 'New Contributor'}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Designation</label>
            <input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Profile Picture</label>
            <div className="flex gap-3">
              <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadPic(e.target.files[0])} className="text-sm text-muted-custom file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#00f2fe]/15 file:text-[#00f2fe] file:cursor-pointer" />
              {uploading && <Loader2 className="w-4 h-4 animate-spin accent-text" />}
            </div>
            {form.picUrl && <img src={form.picUrl} alt="" className="mt-3 w-20 h-20 object-cover rounded-full" />}
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2">Social Links</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Github className="w-4 h-4 text-muted-custom" />
                <input placeholder="GitHub URL" value={form.github} onChange={(e) => setForm({ ...form, github: e.target.value })} className="w-full px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
              </div>
              <div className="flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-muted-custom" />
                <input placeholder="LinkedIn URL" value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} className="w-full px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
              </div>
              <div className="flex items-center gap-2">
                <Twitter className="w-4 h-4 text-muted-custom" />
                <input placeholder="Twitter/X URL" value={form.twitter} onChange={(e) => setForm({ ...form, twitter: e.target.value })} className="w-full px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
              </div>
              <div className="flex items-center gap-2">
                <Instagram className="w-4 h-4 text-muted-custom" />
                <input placeholder="Instagram URL" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} className="w-full px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
              </div>
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-muted-custom" />
                <input placeholder="Website URL" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full px-4 py-2 text-sm rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]" />
              </div>
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save'}
          </button>
        </form>
      </div>
    </div>
  );
}
