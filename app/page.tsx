'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Workshop } from '@/lib/types';
import { WorkshopCard } from '@/components/workshop-card';
import { ContributorSection } from '@/components/contributor-section';
import { Hero } from '@/components/hero';
import { ScaVisiting } from '@/components/sca-visiting';
import { GalleryPreview } from '@/components/gallery-preview';
import { CertificatesMarquee } from '@/components/certificates-marquee';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { About } from '@/components/about';
import { Impact } from '@/components/impact';
import { Contact } from '@/components/contact';
import { RegistrationForm } from '@/components/registration-form';
import { JoinModal } from '@/components/join-modal';
import { RecruitmentModal } from '@/components/recruitment-modal';

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [recruitmentModalOpen, setRecruitmentModalOpen] = useState(false);

  // Recruitment 2026 settings & dynamic timer state
  const [recruitmentSettings, setRecruitmentSettings] = useState<{
    deadline: string;
    isOpen: boolean;
    closedNotice: string;
    recruitmentSubtitle: string;
  }>({
    deadline: '2026-12-04T23:59:59+05:30',
    isOpen: true,
    closedNotice: '',
    recruitmentSubtitle:
      'Decode Your Potential! Apply for: President, VP, Coordinator, Secretary, Social Media & Web Developer.',
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/recruitment/settings', { cache: 'no-store' });
        const data = await res.json();
        if (data.deadline) {
          setRecruitmentSettings({
            deadline: data.deadline,
            isOpen: data.isOpen ?? true,
            closedNotice: data.closedNotice || '',
            recruitmentSubtitle:
              data.recruitmentSubtitle ||
              'Decode Your Potential! Apply for: President, VP, Coordinator, Secretary, Social Media & Web Developer.',
          });
        }
      } catch (err) {
        console.error('Failed to fetch recruitment settings:', err);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, 'workshops'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const list: Workshop[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Workshop);
        });
        setWorkshops(list);
      } catch (error) {
        console.error('Error fetching workshops:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Update clock every second for the countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Find the nearest active workshop (not completed and deadline in future)
  const activeWorkshops = workshops.filter(
    (w) => w.status !== 'completed' && new Date(w.regDeadline) > now
  );

  // Nearest workshop is the one with the closest deadline
  const nearestWorkshop = [...activeWorkshops].sort(
    (a, b) => new Date(a.regDeadline).getTime() - new Date(b.regDeadline).getTime()
  )[0] || null;

  // Calculate countdown values
  let days = '00';
  let hours = '00';
  let mins = '00';
  let secs = '00';
  let isTimerOpen = false;

  if (nearestWorkshop) {
    const distance = new Date(nearestWorkshop.regDeadline).getTime() - now.getTime();
    if (distance > 0) {
      isTimerOpen = true;
      const d = Math.floor(distance / (1000 * 60 * 60 * 24));
      const h = Math.floor((distance / (1000 * 60 * 60)) % 24);
      const m = Math.floor((distance / (1000 * 60)) % 60);
      const s = Math.floor((distance / 1000) % 60);

      days = String(d).padStart(2, '0');
      hours = String(h).padStart(2, '0');
      mins = String(m).padStart(2, '0');
      secs = String(s).padStart(2, '0');
    }
  }

  // Calculate Recruitment 2026 countdown timer
  let recDays = '00';
  let recHours = '00';
  let recMins = '00';
  let recSecs = '00';
  let isRecruitmentOpen = true; // default true until checked

  if (mounted) {
    if (recruitmentSettings.isOpen && recruitmentSettings.deadline) {
      const recDistance = new Date(recruitmentSettings.deadline).getTime() - now.getTime();
      if (recDistance > 0) {
        isRecruitmentOpen = true;
        const rd = Math.floor(recDistance / (1000 * 60 * 60 * 24));
        const rh = Math.floor((recDistance / (1000 * 60 * 60)) % 24);
        const rm = Math.floor((recDistance / (1000 * 60)) % 60);
        const rs = Math.floor((recDistance / 1000) % 60);

        recDays = String(rd).padStart(2, '0');
        recHours = String(rh).padStart(2, '0');
        recMins = String(rm).padStart(2, '0');
        recSecs = String(rs).padStart(2, '0');
      } else {
        isRecruitmentOpen = false;
      }
    } else {
      isRecruitmentOpen = false;
    }
  }

  return (
    <>
      <Navbar />
      <Hero />
      <ScaVisiting />
      <About />
      <Impact />
      <GalleryPreview />
      <CertificatesMarquee />

      {/* Dynamic Workshops Section */}
      <section id="workshops" className="container mx-auto px-4 sm:px-6 py-16 sm:py-20 max-w-6xl">
        <h2 className="section-title">
          Club Workshops &amp; <span className="accent-text">Hackathons</span>
        </h2>
        <p className="section-subtitle">Explore upcoming sessions and past completed events.</p>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card h-64 sm:h-80 animate-pulse" />
            ))}
          </div>
        ) : workshops.length === 0 ? (
          <div className="glass-card p-8 sm:p-12 text-center">
            <p className="text-muted-custom text-base sm:text-lg">No workshops available right now.</p>
            <p className="text-muted-custom text-xs sm:text-sm mt-2">Check back soon — new events are added regularly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {workshops.map((w) => (
              <WorkshopCard key={w.id} workshop={w} />
            ))}
          </div>
        )}
      </section>

      {/* Original HTML Registration Section (Admin Connected) */}
      <section id="registration" className="registration">
        <div className="container">
          <h2 className="section-title">Register <span>Now.</span></h2>
          <p className="section-subtitle">Become an official member of K{'{devs}'}</p>

          <div className="registration-layout text-left">
            <div className="registration-process">
              <h3 className="column-title">Registration Process</h3>
              <ul className="process-steps">
                <li className="step-item">
                  <i className="fas fa-check-circle"></i> Fill the official registration form
                </li>
                <li className="step-item">
                  <i className="fas fa-check-circle"></i> Use your university email ID only
                </li>
                <li className="step-item">
                  <i className="fas fa-check-circle"></i> Verify your details before submission
                </li>
                <li className="step-item">
                  <i className="fas fa-check-circle"></i> Receive confirmation within 48 hours
                </li>
                <li className="step-item">
                  <i className="fas fa-check-circle"></i> Attend orientation session
                </li>
              </ul>

              <div className="info-box warning-box">
                <h4><i className="fas fa-exclamation-triangle"></i> Important Instructions</h4>
                <p>&quot;Please register ONLY using your official Email ID. Ensure all information is correct. Incorrect details may lead to rejection.&quot;</p>
              </div>

              <div className="info-box benefits-box">
                <h4><i className="fas fa-star"></i> Membership Benefits</h4>
                <p>Access to all workshops, priority for hackathons, club merchandise, networking events, and official certification.</p>
              </div>
            </div>

            <div className="registration-action">
              <div className="flex flex-col items-center justify-center text-center p-2 sm:p-4">
                <div className="action-icon">
                  <i className="fas fa-user-plus"></i>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">Ready to Join?</h3>
                <p className="text-muted-custom text-sm mb-4 max-w-md mx-auto">Register for our active club events and workshops. Remember to use your official email address.</p>

                {/* Recruitment 2027 Direct Application Button & Live Countdown Timer */}
                {isRecruitmentOpen ? (
                  <div className="w-full my-2 p-3.5 sm:p-6 rounded-2xl bg-gradient-to-b from-[#0b1528] via-[#0d1e38] to-[#0b1528] border-2 border-[#00f2fe]/50 shadow-[0_0_35px_rgba(0,242,254,0.2)] text-center relative overflow-hidden box-border">
                    {/* Top Accent Glow Line */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#00f2fe] to-transparent" />

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-[#00f2fe]/10 border border-[#00f2fe]/40 text-[10px] sm:text-xs uppercase tracking-wider text-[#00f2fe] font-bold mb-2">
                      <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#00f2fe] animate-ping" />
                      Now Open • Recruitment 2027
                    </div>
                    <h4 className="text-base sm:text-2xl font-black text-white mb-1.5 sm:mb-2 tracking-tight">
                      KIIT Coding Club Recruitment 2027
                    </h4>
                    <p className="text-[11px] sm:text-xs text-gray-300 mb-3 sm:mb-4 max-w-md mx-auto leading-relaxed whitespace-pre-line">
                      {recruitmentSettings.recruitmentSubtitle}
                    </p>

                    {/* Recruitment Countdown Timer Box */}
                    <div className="timer-box mb-3 sm:mb-5 bg-black/50 border border-[#00f2fe]/30 rounded-xl p-2.5 sm:p-3.5">
                      <div className="timer-label text-[11px] sm:text-xs font-semibold text-[#00f2fe] mb-1.5 sm:mb-2 flex items-center justify-center gap-1.5">
                        <i className="fas fa-hourglass-half text-xs sm:text-sm"></i> Registration closes in:
                      </div>
                      <div className="timer-display flex items-center justify-center gap-1 sm:gap-2">
                        <div className="timer-unit bg-white/5 border border-white/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-2 min-w-[42px] sm:min-w-[55px]">
                          <span suppressHydrationWarning className="text-base sm:text-2xl font-black text-white block leading-tight">{recDays}</span>
                          <small className="text-[9px] sm:text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Days</small>
                        </div>
                        <div className="timer-sep text-sm sm:text-xl font-bold text-[#00f2fe]">:</div>
                        <div className="timer-unit bg-white/5 border border-white/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-2 min-w-[42px] sm:min-w-[55px]">
                          <span suppressHydrationWarning className="text-base sm:text-2xl font-black text-white block leading-tight">{recHours}</span>
                          <small className="text-[9px] sm:text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Hours</small>
                        </div>
                        <div className="timer-sep text-sm sm:text-xl font-bold text-[#00f2fe]">:</div>
                        <div className="timer-unit bg-white/5 border border-white/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-2 min-w-[42px] sm:min-w-[55px]">
                          <span suppressHydrationWarning className="text-base sm:text-2xl font-black text-white block leading-tight">{recMins}</span>
                          <small className="text-[9px] sm:text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Mins</small>
                        </div>
                        <div className="timer-sep text-sm sm:text-xl font-bold text-[#00f2fe]">:</div>
                        <div className="timer-unit bg-white/5 border border-white/10 rounded-lg px-1.5 py-1 sm:px-3 sm:py-2 min-w-[42px] sm:min-w-[55px]">
                          <span suppressHydrationWarning className="text-base sm:text-2xl font-black text-white block leading-tight">{recSecs}</span>
                          <small className="text-[9px] sm:text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Secs</small>
                        </div>
                      </div>
                    </div>

                    {/* Colorful, Glowing, High-Contrast Fill Button */}
                    <button
                      onClick={() => setRecruitmentModalOpen(true)}
                      className="w-full py-3 sm:py-4 px-3 sm:px-6 rounded-xl text-xs sm:text-base font-black text-black bg-gradient-to-r from-[#00f2fe] via-[#38ef7d] to-[#00f2fe] bg-[length:200%_auto] hover:bg-right shadow-[0_0_25px_rgba(0,242,254,0.6)] hover:shadow-[0_0_35px_rgba(56,239,125,0.8)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2 sm:gap-3 cursor-pointer border-none uppercase tracking-wide"
                    >
                      <i className="fas fa-file-signature text-base sm:text-xl"></i>
                      <span>Fill Recruitment Form 2027</span>
                      <i className="fas fa-arrow-right text-xs sm:text-base"></i>
                    </button>
                  </div>
                ) : (
                  /* CLOSED STATE - Appears ONLY when deadline has passed (e.g. 5 Dec onwards) */
                  <div className="w-full my-4 p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-left">
                    <div className="flex items-center gap-2 text-red-400 font-bold text-base mb-3">
                      <span className="p-1 rounded-full bg-red-500/20"><i className="fas fa-times"></i></span>
                      Registration Closed
                    </div>
                    <div className="text-xs text-gray-300 space-y-3 leading-relaxed">
                      <p>
                        {recruitmentSettings.closedNotice ||
                          'If anyone still wishes to register at this moment, please fill out the form available in the Contact & Support section. After submitting the form, you will be redirected to send your details via WhatsApp or Email.'}
                      </p>
                      <p>
                        We sincerely thank everyone who has already completed their registration. Your support means a lot to us. A confirmation email with further details will be sent to you soon, so please keep checking your email regularly.
                      </p>
                      <p className="font-semibold text-white pt-1">
                        Thank you. — Sumit Kumar (President, K{'{devs}'})
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ContributorSection />
      <Contact />
      <Footer />

      {selectedWorkshop && (
        <RegistrationForm
          workshop={selectedWorkshop}
          open={regModalOpen}
          onOpenChange={setRegModalOpen}
        />
      )}

      {selectedWorkshop && (
        <JoinModal
          workshop={selectedWorkshop}
          open={joinModalOpen}
          onOpenChange={setJoinModalOpen}
        />
      )}

      <RecruitmentModal
        open={recruitmentModalOpen}
        onOpenChange={setRecruitmentModalOpen}
      />
    </>
  );
}
