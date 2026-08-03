'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Workshop } from '@/lib/types';
import { WorkshopCard } from '@/components/workshop-card';
import { ContributorSection } from '@/components/contributor-section';
import { Hero } from '@/components/hero';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { About } from '@/components/about';
import { Impact } from '@/components/impact';
import { Contact } from '@/components/contact';
import { RegistrationForm } from '@/components/registration-form';
import { JoinModal } from '@/components/join-modal';

export default function Home() {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);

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

  return (
    <>
      <Navbar />
      <Hero />
      <About />
      <Impact />

      {/* Dynamic Workshops Section */}
      <section id="workshops" className="container mx-auto px-6 py-20 max-w-6xl">
        <h2 className="section-title">
          Active Workshops &amp; <span className="accent-text">Hackathons</span>
        </h2>
        <p className="section-subtitle">Register for upcoming events. Spots are limited.</p>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card h-80 animate-pulse" />
            ))}
          </div>
        ) : activeWorkshops.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <p className="text-muted-custom text-lg">No active registrations right now.</p>
            <p className="text-muted-custom text-sm mt-2">Check back soon — new events are added regularly.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {activeWorkshops.map((w) => (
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
              <div className="action-card">
                <div className="action-icon">
                  <i className="fas fa-user-plus"></i>
                </div>
                <h3>Ready to Join?</h3>
                <p>Register for our active club events and workshops. Remember to use your official email address.</p>

                {/* OPEN STATE */}
                {isTimerOpen && nearestWorkshop && (
                  <div id="reg-open-state" className="w-full">
                    <div className="timer-box">
                      <div className="timer-label"><i className="fas fa-hourglass-half"></i> Registration for <strong>{nearestWorkshop.title}</strong> closes in</div>
                      <div className="timer-display">
                        <div className="timer-unit">
                          <span>{days}</span>
                          <small>Days</small>
                        </div>
                        <div className="timer-sep">:</div>
                        <div className="timer-unit">
                          <span>{hours}</span>
                          <small>Hours</small>
                        </div>
                        <div className="timer-sep">:</div>
                        <div className="timer-unit">
                          <span>{mins}</span>
                          <small>Mins</small>
                        </div>
                        <div className="timer-sep">:</div>
                        <div className="timer-unit">
                          <span>{secs}</span>
                          <small>Secs</small>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedWorkshop(nearestWorkshop);
                        setRegModalOpen(true);
                      }}
                      className="btn btn-primary btn-register"
                    >
                      <i className="fas fa-pencil-alt"></i> Register Now
                    </button>
                    <p className="reg-open-note"><i className="fas fa-exclamation-circle"></i> Use your official KIIT Email ID only</p>
                  </div>
                )}

                {/* CLOSED STATE */}
                {!isTimerOpen && (
                  <div id="reg-closed-state" className="w-full">
                    <div className="status-indicator">
                      <i className="fas fa-times"></i> Registration Closed
                    </div>
                    
                    {nearestWorkshop && (
                      <button
                        onClick={() => {
                          setSelectedWorkshop(nearestWorkshop);
                          setJoinModalOpen(true);
                        }}
                        className="btn btn-primary w-full py-4 text-black font-bold text-lg mb-6 flex items-center justify-center gap-2"
                      >
                        <i className="fas fa-play-circle"></i> Join Live Session
                      </button>
                    )}

                    <div className="action-note">
                      <i className="fas fa-clock"></i>
                      <div>
                        <p>If anyone still wishes to register at this moment, please fill out the form available in the Contact &amp; Support section. After submitting the form, you will be redirected to send your details via WhatsApp or Email.</p>
                        <p className="mt-2.5">We sincerely thank everyone who has already completed their registration. Your support means a lot to us. A confirmation email with further details will be sent to you soon, so please keep checking your email regularly.</p>
                        <p className="mt-2.5">Thank you.</p>
                      </div>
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
    </>
  );
}
