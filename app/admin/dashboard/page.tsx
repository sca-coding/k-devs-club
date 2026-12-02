'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Loader2, LogOut, CalendarDays, Users, UserCircle, Award, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { AdminWorkshops } from '@/components/admin/admin-workshops';
import { AdminContributors } from '@/components/admin/admin-contributors';
import { AdminQuizzes } from '@/components/admin/admin-quizzes';
import { AdminRecruitments } from '@/components/admin/admin-recruitments';
import { AdminGallery } from '@/components/admin/admin-gallery';
import { UserPlus } from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<'workshops' | 'contributors' | 'quizzes' | 'recruitments' | 'gallery'>('recruitments');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.push('/admin');
      } else {
        setChecking(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  async function logout() {
    await signOut(auth);
    toast.success('Signed out');
    router.push('/');
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 accent-text animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white/5 sticky top-0 z-40 bg-[#0b0f19]/80 backdrop-blur-lg">
        <div className="container mx-auto px-6 py-4 max-w-6xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-xl font-bold">
              K<span className="accent-text">{'{devs}'}</span>
            </div>
            <span className="text-muted-custom text-sm hidden sm:inline">Admin Panel</span>
          </div>
          <button onClick={logout} className="flex items-center gap-2 text-muted-custom hover:text-white transition-colors text-sm">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8 max-w-6xl">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setTab('recruitments')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === 'recruitments' ? 'bg-[#00f2fe]/15 accent-text' : 'text-muted-custom hover:text-white hover:bg-white/5'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Recruitments 2026
          </button>
          <button
            onClick={() => setTab('workshops')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === 'workshops' ? 'bg-[#00f2fe]/15 accent-text' : 'text-muted-custom hover:text-white hover:bg-white/5'
            }`}
          >
            <CalendarDays className="w-4 h-4" /> Workshops
          </button>
          <button
            onClick={() => setTab('contributors')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === 'contributors' ? 'bg-[#00f2fe]/15 accent-text' : 'text-muted-custom hover:text-white hover:bg-white/5'
            }`}
          >
            <UserCircle className="w-4 h-4" /> Contributors
          </button>
          <button
            onClick={() => setTab('quizzes')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === 'quizzes' ? 'bg-[#00f2fe]/15 accent-text' : 'text-muted-custom hover:text-white hover:bg-white/5'
            }`}
          >
            <Award className="w-4 h-4" /> Quizzes
          </button>
          <button
            onClick={() => setTab('gallery')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === 'gallery' ? 'bg-[#00f2fe]/15 accent-text' : 'text-muted-custom hover:text-white hover:bg-white/5'
            }`}
          >
            <ImageIcon className="w-4 h-4" /> Gallery
          </button>
        </div>

        {tab === 'recruitments' ? (
          <AdminRecruitments />
        ) : tab === 'workshops' ? (
          <AdminWorkshops />
        ) : tab === 'contributors' ? (
          <AdminContributors />
        ) : tab === 'gallery' ? (
          <AdminGallery />
        ) : (
          <AdminQuizzes />
        )}
      </div>
    </div>
  );
}
