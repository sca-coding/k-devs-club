'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import type { Workshop } from '@/lib/types';
import { Plus, Pencil, Trash2, X, Loader2, CheckCircle2, Clock, Calendar, HelpCircle, ArrowUp, ArrowDown, Award, BarChart3, Settings, Play, Users } from 'lucide-react';
import { toast } from 'sonner';

interface Quiz {
  id: string;
  workshopId: string;
  title: string;
  description: string;
  instructions: string;
  status: 'draft' | 'published';
  startDate: string;
  endDate: string;
  duration: number;
  passPercentage: number;
  enableCertificate: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Question {
  id?: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: 'A' | 'B' | 'C' | 'D';
  orderNo: number;
}

interface Stats {
  totalQuizzes: number;
  publishedQuizzes: number;
  activeQuizzes: number;
  expiredQuizzes: number;
  totalParticipants: number;
  completedAttempts: number;
  averageScore: number;
  highestScore: number;
}

interface UserAttempt {
  id: string;
  quizId: string;
  qrCode: string;
  userName: string;
  startedAt: string;
  submittedAt?: string;
  completed: boolean;
  score: number;
  totalQuestions: number;
  percentage: number;
}

export function AdminQuizzes() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Quiz | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showQuestions, setShowQuestions] = useState<Quiz | null>(null);
  const [showParticipants, setShowParticipants] = useState<Quiz | null>(null);

  async function load() {
    setLoading(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      // Fetch Quizzes
      const quizRes = await fetch('/api/admin/quizzes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!quizRes.ok) throw new Error('Failed to load quizzes');
      const quizList = await quizRes.json();
      setQuizzes(quizList);

      // Fetch Workshops
      const q = query(collection(db, 'workshops'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const wsList: Workshop[] = [];
      querySnapshot.forEach((doc) => {
        wsList.push({ id: doc.id, ...doc.data() } as Workshop);
      });
      setWorkshops(wsList);

      // Fetch Stats
      const statsRes = await fetch('/api/admin/quizzes/stats', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || 'Failed to load quiz dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function del(q: Quiz) {
    if (!confirm(`Delete "${q.title}"? This will delete all its questions.`)) return;
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(`/api/admin/quizzes?id=${q.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Quiz deleted');
      load();
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete');
    }
  }

  async function togglePublish(q: Quiz) {
    const newStatus = q.status === 'published' ? 'draft' : 'published';
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(`/api/admin/quizzes?id=${q.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Publish update failed');
      toast.success(newStatus === 'published' ? 'Quiz Published' : 'Quiz set to Draft');
      load();
    } catch (e: any) {
      toast.error(e.message || 'Operation failed');
    }
  }

  function getWorkshopTitle(wsId: string) {
    return workshops.find((w) => w.id === wsId)?.title || 'Unknown Event';
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 accent-text animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Stats Widgets */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass-card p-5">
            <p className="text-xs text-muted-custom font-medium uppercase tracking-wider mb-1">Total Quizzes</p>
            <p className="text-3xl font-bold">{stats.totalQuizzes}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-muted-custom font-medium uppercase tracking-wider mb-1">Active Quizzes</p>
            <p className="text-3xl font-bold text-[#00f2fe]">{stats.activeQuizzes}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-muted-custom font-medium uppercase tracking-wider mb-1">Participants</p>
            <p className="text-3xl font-bold text-green-400">{stats.totalParticipants}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-muted-custom font-medium uppercase tracking-wider mb-1">Avg Score / Highest</p>
            <p className="text-xl font-bold text-yellow-400">{stats.averageScore}% / {stats.highestScore}%</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold">Quiz Management</h2>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus className="w-4 h-4" /> New Quiz
        </button>
      </div>

      {/* Quizzes List */}
      {quizzes.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-muted-custom">No quizzes created yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {quizzes.map((q) => (
            <div key={q.id} className="glass-card p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-lg truncate">{q.title}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      q.status === 'published' ? 'bg-green-500/15 text-green-400' : 'bg-gray-500/15 text-gray-400'
                    }`}
                  >
                    {q.status}
                  </span>
                </div>
                <p className="text-muted-custom text-xs truncate mt-1">Linked Event: {getWorkshopTitle(q.workshopId)}</p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-custom mt-2">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Start: {new Date(q.startDate).toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> End: {new Date(q.endDate).toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Settings className="w-3.5 h-3.5" /> Duration: {q.duration} min | Pass: {q.passPercentage}%
                  </span>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0 w-full sm:w-auto justify-end mt-4 sm:mt-0">
                <button
                  onClick={() => togglePublish(q)}
                  className={`p-2 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-semibold ${
                    q.status === 'published'
                      ? 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
                      : 'bg-[#00f2fe]/10 text-[#00f2fe] hover:bg-[#00f2fe]/20'
                  }`}
                  title={q.status === 'published' ? 'Set to Draft' : 'Publish Quiz'}
                >
                  <Play className="w-3.5 h-3.5" /> {q.status === 'published' ? 'Draft' : 'Publish'}
                </button>
                <button
                  onClick={() => setShowQuestions(q)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors flex items-center gap-1.5 text-xs text-green-400 font-semibold"
                  title="Manage Questions"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Questions
                </button>
                <button
                  onClick={() => setShowParticipants(q)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors flex items-center gap-1.5 text-xs text-yellow-400 font-semibold"
                  title="View Participants"
                >
                  <Users className="w-3.5 h-3.5" /> Participants
                </button>
                <button
                  onClick={() => {
                    setEditing(q);
                    setShowForm(true);
                  }}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  title="Edit Settings"
                >
                  <Pencil className="w-3.5 h-3.5 text-muted-custom" />
                </button>
                <button
                  onClick={() => del(q)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 transition-colors"
                  title="Delete Quiz"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quiz Form Modal */}
      {showForm && (
        <QuizForm
          quiz={editing}
          workshops={workshops}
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

      {/* Questions Modal */}
      {showQuestions && (
        <QuestionsModal
          quiz={showQuestions}
          onClose={() => setShowQuestions(null)}
        />
      )}

      {/* Participants Modal */}
      {showParticipants && (
        <ParticipantsModal
          quiz={showParticipants}
          onClose={() => setShowParticipants(null)}
        />
      )}
    </div>
  );
}

// ===== Quiz Form Modal =====
import { toLocalISOString } from '@/lib/utils';

function QuizForm({ quiz, workshops, onClose, onSaved }: { quiz: Quiz | null; workshops: Workshop[]; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    workshopId: quiz?.workshopId ?? '',
    title: quiz?.title ?? '',
    description: quiz?.description ?? '',
    instructions: quiz?.instructions ?? '',
    startDate: quiz ? toLocalISOString(quiz.startDate) : '',
    endDate: quiz ? toLocalISOString(quiz.endDate) : '',
    duration: quiz?.duration ?? 20,
    passPercentage: quiz?.passPercentage ?? 40,
    enableCertificate: quiz?.enableCertificate ?? true,
    status: quiz?.status ?? 'draft',
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.workshopId || !form.title || !form.startDate || !form.endDate || !form.duration) {
      toast.error('Please fill all required fields');
      return;
    }
    setSaving(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const method = quiz ? 'PUT' : 'POST';
      const url = quiz ? `/api/admin/quizzes?id=${quiz.id}` : '/api/admin/quizzes';

      const payload = {
        ...form,
        startDate: new Date(form.startDate).toISOString(),
        endDate: new Date(form.endDate).toISOString(),
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Save failed');
      toast.success(quiz ? 'Quiz updated' : 'Quiz created');
      onSaved();
    } catch (e: any) {
      toast.error(e.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-lg w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold">{quiz ? 'Edit Quiz Settings' : 'New Quiz'}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Linked Event/Workshop *</label>
            <select
              required
              value={form.workshopId}
              onChange={(e) => setForm({ ...form, workshopId: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
            >
              <option value="" className="bg-[#0b0f19]">Select event</option>
              {workshops.map((w) => (
                <option key={w.id} value={w.id} className="bg-[#0b0f19]">{w.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Quiz Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
            />
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
            />
          </div>
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Instructions</label>
            <textarea
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              rows={2}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Start Date/Time *</label>
              <input
                required
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">End Date/Time *</label>
              <input
                required
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Duration (Min) *</label>
              <input
                required
                type="number"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Pass %</label>
              <input
                type="number"
                value={form.passPercentage}
                onChange={(e) => setForm({ ...form, passPercentage: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Certificates</label>
              <select
                value={form.enableCertificate ? 'yes' : 'no'}
                onChange={(e) => setForm({ ...form, enableCertificate: e.target.value === 'yes' })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              >
                <option value="yes" className="bg-[#0b0f19]">Enabled</option>
                <option value="no" className="bg-[#0b0f19]">Disabled</option>
              </select>
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save Quiz'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ===== Questions Modal =====
function QuestionsModal({ quiz, onClose }: { quiz: Quiz; onClose: () => void }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQForm, setShowQForm] = useState(false);
  const [editingQ, setEditingQ] = useState<Question | null>(null);

  async function loadQuestions() {
    setLoading(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(`/api/admin/quizzes/questions?quizId=${quiz.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load questions');
      const list = await res.json();
      setQuestions(list);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, [quiz.id]);

  async function deleteQ(id: string) {
    if (!confirm('Delete this question?')) return;
    try {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch(`/api/admin/quizzes/questions?quizId=${quiz.id}&id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Question deleted');
      loadQuestions();
    } catch (e: any) {
      toast.error(e.message || 'Operation failed');
    }
  }

  async function reorder(index: number, direction: 'up' | 'down') {
    const list = [...questions];
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === list.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = list[index];
    list[index] = list[targetIndex];
    list[targetIndex] = temp;

    // Save orderNo update
    try {
      const token = await auth.currentUser?.getIdToken();
      setLoading(true);

      await Promise.all(
        list.map((item, idx) =>
          fetch(`/api/admin/quizzes/questions?quizId=${quiz.id}&id=${item.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ orderNo: idx + 1 }),
          })
        )
      );
      toast.success('Reordered successfully');
      loadQuestions();
    } catch (e: any) {
      toast.error(e.message || 'Failed to reorder');
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-3xl w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold">Questions: {quiz.title}</h3>
            <p className="text-xs text-muted-custom">{questions.length} questions added</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setEditingQ(null);
                setShowQForm(true);
              }}
              className="btn-primary py-1.5 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Question
            </button>
            <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 accent-text animate-spin" /></div>
        ) : questions.length === 0 ? (
          <p className="text-muted-custom text-center py-12">No questions yet. Add some to make the quiz live.</p>
        ) : (
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-lg bg-white/5 border border-white/5 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <h4 className="font-semibold text-sm">
                    {idx + 1}. {q.question}
                  </h4>
                  <div className="flex items-center gap-1">
                    <button onClick={() => reorder(idx, 'up')} className="p-1 hover:bg-white/5 rounded text-muted-custom" disabled={idx === 0}>
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => reorder(idx, 'down')} className="p-1 hover:bg-white/5 rounded text-muted-custom" disabled={idx === questions.length - 1}>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingQ(q);
                        setShowQForm(true);
                      }}
                      className="p-1 hover:bg-white/5 rounded text-muted-custom"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => q.id && deleteQ(q.id)} className="p-1 hover:bg-red-500/10 rounded text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-custom pt-1">
                  <span className={q.correctOption === 'A' ? 'text-green-400 font-semibold' : ''}>A: {q.optionA}</span>
                  <span className={q.correctOption === 'B' ? 'text-green-400 font-semibold' : ''}>B: {q.optionB}</span>
                  <span className={q.correctOption === 'C' ? 'text-green-400 font-semibold' : ''}>C: {q.optionC}</span>
                  <span className={q.correctOption === 'D' ? 'text-green-400 font-semibold' : ''}>D: {q.optionD}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showQForm && (
        <QuestionForm
          quizId={quiz.id}
          question={editingQ}
          nextOrderNo={questions.length + 1}
          onClose={() => {
            setShowQForm(false);
            setEditingQ(null);
          }}
          onSaved={() => {
            setShowQForm(false);
            setEditingQ(null);
            loadQuestions();
          }}
        />
      )}
    </div>
  );
}

