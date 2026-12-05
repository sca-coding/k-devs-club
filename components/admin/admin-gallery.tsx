'use client';

import { useEffect, useState } from 'react';
import type { GalleryItem } from '@/lib/types';
import {
  Plus,
  Trash2,
  Pencil,
  Loader2,
  Image as ImageIcon,
  ArrowLeft,
  ArrowRight,
  X,
  Upload,
  Check,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { auth } from '@/lib/firebase';
import { AdminHeroSlides } from './admin-hero-slides';

const DEFAULT_CATEGORIES = ['Event', 'Certification', 'Designation'];

interface StagedFile {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
}

export function AdminGallery() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('Event');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);

  // Multiple file staging before upload
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [uploading, setUploading] = useState(false);

  // Filter & Edit state for saved items
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const allCategories = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...customCategories,
      ...items.map((i) => i.category).filter(Boolean),
    ])
  );

  async function load() {
    setLoading(true);
    try {
      const res = await fetch('/api/gallery');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      console.error('Failed to load gallery:', err);
      toast.error('Failed to load gallery items');
    } finally {
      setLoading(false);
    }
  }

  // AI Migration stats state
  const [migStats, setMigStats] = useState<{
    total: number;
    enhanced: number;
    pending: number;
    processing: number;
    failed: number;
  } | null>(null);
  const [migrating, setMigrating] = useState(false);

  async function loadMigrationStats() {
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) return;
      const res = await fetch('/api/admin/enhance-migrate', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setMigStats(await res.json());
      }
    } catch {
      // ignore
    }
  }

  async function runMigrationBatch(retryFailed = false, forceAll = false) {
    setMigrating(true);
    let totalEnhanced = 0;
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      // Loop batches automatically until no more candidates remain (max 15 batches safety cap)
      for (let round = 0; round < 15; round++) {
        const res = await fetch('/api/admin/enhance-migrate', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ retryFailed, forceAll, limit: 5 }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Migration failed');
        totalEnhanced += data.enhancedCount || 0;
        await loadMigrationStats();
        if (!data.processedCount || data.processedCount === 0) break;
      }

      toast.success(`Completed! ${totalEnhanced} photo(s) enhanced.`);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Migration failed');
    } finally {
      setMigrating(false);
    }
  }

  useEffect(() => {
    load();
    loadMigrationStats();
  }, []);

  function handleAddCategory() {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (!allCategories.includes(trimmed)) {
      setCustomCategories((prev) => [...prev, trimmed]);
    }
    setSelectedCategory(trimmed);
    setNewCategoryInput('');
    setShowAddCategory(false);
    toast.success(`Category "${trimmed}" selected`);
  }

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newStaged: StagedFile[] = files.map((file, idx) => ({
      id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
    }));

    setStagedFiles((prev) => [...prev, ...newStaged]);
    e.target.value = '';
  }

  function moveStaged(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= stagedFiles.length) return;
    setStagedFiles((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  }

  function removeStaged(id: string) {
    setStagedFiles((prev) => {
      const item = prev.find((p) => p.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function uploadAndSaveAll() {
    if (stagedFiles.length === 0) {
      toast.error('Please select at least one image');
      return;
    }

    setUploading(true);
    try {
      const maxOrder = items.reduce((max, i) => Math.max(max, i.order ?? 0), 0);
      let uploadedCount = 0;

      for (let i = 0; i < stagedFiles.length; i++) {
        const staged = stagedFiles[i];
        const fd = new FormData();
        fd.append('file', staged.file);

        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const rawText = await res.text();
        let data: any = {};
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(`Upload failed (${res.status}): ${rawText.slice(0, 120)}`);
        }
        if (!res.ok || !data.url) {
          throw new Error(data.error || `Failed to upload ${staged.file.name}`);
        }

        const saveRes = await fetch('/api/gallery', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: staged.title.trim() || `${selectedCategory} Photo`,
            category: selectedCategory,
            imageUrl: data.url,
            order: maxOrder + i + 1,
          }),
        });
        if (!saveRes.ok) {
          throw new Error(`Failed to save ${staged.file.name}`);
        }
        URL.revokeObjectURL(staged.previewUrl);
        uploadedCount++;
      }

      toast.success(`${uploadedCount} photo(s) uploaded to ${selectedCategory} gallery!`);
      setStagedFiles([]);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function moveSavedItem(index: number, direction: -1 | 1) {
    const filtered = filteredItems;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= filtered.length) return;

    const currentItem = filtered[index];
    const swapItem = filtered[targetIdx];

    try {
      const orderA = currentItem.order ?? index;
      const orderB = swapItem.order ?? targetIdx;
      const res = await fetch('/api/gallery', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updates: [
            { id: currentItem.id, order: orderB === orderA ? targetIdx : orderB },
            { id: swapItem.id, order: orderB === orderA ? index : orderA },
          ],
        }),
      });
      if (!res.ok) throw new Error('Failed to reorder');
      toast.success('Order updated');
      await load();
    } catch {
      toast.error('Failed to reorder');
    }
  }

  async function saveEdit() {
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const res = await fetch('/api/gallery', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          title: editingItem.title.trim() || 'Untitled',
          category: editingItem.category,
          order: Number(editingItem.order) || 0,
        }),
      });
      if (!res.ok) throw new Error('Failed to update');
      toast.success('Gallery item updated');
      setEditingItem(null);
      await load();
    } catch {
      toast.error('Failed to update item');
    } finally {
      setSavingEdit(false);
    }
  }

  async function replaceGalleryPhoto(id: string, file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const upRes = await fetch('/api/upload', { method: 'POST', body: fd });
      const upData = await upRes.json();
      if (!upRes.ok || !upData.url) {
        throw new Error(upData.error || 'Upload failed');
      }
      const patchRes = await fetch('/api/gallery', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, imageUrl: upData.url }),
      });
      if (!patchRes.ok) throw new Error('Failed to replace photo');
      toast.success('Photo exchanged! Old photo removed.');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Exchange failed');
    } finally {
      setUploading(false);
    }
  }

  async function deleteItem(id: string) {
    if (!confirm('Delete this photo from gallery?')) return;
    try {
      const res = await fetch(`/api/gallery?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete');
      toast.success('Photo deleted');
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch {
      toast.error('Failed to delete photo');
    }
  }

  const filteredItems =
    filterCategory === 'All'
      ? items
      : items.filter((i) => i.category === filterCategory);

  return (
    <div className="space-y-8">
      {/* AI Enhancement & Existing Photos Migration Status */}
      {migStats && (
        <div className="glass-card p-4 sm:p-5 rounded-2xl border border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-white">Photo Quality Status:</span>
            <span className="px-2.5 py-1 rounded-full bg-white/5 text-gray-300">
              Total: <strong>{migStats.total}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
              Enhanced: <strong>{migStats.enhanced}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400">
              Pending: <strong>{migStats.pending}</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-red-500/15 text-red-400">
              Failed: <strong>{migStats.failed}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {migStats.pending > 0 && (
              <button
                type="button"
                onClick={() => runMigrationBatch(false)}
                disabled={migrating}
                className="btn-primary py-1.5 px-3 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {migrating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Enhance Pending (Batch)
              </button>
            )}
            {migStats.failed > 0 && (
              <button
                type="button"
                onClick={() => runMigrationBatch(true, false)}
                disabled={migrating}
                className="py-1.5 px-3 rounded-lg bg-red-500/20 text-red-300 text-xs font-semibold cursor-pointer"
              >
                Retry Failed
              </button>
            )}
            <button
              type="button"
              onClick={() => runMigrationBatch(true, true)}
              disabled={migrating}
              className="py-1.5 px-3 rounded-lg bg-[#00f2fe]/15 text-[#00f2fe] border border-[#00f2fe]/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {migrating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Upgrade All Existing (4x/8K)
            </button>
          </div>
        </div>
      )}

      {/* Separate Landing Page Hero Slides Section (Laptop & Mobile) */}
      <AdminHeroSlides />

      {/* Upload Section */}
      <div className="glass-card p-6 rounded-2xl border border-white/10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#00f2fe]" />
              Upload Gallery Photos
            </h2>
            <p className="text-xs text-muted-custom mt-1">
              Select a category, choose multiple photos from your device, adjust their slide order, and upload.
            </p>
          </div>
        </div>

        {/* Category Selection + Add Custom Category */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-300 block">
            1. Select Category
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {allCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#00f2fe] text-black shadow-[0_0_15px_rgba(0,242,254,0.4)]'
                    : 'bg-white/5 text-gray-300 border border-white/10 hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}

            {!showAddCategory ? (
              <button
                type="button"
                onClick={() => setShowAddCategory(true)}
                className="px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 text-[#00f2fe] border border-[#00f2fe]/30 hover:bg-[#00f2fe]/10 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Category
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCategory())}
                  placeholder="New category..."
                  className="px-3 py-1.5 rounded-lg bg-black/50 border border-[#00f2fe]/50 text-white text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="p-1.5 rounded-lg bg-[#00f2fe] text-black cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCategory(false)}
                  className="p-1.5 rounded-lg bg-white/10 text-gray-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Multiple File Input */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-300 block">
            2. Choose Multiple Photos
          </label>
          <label className="flex flex-col items-center justify-center w-full p-6 border-2 border-dashed border-white/20 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] hover:border-[#00f2fe]/50 transition-all cursor-pointer">
            <Upload className="w-8 h-8 text-[#00f2fe] mb-2" />
            <span className="text-sm font-medium text-white">
              Click to select multiple photos from your device
            </span>
            <span className="text-xs text-muted-custom mt-1">
              Supports JPG, PNG, WebP • Uploading to: <strong className="text-[#00f2fe]">{selectedCategory}</strong>
            </span>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFilesSelected}
              className="hidden"
            />
          </label>
        </div>

        {/* Staged Previews with Slide/Reorder Controls */}
        {stagedFiles.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#00f2fe]">
                {stagedFiles.length} photo(s) ready — slide/adjust order before uploading:
              </span>
              <button
                type="button"
                onClick={uploadAndSaveAll}
                disabled={uploading}
                className="btn-primary py-2 px-5 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" /> Upload &amp; Save All ({stagedFiles.length})
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {stagedFiles.map((staged, idx) => (
                <div
                  key={staged.id}
                  className="bg-black/40 border border-white/15 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="relative h-32 w-full bg-black">
                    <img
                      src={staged.previewUrl}
                      alt={staged.title}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeStaged(staged.id)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      title="Remove"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/70 text-[10px] font-bold text-[#00f2fe]">
                      #{idx + 1}
                    </span>
                  </div>
                  <div className="p-2 space-y-2">
                    <input
                      type="text"
                      value={staged.title}
                      onChange={(e) =>
                        setStagedFiles((prev) =>
                          prev.map((p) => (p.id === staged.id ? { ...p, title: e.target.value } : p))
                        )
                      }
                      placeholder="Photo title..."
                      className="w-full px-2 py-1 rounded bg-white/5 border border-white/10 text-xs text-white focus:outline-none focus:border-[#00f2fe]"
                    />
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStaged(idx, -1)}
                        className="flex-1 py-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-xs flex items-center justify-center cursor-pointer"
                        title="Move Left"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === stagedFiles.length - 1}
                        onClick={() => moveStaged(idx, 1)}
                        className="flex-1 py-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-xs flex items-center justify-center cursor-pointer"
                        title="Move Right"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Saved Gallery Items Management */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-white">
            Manage Gallery ({filteredItems.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {['All', ...allCategories].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-[#00f2fe]/20 text-[#00f2fe] border border-[#00f2fe]/40'
                    : 'bg-white/5 text-gray-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 accent-text animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="glass-card p-10 text-center rounded-2xl text-muted-custom text-sm">
            No photos found in this category. Upload some above!
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {filteredItems.map((item, idx) => (
              <div
                key={item.id}
                className="glass-card rounded-xl overflow-hidden border border-white/10 flex flex-col justify-between"
              >
                <div className="relative h-36 w-full bg-black">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-bold text-[#00f2fe] border border-[#00f2fe]/30">
                    {item.category}
                  </span>
                </div>
                <div className="p-3 space-y-2">
                  <p className="text-xs font-semibold text-white truncate" title={item.title}>
                    {item.title}
                  </p>
                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                    <button
                      onClick={() => moveSavedItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-gray-300 cursor-pointer"
                      title="Slide Left"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveSavedItem(idx, 1)}
                      disabled={idx === filteredItems.length - 1}
                      className="p-1.5 rounded bg-white/5 hover:bg-white/15 disabled:opacity-30 text-gray-300 cursor-pointer"
                      title="Slide Right"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <label
                      className="p-1.5 rounded bg-white/5 hover:bg-emerald-500/20 text-emerald-400 cursor-pointer"
                      title="Exchange / Replace Photo"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploading}
                        onChange={(e) => e.target.files?.[0] && replaceGalleryPhoto(item.id, e.target.files[0])}
                        className="hidden"
                      />
                    </label>
                    <button
                      onClick={() => setEditingItem(item)}
                      className="p-1.5 rounded bg-white/5 hover:bg-[#00f2fe]/20 text-[#00f2fe] cursor-pointer"
                      title="Edit"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="p-1.5 rounded bg-white/5 hover:bg-red-500/20 text-red-400 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="glass-card max-w-md w-full p-6 rounded-2xl border border-white/15 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Edit Gallery Photo</h3>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={editingItem.imageUrl}
              alt={editingItem.title}
              className="w-full h-40 object-cover rounded-xl border border-white/10"
            />
            <div>
              <label className="text-xs text-gray-400 block mb-1">Title</label>
              <input
                type="text"
                value={editingItem.title}
                onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 block mb-1">Category</label>
              <select
                value={editingItem.category}
                onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#0b0f19] border border-white/10 text-white text-sm focus:outline-none focus:border-[#00f2fe]"
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-lg bg-white/5 text-gray-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={saveEdit}
                disabled={savingEdit}
                className="btn-primary px-5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
