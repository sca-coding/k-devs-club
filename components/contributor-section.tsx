'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { collection, query, orderBy, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Contributor } from '@/lib/types';
import {
  Github,
  Linkedin,
  Twitter,
  Instagram,
  Globe,
  Award,
  Sparkles,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Users,
} from 'lucide-react';

interface ContributorCardProps {
  contributor: Contributor;
  tier: 'mentor' | 'president' | 'vice_president' | 'core';
}

function ContributorCard({ contributor, tier }: ContributorCardProps) {
  const isMentor = tier === 'mentor';
  const isPresident = tier === 'president';
  const isVicePresident = tier === 'vice_president';
  const isLeadership = isPresident || isVicePresident; // President & VP share the same cyan color theme

  // Interactive icon rotation state on click / touch
  const [rotated, setRotated] = useState(false);

  // Top badge text & icon
  const badgeLabel = isMentor
    ? 'Mentor'
    : isPresident
      ? 'President'
      : isVicePresident
        ? 'Vice President'
        : (contributor.designation || 'Core Team');

  return (
    <div
      className={`glass-card pt-6 pb-4 px-3 sm:pt-7 sm:pb-5 sm:px-4 text-center group flex flex-col items-center justify-between transition-all duration-300 relative rounded-3xl w-[265px] sm:w-[285px] shrink-0 box-border ${isMentor
          ? 'border-2 border-[#ffbd2e]/80 bg-gradient-to-b from-[#ffbd2e]/20 via-[#0b0f19] to-[#0b0f19] shadow-[0_0_35px_rgba(255,189,46,0.22)]'
          : isLeadership
            ? 'border-2 border-[#00f2fe]/85 bg-gradient-to-b from-[#00f2fe]/20 via-[#0b0f19] to-[#0b0f19] shadow-[0_0_35px_rgba(0,242,254,0.25)]'
            : 'border-2 border-[#6366f1]/60 hover:border-[#818cf8] bg-gradient-to-b from-[#6366f1]/10 via-[#0d1424] to-[#0d1424] shadow-[0_4px_25px_rgba(99,102,241,0.2)]'
        }`}
    >
      {/* Top Floating Badge on EVERY card with rotation on hover & click/touch */}
      <span
        onClick={() => setRotated(!rotated)}
        onTouchStart={() => setRotated(!rotated)}
        className={`absolute -top-3.5 px-4 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-widest shadow-lg flex items-center gap-1.5 z-20 cursor-pointer select-none transition-transform duration-300 active:scale-95 whitespace-nowrap ${isMentor
            ? 'bg-[#ffbd2e] text-black shadow-[0_0_15px_rgba(255,189,46,0.5)]'
            : isLeadership
              ? 'bg-[#00f2fe] text-black shadow-[0_0_15px_rgba(0,242,254,0.5)]'
              : 'bg-[#6366f1] text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]'
          }`}
      >
        <span
          className={`inline-block transition-transform duration-700 ease-out group-hover:rotate-[360deg] ${rotated ? 'rotate-[360deg]' : 'rotate-0'
            }`}
        >
          {isMentor ? (
            <Award className="w-3.5 h-3.5" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
        </span>
        <span className="whitespace-nowrap">{badgeLabel}</span>
      </span>

      <div className="w-full flex flex-col items-center flex-grow justify-start">
        {/* Massive Profile Image dominating card top with tight bottom margin */}
        <div
          className={`w-52 h-52 sm:w-56 sm:h-56 rounded-full overflow-hidden mx-auto mb-3 transition-all shrink-0 ${isMentor
              ? 'ring-4 ring-[#ffbd2e] group-hover:ring-[#ffbd2e] shadow-[0_0_20px_rgba(255,189,46,0.35)]'
              : isLeadership
                ? 'ring-4 ring-[#00f2fe] group-hover:ring-[#00f2fe] shadow-[0_0_20px_rgba(0,242,254,0.35)]'
                : 'ring-4 ring-[#6366f1]/80 group-hover:ring-[#818cf8] shadow-[0_0_20px_rgba(99,102,241,0.3)]'
            }`}
        >
          {contributor.picUrl ? (
            <img
              src={contributor.picUrl}
              alt={contributor.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className={`w-full h-full flex items-center justify-center font-bold text-5xl ${isMentor
                  ? 'bg-gradient-to-br from-[#ffbd2e]/30 to-amber-600/30 text-[#ffbd2e]'
                  : isLeadership
                    ? 'bg-gradient-to-br from-[#00f2fe]/30 to-cyan-700/30 text-[#00f2fe]'
                    : 'bg-gradient-to-br from-[#6366f1]/30 to-indigo-800/30 text-[#818cf8]'
                }`}
            >
              {contributor.name.charAt(0)}
            </div>
          )}
        </div>

        {/* Member Name - full name clearly visible without truncation */}
        <h3 className="font-bold text-white text-base sm:text-lg tracking-tight mb-1 w-full px-1 text-center break-words leading-tight">
          {contributor.name}
        </h3>

        {/* Designation below name - fully visible without clipping */}
        <p
          className={`text-xs sm:text-sm font-semibold mb-2 w-full px-1 text-center leading-snug break-words ${isMentor
              ? 'text-[#ffbd2e]'
              : isLeadership
                ? 'text-[#00f2fe]'
                : 'text-[#a5b4fc]'
            }`}
        >
          {contributor.designation || 'Core Member'}
        </p>
      </div>

      {/* Social Links Footer */}
      <div className="flex justify-center items-center gap-3.5 pt-2 border-t border-white/10 w-full">
        {contributor.socialLinks?.github && (
          <a
            href={contributor.socialLinks.github}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-white transition-colors"
            title="GitHub"
          >
            <Github className="w-4 h-4" />
          </a>
        )}
        {contributor.socialLinks?.linkedin && (
          <a
            href={contributor.socialLinks.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className={`transition-colors ${isMentor
                ? 'text-gray-400 hover:text-[#ffbd2e]'
                : isLeadership
                  ? 'text-gray-400 hover:text-[#00f2fe]'
                  : 'text-gray-400 hover:text-[#818cf8]'
              }`}
            title="LinkedIn"
          >
            <Linkedin className="w-4 h-4" />
          </a>
        )}
        {contributor.socialLinks?.twitter && (
          <a
            href={contributor.socialLinks.twitter}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-[#4facfe] transition-colors"
            title="Twitter"
          >
            <Twitter className="w-4 h-4" />
          </a>
        )}
        {contributor.socialLinks?.instagram && (
          <a
            href={contributor.socialLinks.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-pink-400 transition-colors"
            title="Instagram"
          >
            <Instagram className="w-4 h-4" />
          </a>
        )}
        {contributor.socialLinks?.website && (
          <a
            href={contributor.socialLinks.website}
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-400 hover:text-white transition-colors"
            title="Website"
          >
            <Globe className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>
  );
}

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

export function ContributorSection() {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<string>('');
  const [availableSessions, setAvailableSessions] = useState<string[]>([]);

  // Horizontal scroll tracking for Row 3
  const row3Ref = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const q = query(collection(db, 'contributors'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const list: Contributor[] = [];
        querySnapshot.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Contributor);
        });
        setContributors(list);

        const sessSet = new Set<string>();
        sessSet.add('2026-27');
        list.forEach((c) => {
          if (c.session?.trim()) sessSet.add(c.session.trim());
        });
        const sortedSessions = Array.from(sessSet).sort((a, b) => b.localeCompare(a));
        setAvailableSessions(sortedSessions);
        setSelectedSession(sortedSessions[0] || '2026-27');
      } catch (error) {
        console.error('Error fetching contributors:', error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const currentBatch = contributors
    .filter((c) => (c.session || '2026-27') === (selectedSession || '2026-27'))
    .sort((a, b) => {
      const wA = ROLE_WEIGHT[a.roleType || 'other'] ?? 8;
      const wB = ROLE_WEIGHT[b.roleType || 'other'] ?? 8;
      if (wA !== wB) return wA - wB;
      return (a.order ?? 99) - (b.order ?? 99);
    });

  const mentors = currentBatch.filter((c) => c.roleType === 'mentor');

  // Exact separation of President and Vice President
  const presidentMember = currentBatch.find((c) => c.roleType === 'president');
  const vpMember = currentBatch.find((c) => c.roleType === 'vice_president');

  // All Core Execution Team Members (remain strictly in single 3rd row)
  const coreMembers = currentBatch.filter(
    (c) => c.roleType !== 'mentor' && c.roleType !== 'president' && c.roleType !== 'vice_president'
  );

  // Update scroll buttons state
  const checkScrollState = useCallback(() => {
    const el = row3Ref.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  }, []);

  useEffect(() => {
    checkScrollState();
    window.addEventListener('resize', checkScrollState);
    return () => window.removeEventListener('resize', checkScrollState);
  }, [checkScrollState, coreMembers.length]);

  // Mobile auto-scroll: smoothly auto scrolls 1 card forward periodically, loops back at end
  useEffect(() => {
    if (coreMembers.length <= 1) return;

    // Ensure initial scroll position starts strictly at 0 so first member is always fully visible
    if (row3Ref.current) {
      row3Ref.current.scrollLeft = 0;
      checkScrollState();
    }

    const interval = setInterval(() => {
      const el = row3Ref.current;
      if (!el || isHovered) return;

      const cardStep = 290;
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (maxScroll <= 10) return; // All cards already fit without scrolling

      if (el.scrollLeft >= maxScroll - 15) {
        // Reset smoothly to start
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: cardStep, behavior: 'smooth' });
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [coreMembers.length, isHovered, checkScrollState]);

  // Laptop/Desktop wheel scroll: only scroll horizontally when container overflows viewport
  useEffect(() => {
    const el = row3Ref.current;
    if (!el) return;

    let wheelTimeout: NodeJS.Timeout | null = null;

    const handleWheel = (e: WheelEvent) => {
      // Check if container actually overflows (needs horizontal scroll)
      const hasOverflow = el.scrollWidth > el.clientWidth + 5;
      if (!hasOverflow) return; // All cards fit on screen, let normal vertical page scroll happen!

      const isAtLeft = el.scrollLeft <= 5;
      const isAtRight = el.scrollLeft >= el.scrollWidth - el.clientWidth - 5;

      // Capture wheel only while moving within horizontal boundaries
      if ((e.deltaY > 0 && !isAtRight) || (e.deltaY < 0 && !isAtLeft)) {
        e.preventDefault();
        if (wheelTimeout) return;

        const cardStep = 316;
        const direction = e.deltaY > 0 ? 1 : -1;

        el.scrollBy({
          left: direction * cardStep,
          behavior: 'smooth',
        });

        wheelTimeout = setTimeout(() => {
          wheelTimeout = null;
          checkScrollState();
        }, 300);
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
      if (wheelTimeout) clearTimeout(wheelTimeout);
    };
  }, [checkScrollState]);

  const scrollByCards = (count: number) => {
    const el = row3Ref.current;
    if (!el) return;
    const cardStep = 316;
    el.scrollBy({ left: count * cardStep, behavior: 'smooth' });
    setTimeout(checkScrollState, 350);
  };

  return (
    <section id="contributors" className="container mx-auto px-4 sm:px-6 py-20 max-w-7xl">
      {/* Centered Heading */}
      <div className="text-center mb-8">
        <h2 className="section-title text-center">
          K{'{devs}'} <span className="accent-text">Contributors &amp; Team</span>
        </h2>
        <p className="section-subtitle text-center mx-auto max-w-xl">
          The brilliant minds driving K{'{devs}'} forward, one bracket at a time.
        </p>

        {/* Batch Session Dropdown Selector */}
        <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-white/5 border border-white/10 shadow-lg">
          <Users className="w-4 h-4 text-[#00f2fe]" />
          <span className="text-xs text-gray-300 font-medium">Batch Session:</span>
          <div className="relative">
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              className="appearance-none bg-[#0b0f19] text-[#00f2fe] font-bold text-xs py-1.5 pl-3 pr-8 rounded-lg border border-[#00f2fe]/40 focus:outline-none cursor-pointer"
            >
              {availableSessions.map((session, index) => (
                <option key={session} value={session}>
                  Batch {session} {index === 0 ? '(Current)' : ''}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#00f2fe] absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-card h-80 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : currentBatch.length === 0 ? (
        <div className="glass-card p-12 text-center rounded-2xl">
          <p className="text-muted-custom">No team members added yet for session {selectedSession}.</p>
          <p className="text-xs text-gray-500 mt-1">Admin can create team structure from Admin Panel.</p>
        </div>
      ) : (
        /* HIERARCHICAL TREE VIEW WITH CLEAN SVG CONNECTOR LINES */
        <div className="flex flex-col items-center w-full py-4 relative">

          {/* LEVEL 1: MENTOR CARD */}
          {mentors.length > 0 && (
            <div className="flex flex-col items-center w-full relative z-10">
              <div className="flex justify-center">
                <ContributorCard contributor={mentors[0]} tier="mentor" />
              </div>

              {/* Tree Connector Line: Mentor to Row 2 (President & Vice President) */}
              {(presidentMember || vpMember || coreMembers.length > 0) && (
                <div className="w-full flex justify-center py-0 -my-0.5">
                  <svg
                    className="w-full max-w-[640px] h-12 overflow-visible"
                    viewBox="0 0 640 48"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {/* Parent stem down from center (320, 0) */}
                    <path
                      d="M320 0 V16"
                      stroke="#8ba3c7"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {presidentMember && vpMember ? (
                      <>
                        {/* Branch left to President (center x=160) with smooth 90-degree curved corners */}
                        <path
                          d="M320 16 H172 Q160 16 160 28 V48"
                          stroke="#8ba3c7"
                          strokeWidth="2"
                          strokeLinecap="round"
                          fill="none"
                        />
                        {/* Branch right to Vice President (center x=480) with smooth 90-degree curved corners */}
                        <path
                          d="M320 16 H468 Q480 16 480 28 V48"
                          stroke="#8ba3c7"
                          strokeWidth="2"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </>
                    ) : (
                      <path
                        d="M320 16 V48"
                        stroke="#8ba3c7"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 2: PRESIDENT & VICE PRESIDENT (In ONE row, horizontally scrollable on mobile/small screens so cards never cut off) */}
          {(presidentMember || vpMember) && (
            <div className="flex flex-col items-center w-full relative z-10">
              <div
                className="w-full flex flex-row flex-nowrap justify-start sm:justify-center items-center gap-4 sm:gap-6 px-4 overflow-x-auto py-2 snap-x snap-mandatory scroll-smooth"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                {presidentMember && (
                  <div className="snap-center shrink-0">
                    <ContributorCard contributor={presidentMember} tier="president" />
                  </div>
                )}
                {vpMember && (
                  <div className="snap-center shrink-0">
                    <ContributorCard contributor={vpMember} tier="vice_president" />
                  </div>
                )}
              </div>

              {/* Tree Connector Line: Row 2 to Row 3 (Core Execution Team) */}
              {coreMembers.length > 0 && (
                <div className="w-full flex justify-center py-0 -my-0.5">
                  <svg
                    className="w-full max-w-[640px] h-12 overflow-visible"
                    viewBox="0 0 640 48"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {presidentMember && vpMember ? (
                      <>
                        {/* Dropdown stem from bottom center of President (x=160) */}
                        <path
                          d="M160 0 V16 Q160 24 172 24 H308 Q320 24 320 32 V48"
                          stroke="#8ba3c7"
                          strokeWidth="2"
                          strokeLinecap="round"
                          fill="none"
                        />
                        {/* Dropdown stem from bottom center of Vice President (x=480) */}
                        <path
                          d="M480 0 V16 Q480 24 468 24 H332 Q320 24 320 32 V48"
                          stroke="#8ba3c7"
                          strokeWidth="2"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </>
                    ) : (
                      <path
                        d="M320 0 V48"
                        stroke="#8ba3c7"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                </div>
              )}
            </div>
          )}

          {/* LEVEL 3: ALL CORE EXECUTION TEAM MEMBERS IN ONE SINGLE HORIZONTAL ROW */}
          {coreMembers.length > 0 && (
            <div className="w-full relative z-10 flex flex-col items-center mt-2">
              {/* Centered Row Heading Badge */}
              <div className="text-center mb-4">
                <span className="text-xs uppercase tracking-widest text-[#818cf8] font-bold px-4 py-1.5 rounded-full bg-[#6366f1]/10 border border-[#6366f1]/30 shadow-sm inline-block">
                  Core Execution Team ({coreMembers.length})
                </span>
              </div>

              {/* Horizontal Row Wrapper:
                  On Laptop/Desktop: Shows all members together centered in one line if screen fits, or smoothly scrolls if members overflow.
                  On Mobile: Auto-scrolls smoothly with touch swipe support. */}
              <div
                className="relative w-full flex items-center justify-center px-2"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                onTouchStart={() => setIsHovered(true)}
                onTouchEnd={() => setTimeout(() => setIsHovered(false), 2000)}
              >
                {/* Left Navigation Arrow (shown when scrollable) */}
                {canScrollLeft && (
                  <button
                    onClick={() => scrollByCards(-1)}
                    className="absolute left-1 sm:left-2 z-30 p-2.5 rounded-full bg-[#0b0f19]/90 border border-white/20 text-white shadow-xl hover:bg-[#00f2fe] hover:text-black cursor-pointer transition-all duration-200"
                    aria-label="Previous member"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                {/* Single Continuous Row Container (flex-nowrap, no 4th row) */}
                <div
                  ref={row3Ref}
                  onScroll={checkScrollState}
                  className="w-full flex flex-row flex-nowrap justify-start items-stretch gap-4 overflow-x-auto py-3 px-3 snap-x snap-mandatory scroll-smooth"
                  style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                    WebkitOverflowScrolling: 'touch',
                  }}
                >
                  {coreMembers.map((member) => (
                    <div key={member.id} className="snap-start shrink-0 flex items-stretch">
                      <ContributorCard contributor={member} tier="core" />
                    </div>
                  ))}
                </div>

                {/* Right Navigation Arrow (shown when scrollable) */}
                {canScrollRight && (
                  <button
                    onClick={() => scrollByCards(1)}
                    className="absolute right-1 sm:right-2 z-30 p-2.5 rounded-full bg-[#0b0f19]/90 border border-white/20 text-white shadow-xl hover:bg-[#00f2fe] hover:text-black cursor-pointer transition-all duration-200"
                    aria-label="Next member"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Helper Indicators below the 3rd Row */}
              <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                <span className="hidden sm:inline">
                  {canScrollLeft || canScrollRight
                    ? `Scroll or use arrows to view all ${coreMembers.length} members`
                    : `All ${coreMembers.length} core members displayed`}
                </span>
                <span className="sm:hidden text-[11px] text-gray-400 flex items-center gap-1">
                  <span>⚡ Auto-scrolling (Swipe manually to explore all {coreMembers.length} members)</span>
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