// ===== Question Form Modal =====
function QuestionForm({ quizId, question, nextOrderNo, onClose, onSaved }: { quizId: string; question: Question | null; nextOrderNo: number; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    question: question?.question ?? '',
    optionA: question?.optionA ?? '',
    optionB: question?.optionB ?? '',
    optionC: question?.optionC ?? '',
    optionD: question?.optionD ?? '',
    correctOption: question?.correctOption ?? 'A',
    orderNo: question?.orderNo ?? nextOrderNo,
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.question || !form.optionA || !form.optionB || !form.optionC || !form.optionD) {
      toast.error('All fields are required');
      return;
    }
    setSaving(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      const method = question ? 'PUT' : 'POST';
      const url = question
        ? `/api/admin/quizzes/questions?quizId=${quizId}&id=${question.id}`
        : `/api/admin/quizzes/questions?quizId=${quizId}`;

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      if (!res.ok) throw new Error('Save failed');
      toast.success(question ? 'Question updated' : 'Question added');
      onSaved();
    } catch (e: any) {
      toast.error(e.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={(e) => e.stopPropagation()}>
      <div className="glass-card max-w-3xl w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">{question ? 'Edit Question' : 'Add New Question'}</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="text-sm text-muted-custom mb-1 block">Question Statement *</label>
            <textarea
              required
              rows={2}
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Option A *</label>
              <input
                required
                value={form.optionA}
                onChange={(e) => setForm({ ...form, optionA: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Option B *</label>
              <input
                required
                value={form.optionB}
                onChange={(e) => setForm({ ...form, optionB: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Option C *</label>
              <input
                required
                value={form.optionC}
                onChange={(e) => setForm({ ...form, optionC: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Option D *</label>
              <input
                required
                value={form.optionD}
                onChange={(e) => setForm({ ...form, optionD: e.target.value })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Correct Option</label>
              <select
                value={form.correctOption}
                onChange={(e) => setForm({ ...form, correctOption: e.target.value as any })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              >
                <option value="A" className="bg-[#0b0f19]">Option A</option>
                <option value="B" className="bg-[#0b0f19]">Option B</option>
                <option value="C" className="bg-[#0b0f19]">Option C</option>
                <option value="D" className="bg-[#0b0f19]">Option D</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-muted-custom mb-1 block">Order No</label>
              <input
                type="number"
                value={form.orderNo}
                onChange={(e) => setForm({ ...form, orderNo: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white focus:outline-none focus:border-[#00f2fe]"
              />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save Question'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ===== Participants Modal =====
import { Trophy } from 'lucide-react';

function ParticipantsModal({ quiz, onClose }: { quiz: Quiz; onClose: () => void }) {
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [top3, setTop3] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/quiz/leaderboard?quizId=${quiz.id}`);
        if (!res.ok) throw new Error('Failed to load leaderboard');
        const data = await res.json();
        setLeaderboard(data.leaderboard || []);
        setTop3(data.top3 || []);
      } catch (e: any) {
        toast.error(e.message || 'Failed to load leaderboard');
      } finally {
        setLoading(false);
      }
    })();
  }, [quiz.id]);

  const formatDuration = (secs: number) => {
    if (!secs) return '0s';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '—';
    return new Date(isoString).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="glass-card max-w-4xl w-full p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-xl font-semibold">Quiz Members &amp; Leaderboard: {quiz.title}</h3>
            <p className="text-xs text-muted-custom">{leaderboard.length} participants recorded</p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-custom hover:text-white" /></button>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 accent-text animate-spin" /></div>
        ) : (
          <div className="space-y-8">
            {/* Top 3 Winners Cards */}
            {top3.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1st Place (Golden) */}
                {top3[0] && (
                  <div className="relative overflow-hidden rounded-xl border border-yellow-500/30 bg-gradient-to-br from-yellow-500/15 via-yellow-500/5 to-transparent p-5 flex flex-col items-center text-center shadow-lg shadow-yellow-500/5 animate-in zoom-in-95 duration-300">
                    <div className="absolute top-2 right-2 text-2xl">🥇</div>
                    <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center border border-yellow-500/30 mb-3">
                      <Trophy className="w-6 h-6 text-yellow-400" />
                    </div>
                    <span className="text-xs font-bold text-yellow-400 tracking-wider uppercase">1st Place</span>
                    <h4 className="font-bold text-white text-lg mt-1">{top3[0].userName}</h4>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-custom">
                      <div>Marks: <span className="text-white font-bold">{top3[0].score}/{top3[0].totalQuestions}</span></div>
                      <div>Time: <span className="text-white font-bold">{formatDuration(top3[0].duration)}</span></div>
                      <div>Correct: <span className="text-green-400 font-bold">{top3[0].correct}</span></div>
                      <div>Wrong: <span className="text-red-400 font-bold">{top3[0].wrong}</span></div>
                    </div>
                    <div className="text-[10px] text-muted-custom mt-3">Submitted at: {formatTime(top3[0].submittedAt)}</div>
                  </div>
                )}

                {/* 2nd Place (Silver) */}
                {top3[1] && (
                  <div className="relative overflow-hidden rounded-xl border border-slate-400/30 bg-gradient-to-br from-slate-400/15 via-slate-400/5 to-transparent p-5 flex flex-col items-center text-center shadow-lg shadow-slate-400/5 animate-in zoom-in-95 duration-300 delay-75">
                    <div className="absolute top-2 right-2 text-2xl">🥈</div>
                    <div className="w-12 h-12 rounded-full bg-slate-400/10 flex items-center justify-center border border-slate-400/30 mb-3">
                      <Trophy className="w-6 h-6 text-slate-300" />
                    </div>
                    <span className="text-xs font-bold text-slate-300 tracking-wider uppercase">2nd Place</span>
                    <h4 className="font-bold text-white text-lg mt-1">{top3[1].userName}</h4>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-custom">
                      <div>Marks: <span className="text-white font-bold">{top3[1].score}/{top3[1].totalQuestions}</span></div>
                      <div>Time: <span className="text-white font-bold">{formatDuration(top3[1].duration)}</span></div>
                      <div>Correct: <span className="text-green-400 font-bold">{top3[1].correct}</span></div>
                      <div>Wrong: <span className="text-red-400 font-bold">{top3[1].wrong}</span></div>
                    </div>
                    <div className="text-[10px] text-muted-custom mt-3">Submitted at: {formatTime(top3[1].submittedAt)}</div>
                  </div>
                )}

                {/* 3rd Place (Bronze) */}
                {top3[2] && (
                  <div className="relative overflow-hidden rounded-xl border border-amber-600/30 bg-gradient-to-br from-amber-600/15 via-amber-600/5 to-transparent p-5 flex flex-col items-center text-center shadow-lg shadow-amber-600/5 animate-in zoom-in-95 duration-300 delay-100">
                    <div className="absolute top-2 right-2 text-2xl">🥉</div>
                    <div className="w-12 h-12 rounded-full bg-amber-600/10 flex items-center justify-center border border-amber-600/30 mb-3">
                      <Trophy className="w-6 h-6 text-amber-600" />
                    </div>
                    <span className="text-xs font-bold text-amber-600 tracking-wider uppercase">3rd Place</span>
                    <h4 className="font-bold text-white text-lg mt-1">{top3[2].userName}</h4>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-custom">
                      <div>Marks: <span className="text-white font-bold">{top3[2].score}/{top3[2].totalQuestions}</span></div>
                      <div>Time: <span className="text-white font-bold">{formatDuration(top3[2].duration)}</span></div>
                      <div>Correct: <span className="text-green-400 font-bold">{top3[2].correct}</span></div>
                      <div>Wrong: <span className="text-red-400 font-bold">{top3[2].wrong}</span></div>
                    </div>
                    <div className="text-[10px] text-muted-custom mt-3">Submitted at: {formatTime(top3[2].submittedAt)}</div>
                  </div>
                )}
              </div>
            )}

            {/* Complete Results Table */}
            {leaderboard.length === 0 ? (
              <p className="text-muted-custom text-center py-12">No attempts recorded yet.</p>
            ) : (
              <div className="overflow-x-auto border border-white/5 rounded-xl">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="text-muted-custom bg-white/5 border-b border-white/5">
                      <th className="py-3 px-4">Rank</th>
                      <th className="py-3 px-4">Member Name</th>
                      <th className="py-3 px-4 text-center">Total Marks</th>
                      <th className="py-3 px-4 text-center text-green-400">Correct</th>
                      <th className="py-3 px-4 text-center text-red-400">Wrong</th>
                      <th className="py-3 px-4 text-center">Total Qs</th>
                      <th className="py-3 px-4 text-center">Duration</th>
                      <th className="py-3 px-4">Submission Time</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((att) => {
                      const medal = att.rank === 1 ? '🥇' : att.rank === 2 ? '🥈' : att.rank === 3 ? '🥉' : null;
                      return (
                        <tr key={att.id} className={`border-b border-white/5 hover:bg-white/5 transition-colors ${
                          att.rank <= 3 ? 'bg-white/[0.02]' : ''
                        }`}>
                          <td className="py-3 px-4 font-semibold font-mono text-[#00f2fe]">
                            {medal ? <span className="text-lg mr-1">{medal}</span> : `#${att.rank}`}
                          </td>
                          <td className="py-3 px-4 font-semibold">{att.userName}</td>
                          <td className="py-3 px-4 text-center font-bold">{att.score}</td>
                          <td className="py-3 px-4 text-center text-green-400 font-semibold">{att.completed ? att.correct : '—'}</td>
                          <td className="py-3 px-4 text-center text-red-400 font-semibold">{att.completed ? att.wrong : '—'}</td>
                          <td className="py-3 px-4 text-center text-muted-custom">{att.totalQuestions}</td>
                          <td className="py-3 px-4 text-center font-medium">{att.completed ? formatDuration(att.duration) : '—'}</td>
                          <td className="py-3 px-4 text-muted-custom text-xs">
                            {att.completed ? new Date(att.submittedAt).toLocaleString() : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              att.completed ? 'bg-green-500/15 text-green-400' : 'bg-yellow-500/15 text-yellow-400'
                            }`}>
                              {att.completed ? 'Submitted' : 'In Progress'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
