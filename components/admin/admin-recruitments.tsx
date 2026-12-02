'use client';

import { useEffect, useState } from 'react';
import { auth } from '@/lib/firebase';
import {
  Loader2,
  Mail,
  Phone,
  ExternalLink,
  Trash2,
  CheckCircle,
  Clock,
  Search,
  Download,
  Settings,
  Save,
  PlusCircle,
  XCircle,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';

interface RecruitmentApplication {
  id: string;
  year?: string;
  name: string;
  rollNo: string;
  department: string;
  kiitEmail: string;
  phone: string;
  whatsapp: string;
  personalEmail?: string;
  portfolio?: string;
  linkedin: string;
  github?: string;
  resume?: string;
  position: string;
  whyJoin: string;
  status: 'pending' | 'shortlisted' | 'selected' | 'rejected';
  createdAt: string;
}

export function AdminRecruitments() {
  const [applications, setApplications] = useState<RecruitmentApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPosition, setFilterPosition] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Track expanded applicant ID (click opens details; scrolling closes dropdown)
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Close dropdown on page scroll
  useEffect(() => {
    function handleScroll() {
      if (expandedId) {
        setExpandedId(null);
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [expandedId]);

  // Cohort & Form Editor State
  const [showSettings, setShowSettings] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settings, setSettings] = useState({
    activeYear: '2027',
    title: 'KIIT Coding Club Recruitment 2027',
    deadline: '2026-12-04T23:59',
    isOpen: true,
    closedNotice: '',
    recruitmentSubtitle: 'Decode Your Potential! Apply for: President, VP, Coordinator, Secretary, Social Media & Web Developer.',
    whatsappGroupUrl: 'https://chat.whatsapp.com/Bnvd4ifr75eBoK4mDyGL4O?mode=gi_t',
    meetLink: 'https://meet.google.com/pwq-tnnk-hjc',
    meetTime: '2026-12-05T10:00',
    showMeetButton: false,
    positions: [
      'President',
      'Vice President',
      'Coordinator',
      'Secretary',
      'Social Media Handler',
      'Web Developer',
    ],
    departments: ['MCA', 'BCA', 'M.Sc', 'B.sc'],
  });

  // State for new cohort / year creation
  const [showNewCohortModal, setShowNewCohortModal] = useState(false);
  const [newYearInput, setNewYearInput] = useState('2028');

  async function getAdminToken() {
    const user = auth.currentUser;
    if (!user) throw new Error('Not authenticated');
    return await user.getIdToken();
  }

  async function loadData() {
    setLoading(true);
    try {
      const token = await getAdminToken();
      const res = await fetch('/api/admin/recruitments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch recruitment data');

      setApplications(data.applications || []);
      if (data.settings) {
        const d = new Date(data.settings.deadline || '2026-12-04T23:59:59+05:30');
        const pad = (n: number) => String(n).padStart(2, '0');
        const formattedDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

        const mD = new Date(data.settings.meetTime || '2026-12-05T10:00:00+05:30');
        const formattedMeetTime = `${mD.getFullYear()}-${pad(mD.getMonth() + 1)}-${pad(mD.getDate())}T${pad(mD.getHours())}:${pad(mD.getMinutes())}`;

        setSettings({
          activeYear: data.settings.activeYear || '2027',
          title: data.settings.title || 'KIIT Coding Club Recruitment 2027',
          deadline: formattedDate,
          isOpen: data.settings.isOpen ?? true,
          closedNotice: data.settings.closedNotice || '',
          recruitmentSubtitle:
            data.settings.recruitmentSubtitle ||
            'Decode Your Potential! Apply for: President, VP, Coordinator, Secretary, Social Media & Web Developer.',
          whatsappGroupUrl: data.settings.whatsappGroupUrl || '',
          meetLink: data.settings.meetLink || 'https://meet.google.com/pwq-tnnk-hjc',
          meetTime: formattedMeetTime,
          showMeetButton: data.settings.showMeetButton ?? false,
          positions: data.settings.positions || [],
          departments: data.settings.departments || [],
        });
      }
    } catch (e: any) {
      console.error('Error in AdminRecruitments:', e);
      toast.error(e.message || 'Error loading recruitment data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Wait for auth to be ready
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        loadData();
      }
    });
    return () => unsubscribe();
  }, []);

  async function saveCohortSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsSaving(true);
    try {
      const token = await getAdminToken();
      const res = await fetch('/api/admin/recruitments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'save_settings',
          activeYear: settings.activeYear,
          title: settings.title,
          deadline: new Date(settings.deadline).toISOString(),
          isOpen: settings.isOpen,
          closedNotice: settings.closedNotice,
          recruitmentSubtitle: settings.recruitmentSubtitle,
          whatsappGroupUrl: settings.whatsappGroupUrl,
          meetLink: settings.meetLink,
          meetTime: new Date(settings.meetTime).toISOString(),
          showMeetButton: settings.showMeetButton,
          positions: settings.positions,
          departments: settings.departments,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      toast.success('Form settings and schedule saved successfully!');
      setShowSettings(false);
    } catch (e: any) {
      toast.error(e.message || 'Failed to save settings');
    } finally {
      setSettingsSaving(false);
    }
  }

  async function createNextCohort() {
    if (!newYearInput.trim()) {
      toast.error('Please enter a target year (e.g. 2028)');
      return;
    }

    try {
      setSettingsSaving(true);
      const token = await getAdminToken();
      const nextTitle = `KIIT Coding Club Recruitment ${newYearInput.trim()}`;
      const res = await fetch('/api/admin/recruitments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'create_cohort',
          activeYear: newYearInput.trim(),
          title: nextTitle,
          deadline: new Date(new Date().getFullYear(), 11, 4, 23, 59, 59).toISOString(),
          isOpen: true,
          closedNotice: '',
    recruitmentSubtitle: 'Decode Your Potential! Apply for: President, VP, Coordinator, Secretary, Social Media & Web Developer.',
          whatsappGroupUrl: settings.whatsappGroupUrl,
          positions: settings.positions,
          departments: settings.departments,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create new cohort');

      toast.success(`Active cohort switched to Recruitment ${newYearInput.trim()}!`);
      setShowNewCohortModal(false);
      loadData();
    } catch (e: any) {
      toast.error(e.message || 'Creation failed');
    } finally {
      setSettingsSaving(false);
    }
  }

  async function updateStatus(id: string, status: 'pending' | 'shortlisted' | 'selected' | 'rejected') {
    try {
      const token = await getAdminToken();
      const res = await fetch('/api/admin/recruitments', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status update failed');
      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, status } : app))
      );
      if (status === 'shortlisted' || status === 'selected') {
        if (data.emailSent) {
          toast.success(`Marked as ${status}! Confirmation email delivered to candidate.`);
        } else {
          toast.warning(`Marked as ${status}, but email could not be delivered: ${data.emailError || 'Google SMTP Bad Credentials'}`);
        }
      } else {
        toast.success(`Application marked as ${status}`);
      }
    } catch (e: any) {
      toast.error(e.message || 'Failed to update status');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this application?')) return;
    try {
      const token = await getAdminToken();
      const res = await fetch(`/api/admin/recruitments?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      setApplications((prev) => prev.filter((a) => a.id !== id));
      toast.success('Application deleted');
    } catch (e: any) {
      toast.error(e.message || 'Delete failed');
    }
  }

  function exportCSV() {
    if (applications.length === 0) {
      toast.error('No applications to export');
      return;
    }

    const headers = [
      'Cohort/Year',
      'Name',
      'Roll No',
      'Department',
      'Position',
      'KIIT Email',
      'Personal Email',
      'Phone',
      'WhatsApp',
      'LinkedIn',
      'GitHub',
      'Portfolio',
      'Resume',
      'Status',
      'Applied At',
      'Why Join',
    ];

    const rows = filtered.map((a) => [
      `"${a.year || '2026/2027'}"`,
      `"${a.name}"`,
      `"${a.rollNo}"`,
      `"${a.department}"`,
      `"${a.position}"`,
      `"${a.kiitEmail}"`,
      `"${a.personalEmail || ''}"`,
      `"${a.phone}"`,
      `"${a.whatsapp}"`,
      `"${a.linkedin}"`,
      `"${a.github || ''}"`,
      `"${a.portfolio || ''}"`,
      `"${a.resume || ''}"`,
      `"${a.status}"`,
      `"${a.createdAt}"`,
      `"${(a.whyJoin || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `kdevs_recruitment_${filterYear !== 'all' ? filterYear : 'all_years'}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Spreadsheet exported to CSV');
  }

  // Available Years
  const distinctYears = Array.from(
    new Set([settings.activeYear, ...applications.map((a) => a.year || '2026').filter(Boolean)])
  );

  const filtered = applications.filter((app) => {
    const matchesSearch =
      app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.rollNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.kiitEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.department.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPosition = filterPosition === 'all' || app.position === filterPosition;
    const matchesYear = filterYear === 'all' || (app.year || '2026') === filterYear;
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;

    return matchesSearch && matchesPosition && matchesYear && matchesStatus;
  });

  return (
    <div>
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white">Recruitment Portal &amp; Results</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#00f2fe]/20 text-[#00f2fe] border border-[#00f2fe]/40">
              Active Cohort: {settings.activeYear}
            </span>
          </div>
          <p className="text-xs text-muted-custom mt-1">
            Total Applicants across all cohorts: <strong className="text-white font-bold">{applications.length}</strong> • Filtered: <span className="text-[#00f2fe] font-bold">{filtered.length}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Create next year cohort */}
          <button
            onClick={() => setShowNewCohortModal(true)}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5 rounded-lg border border-[#00f2fe]/40 text-[#00f2fe]"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Start New Year Cohort
          </button>

          {/* Edit Form & Schedule */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="btn-primary py-2 px-3 text-xs flex items-center gap-1.5 rounded-lg font-bold"
          >
            <Settings className="w-3.5 h-3.5" /> Edit Form &amp; Schedule
          </button>

          {/* Export */}
          <button
            onClick={exportCSV}
            className="btn-secondary py-2 px-3 text-xs flex items-center gap-1.5 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel/CSV
          </button>

          <button onClick={loadData} className="btn-secondary py-2 px-3 text-xs rounded-lg">
            Refresh
          </button>
        </div>
      </div>

      {/* Settings / Form Editor Panel */}
      {showSettings && (
        <div className="glass-card p-6 mb-8 border border-[#00f2fe]/40 rounded-2xl bg-[#00f2fe]/5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#00f2fe]" /> Edit Recruitment Form &amp; Timers
              </h3>
              <p className="text-xs text-muted-custom">
                Customize titles, deadlines, WhatsApp link, and open/closed state.
              </p>
            </div>
            <button onClick={() => setShowSettings(false)} className="text-muted-custom hover:text-white">
              <XCircle className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={saveCohortSettings} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Active Cohort Year</label>
                <input
                  type="text"
                  required
                  value={settings.activeYear}
                  onChange={(e) => setSettings({ ...settings, activeYear: e.target.value })}
                  placeholder="e.g. 2027"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Form Heading Title</label>
                <input
                  type="text"
                  required
                  value={settings.title}
                  onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Registration Deadline (Timer Date)</label>
                <input
                  type="datetime-local"
                  required
                  value={settings.deadline}
                  onChange={(e) => setSettings({ ...settings, deadline: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">WhatsApp Group URL</label>
                <input
                  type="url"
                  value={settings.whatsappGroupUrl}
                  onChange={(e) => setSettings({ ...settings, whatsappGroupUrl: e.target.value })}
                  placeholder="https://chat.whatsapp.com/..."
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Registration Status</label>
                <div className="flex items-center gap-4 mt-2">
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="radio"
                      name="isOpen"
                      checked={settings.isOpen}
                      onChange={() => setSettings({ ...settings, isOpen: true })}
                      className="accent-[#00f2fe]"
                    />
                    Open (Active with timer)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="radio"
                      name="isOpen"
                      checked={!settings.isOpen}
                      onChange={() => setSettings({ ...settings, isOpen: false })}
                      className="accent-[#00f2fe]"
                    />
                    Force Closed (Show notice)
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/10 pt-3">
              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Google Meet Link</label>
                <input
                  type="url"
                  value={settings.meetLink}
                  onChange={(e) => setSettings({ ...settings, meetLink: e.target.value })}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Meet Schedule Time (Saturday Dec 5)</label>
                <input
                  type="datetime-local"
                  value={settings.meetTime}
                  onChange={(e) => setSettings({ ...settings, meetTime: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-300 block mb-1">Show Join Meet Button</label>
                <div className="flex items-center gap-4 mt-2">
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="radio"
                      name="showMeetButton"
                      checked={settings.showMeetButton}
                      onChange={() => setSettings({ ...settings, showMeetButton: true })}
                      className="accent-[#00f2fe]"
                    />
                    Live (Show Join Button)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
                    <input
                      type="radio"
                      name="showMeetButton"
                      checked={!settings.showMeetButton}
                      onChange={() => setSettings({ ...settings, showMeetButton: false })}
                      className="accent-[#00f2fe]"
                    />
                    Auto (Show Countdown)
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">
                Recruitment Description / Positions Text (Supports line breaks &amp; bullet points)
              </label>
              <textarea
                rows={3}
                value={settings.recruitmentSubtitle}
                onChange={(e) => setSettings({ ...settings, recruitmentSubtitle: e.target.value })}
                placeholder="Decode Your Potential! Apply for: ..."
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe] resize-y"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-300 block mb-1">Notice Displayed When Closed</label>
              <textarea
                rows={2}
                value={settings.closedNotice}
                onChange={(e) => setSettings({ ...settings, closedNotice: e.target.value })}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe] resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="btn-secondary py-2 px-4 text-xs rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={settingsSaving}
                className="btn-primary py-2 px-5 text-xs rounded-lg font-bold flex items-center gap-1.5"
              >
                {settingsSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Start Next Cohort Modal */}
      {showNewCohortModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowNewCohortModal(false)}>
          <div className="glass-card max-w-md w-full p-6 rounded-2xl border border-[#00f2fe]/40" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#00f2fe]" /> Create Next Year Recruitment Cohort
              </h3>
              <button onClick={() => setShowNewCohortModal(false)}>
                <XCircle className="w-5 h-5 text-muted-custom" />
              </button>
            </div>

            <p className="text-xs text-muted-custom mb-4 leading-relaxed">
              This switches the active recruitment form on the website to the new cohort year (e.g. 2028). Previous year applications remain safely archived and viewable in the Year filter.
            </p>

            <div className="mb-4">
              <label className="text-xs font-semibold text-gray-300 block mb-1">New Target Year</label>
              <input
                type="text"
                value={newYearInput}
                onChange={(e) => setNewYearInput(e.target.value)}
                placeholder="e.g. 2028"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button onClick={() => setShowNewCohortModal(false)} className="btn-secondary py-2 px-3 text-xs rounded-lg">
                Cancel
              </button>
              <button onClick={createNextCohort} className="btn-primary py-2 px-4 text-xs font-bold rounded-lg">
                Activate {newYearInput} Cohort
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-6">
        <div className="relative sm:col-span-1">
          <Search className="w-4 h-4 text-muted-custom absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search candidate..."
            className="w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-[#00f2fe]"
          />
        </div>

        {/* Year Filter */}
        <div>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="w-full bg-[#0b0f19] border border-white/10 rounded-lg text-xs text-white px-3 py-2.5 focus:outline-none focus:border-[#00f2fe]"
          >
            <option value="all">All Cohort Years</option>
            {distinctYears.map((yr) => (
              <option key={yr} value={yr}>
                Recruitment Cohort {yr}
              </option>
            ))}
          </select>
        </div>

        {/* Position Filter */}
        <div>
          <select
            value={filterPosition}
            onChange={(e) => setFilterPosition(e.target.value)}
            className="w-full bg-[#0b0f19] border border-white/10 rounded-lg text-xs text-white px-3 py-2.5 focus:outline-none focus:border-[#00f2fe]"
          >
            <option value="all">All Applied Positions</option>
            <option value="President">President</option>
            <option value="Vice President">Vice President</option>
            <option value="Coordinator">Coordinator</option>
            <option value="Secretary">Secretary</option>
            <option value="Social Media Handler">Social Media Handler</option>
            <option value="Web Developer">Web Developer</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-[#0b0f19] border border-white/10 rounded-lg text-xs text-white px-3 py-2.5 focus:outline-none focus:border-[#00f2fe]"
          >
            <option value="all">All Results / Status</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="selected">Selected 🎉</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* List of Applications */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 text-[#00f2fe] animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-12 text-center text-muted-custom">
          No candidates found matching the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const isExpanded = expandedId === app.id;
            return (
              <div
                key={app.id}
                className={`glass-card border rounded-xl transition-all duration-200 overflow-hidden ${
                  isExpanded
                    ? 'border-[#00f2fe]/60 bg-[#0d1424] shadow-[0_4px_25px_rgba(0,242,254,0.15)]'
                    : 'border-white/10 hover:border-white/20 bg-[#0b0f19]'
                }`}
              >
                {/* COMPACT SUMMARY HEADER (Matches user screenshot: Name, Position, Cohort, Status, Action buttons) */}
                <div
                  onClick={() => setExpandedId(isExpanded ? null : app.id)}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer select-none"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-white uppercase tracking-wide truncate">
                        {app.name}
                      </h3>
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#00f2fe]/15 text-[#00f2fe] border border-[#00f2fe]/40 font-bold">
                        {app.position}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-white/5 text-gray-300 border border-white/10">
                        Cohort {app.year || '2027'}
                      </span>
                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          app.status === 'selected'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                            : app.status === 'shortlisted'
                            ? 'bg-green-500/20 text-green-400 border border-green-500/40'
                            : app.status === 'rejected'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                            : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-custom mt-1 truncate">
                      Roll No: <span className="text-gray-300 font-medium">{app.rollNo}</span> • Dept:{' '}
                      <span className="text-gray-300 font-medium">{app.department}</span> • Applied:{' '}
                      {new Date(app.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {/* Right side Action buttons (stopPropagation to avoid toggling dropdown) */}
                  <div
                    className="flex items-center gap-1.5 shrink-0 flex-wrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => updateStatus(app.id, 'shortlisted')}
                      className={`px-3 py-1 text-xs rounded-lg flex items-center gap-1 transition-all ${
                        app.status === 'shortlisted'
                          ? 'bg-green-500 text-black font-bold shadow-md'
                          : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                      }`}
                      title="Shortlist & Send Email"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Shortlist
                    </button>
                    <button
                      onClick={() => updateStatus(app.id, 'selected')}
                      className={`px-3 py-1 text-xs rounded-lg flex items-center gap-1 transition-all font-bold ${
                        app.status === 'selected'
                          ? 'bg-purple-500 text-white shadow-md'
                          : 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30'
                      }`}
                      title="Select & Send Position Confirmation Email"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Select
                    </button>
                    <button
                      onClick={() => updateStatus(app.id, 'pending')}
                      className={`px-2.5 py-1 text-xs rounded-lg flex items-center gap-1 transition-all ${
                        app.status === 'pending'
                          ? 'bg-yellow-500 text-black font-bold'
                          : 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" /> Pending
                    </button>
                    <button
                      onClick={() => handleDelete(app.id)}
                      className="p-1.5 text-xs rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 ml-1"
                      title="Delete Application"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* EXPANDED DETAILS DROPDOWN (Shown ONLY when candidate row is clicked; closes on page scroll) */}
                {isExpanded && (
                  <div className="p-5 border-t border-white/10 bg-[#070b13]/80 space-y-4 animate-in fade-in slide-in-from-top-1 duration-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-gray-400 block mb-0.5">Official KIIT Email:</span>
                        <a
                          href={`mailto:${app.kiitEmail}`}
                          className="text-[#00f2fe] font-medium hover:underline flex items-center gap-1"
                        >
                          <Mail className="w-3.5 h-3.5" /> {app.kiitEmail}
                        </a>
                      </div>

                      <div>
                        <span className="text-gray-400 block mb-0.5">WhatsApp Number:</span>
                        <a
                          href={`https://wa.me/${app.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-green-400 font-medium hover:underline flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5" /> {app.whatsapp}
                        </a>
                      </div>

                      <div>
                        <span className="text-gray-400 block mb-0.5">Phone Number:</span>
                        <span className="text-gray-200 font-medium">{app.phone}</span>
                      </div>

                      <div>
                        <span className="text-gray-400 block mb-0.5">Personal Email:</span>
                        <span className="text-gray-200 font-medium">{app.personalEmail || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Social & Portfolio Links */}
                    <div className="flex flex-wrap gap-2.5 pt-1 text-xs">
                      {app.linkedin && (
                        <a
                          href={app.linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 border border-blue-500/30 flex items-center gap-1.5 font-medium transition-all"
                        >
                          LinkedIn Profile <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {app.github && (
                        <a
                          href={app.github}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20 border border-white/20 flex items-center gap-1.5 font-medium transition-all"
                        >
                          GitHub Profile <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {app.portfolio && (
                        <a
                          href={app.portfolio}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 rounded-lg bg-purple-500/15 text-purple-400 hover:bg-purple-500/25 border border-purple-500/30 flex items-center gap-1.5 font-medium transition-all"
                        >
                          Portfolio Website <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {app.resume && (
                        <a
                          href={app.resume}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3.5 py-1.5 rounded-lg bg-[#00f2fe]/15 text-[#00f2fe] hover:bg-[#00f2fe]/25 border border-[#00f2fe]/40 flex items-center gap-1.5 font-bold transition-all"
                        >
                          View Resume Drive Link <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    {/* Motivation / Why join essay */}
                    <div className="bg-[#0b0f19] border border-white/10 rounded-xl p-4 text-xs text-gray-300">
                      <span className="font-bold text-white block mb-1 text-sm">
                        Why candidate wants to join KIIT Coding Club:
                      </span>
                      <p className="whitespace-pre-wrap leading-relaxed">{app.whyJoin}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
