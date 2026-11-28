'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, CheckCircle2, UserPlus, ExternalLink, Sparkles, Send } from 'lucide-react';
import { toast } from 'sonner';
import { triggerCelebrationCrackers } from '@/lib/confetti';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DEPARTMENTS = ['MCA', 'BCA', 'M.Sc', 'B.sc'];

const POSITIONS = [
  'President',
  'Vice President',
  'Coordinator',
  'Secretary',
  'Social Media Handler',
  'Web Developer',
];

const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/Bnvd4ifr75eBoK4mDyGL4O?mode=gi_t';

export function RecruitmentModal({ open, onOpenChange }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    name: '',
    rollNo: '',
    department: '',
    kiitEmail: '',
    phone: '',
    whatsapp: '',
    personalEmail: '',
    portfolio: '',
    linkedin: '',
    github: '',
    resume: '',
    position: '',
    whyJoin: '',
  });

  // Lock background body scroll when recruitment form modal is open
  useEffect(() => {
    if (open) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [open]);

  if (!open) return null;

  function close() {
    onOpenChange(false);
    if (done) {
      setDone(false);
      setForm({
        name: '',
        rollNo: '',
        department: '',
        kiitEmail: '',
        phone: '',
        whatsapp: '',
        personalEmail: '',
        portfolio: '',
        linkedin: '',
        github: '',
        resume: '',
        position: '',
        whyJoin: '',
      });
    }
  }

  function validate() {
    if (!form.name.trim()) return 'Name is required';
    if (!form.rollNo.trim()) return 'Roll No is required';
    if (!form.department) return 'Please select your Department';
    if (!form.kiitEmail.trim().toLowerCase().endsWith('@kiit.ac.in')) {
      return 'Please use your official KIIT Email ID (@kiit.ac.in)';
    }
    if (!form.phone.trim()) return 'Phone Number is required';
    if (!form.whatsapp.trim()) return 'WhatsApp Number is required';
    if (!form.linkedin.trim()) return 'LinkedIn profile link is required';
    if (!form.position) return 'Please select a Position to apply for';
    if (!form.whyJoin.trim()) return 'Please explain why you want to join KIIT Coding Club';
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/recruitment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit registration');
      }

      setDone(true);
      triggerCelebrationCrackers();
      toast.success('Registration submitted! Confirmation email has been sent.');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4 overflow-y-auto"
      onClick={close}
    >
      <div
        className="bg-[#0b0f19] border border-cyan-500/30 max-w-2xl w-full p-6 sm:p-8 relative max-h-[92vh] overflow-y-auto my-auto rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.9),0_0_25px_rgba(0,242,254,0.15)] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={close}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-colors z-10"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {done ? (
          <div className="text-center py-6">
            <CheckCircle2 className="w-16 h-16 text-[#00f2fe] mx-auto mb-4 animate-bounce" />
            <h3 className="text-2xl font-bold mb-2 text-white">Application Received!</h3>
            <p className="text-muted-custom text-sm mb-6 max-w-lg mx-auto">
              Thank you for applying to the <span className="text-[#00f2fe] font-semibold">KIIT Coding Club Recruitment 2027</span>.
              A confirmation email has been dispatched to <span className="text-white font-medium">{form.kiitEmail}</span> from President Sumit Kumar.
            </p>

            <div className="bg-[#25d366]/10 border border-[#25d366]/30 rounded-xl p-5 mb-6 text-left">
              <div className="flex items-center gap-2 mb-2">
                <span className="flex h-3 w-3 rounded-full bg-[#25d366] animate-ping" />
                <h4 className="text-[#25d366] font-semibold text-base">Next Step: Join Official WhatsApp Group</h4>
              </div>
              <p className="text-sm text-gray-300 mb-4">
                Please join our recruitment WhatsApp group to stay updated about candidate shortlisting, interview rounds, and orientation details.
              </p>
              <a
                href={WHATSAPP_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary bg-[#25d366] hover:bg-[#22bf5b] text-black font-bold flex items-center justify-center gap-2 py-3 px-6 rounded-lg transition-all w-full sm:w-auto"
              >
                Join WhatsApp Group <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            <div className="bg-white/5 border border-white/5 rounded-xl p-4 text-left text-xs text-muted-custom mb-6 space-y-1">
              <p className="text-white font-medium text-sm mb-1">What&apos;s Next?</p>
              <p>• Our tech leads will review your Resume and GitHub/Portfolio.</p>
              <p>• Shortlisted candidates will receive an email for the next round.</p>
              <p>• Keep an eye on your KIIT Email ID for updates.</p>
              <p className="pt-2 text-right text-gray-400 font-semibold">— Team KIIT Koding Club | Sumit Kumar (President)</p>
            </div>

            <button onClick={close} className="btn-secondary w-full py-2.5 rounded-lg">
              Close Window
            </button>
          </div>
        ) : (
          <div>
            {/* Header info */}
            <div className="mb-6 border-b border-white/10 pb-5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00f2fe]/10 text-[#00f2fe] text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Recruitment 2027 Cohort
              </div>
              <h2 className="text-2xl font-bold text-white tracking-wide">
                KIIT Coding Club Recruitment 2027 - 28
              </h2>
              <p className="text-xs text-muted-custom mt-1">
                K{'{dev}'} • President: <strong className="text-white font-semibold">Sumit Kumar</strong> • Decode Your Potential
              </p>

              {/* Recruitment Pitch */}
              <div className="mt-4 p-4 rounded-xl bg-[#0e1628] border border-cyan-500/20 text-xs text-gray-300 space-y-2">
                <h4 className="text-white font-semibold text-sm">Why Join the KIIT Coding Club?</h4>
                <p>
                  Joining the KIIT Coding Club isn&apos;t just about writing lines of code; it&apos;s about building the future with a community that shares your passion.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div>🚀 <strong>Collaborative Projects:</strong> AI &amp; Web3 real-world apps</div>
                  <div>⚡ <strong>Skill Up-gradation:</strong> Hands-on workshops (Next.js, AI)</div>
                  <div>🤝 <strong>Networking:</strong> Mentorship from tech giant alumni</div>
                  <div>🏆 <strong>Hackathons:</strong> Represent KIIT at national levels</div>
                </div>
              </div>
            </div>

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    Full Name <span className="text-[#00f2fe]">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    Roll No <span className="text-[#00f2fe]">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={form.rollNo}
                    onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
                    placeholder="e.g. 2305101"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>
              </div>

              {/* Department */}
              <div>
                <label className="text-xs font-medium text-gray-300 mb-1.5 block">
                  Department <span className="text-[#00f2fe]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DEPARTMENTS.map((dept) => (
                    <button
                      type="button"
                      key={dept}
                      onClick={() => setForm({ ...form, department: dept })}
                      className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all ${
                        form.department === dept
                          ? 'bg-[#00f2fe]/20 text-[#00f2fe] border-[#00f2fe]'
                          : 'bg-[#070b13] border-white/20 text-gray-300 hover:border-white/40'
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>
              </div>

              {/* Emails */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    KIIT Mail ID (@kiit.ac.in) <span className="text-[#00f2fe]">*</span>
                  </label>
                  <input
                    required
                    type="email"
                    value={form.kiitEmail}
                    onChange={(e) => setForm({ ...form, kiitEmail: e.target.value })}
                    placeholder="rollno@kiit.ac.in"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    Personal Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={form.personalEmail}
                    onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
                    placeholder="you@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>
              </div>

              {/* Phone & WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    Phone Number <span className="text-[#00f2fe]">*</span>
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    WhatsApp Number <span className="text-[#00f2fe]">*</span>
                  </label>
                  <input
                    required
                    type="tel"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="WhatsApp number"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>
              </div>

              {/* Positions Selection */}
              <div>
                <label className="text-xs font-medium text-gray-300 mb-1.5 block">
                  Available Positions (Select any one) <span className="text-[#00f2fe]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {POSITIONS.map((pos) => (
                    <button
                      type="button"
                      key={pos}
                      onClick={() => setForm({ ...form, position: pos })}
                      className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all ${
                        form.position === pos
                          ? 'bg-[#00f2fe]/25 text-[#00f2fe] border-[#00f2fe] shadow-[0_0_15px_rgba(0,242,254,0.3)] font-bold'
                          : 'bg-[#070b13] border-white/20 text-gray-300 hover:border-white/40'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              {/* Social / Portfolio Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    LinkedIn Profile URL <span className="text-[#00f2fe]">*</span>
                  </label>
                  <input
                    required
                    type="url"
                    value={form.linkedin}
                    onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    GitHub Profile URL (If have)
                  </label>
                  <input
                    type="url"
                    value={form.github}
                    onChange={(e) => setForm({ ...form, github: e.target.value })}
                    placeholder="https://github.com/username"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    Portfolio Link (If have)
                  </label>
                  <input
                    type="url"
                    value={form.portfolio}
                    onChange={(e) => setForm({ ...form, portfolio: e.target.value })}
                    placeholder="https://yourportfolio.dev"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-300 mb-1 block">
                    Resume Link (Google Drive / Notion)
                  </label>
                  <input
                    type="url"
                    value={form.resume}
                    onChange={(e) => setForm({ ...form, resume: e.target.value })}
                    placeholder="Link with view permission"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe]"
                  />
                </div>
              </div>

              {/* Why join */}
              <div>
                <label className="text-xs font-medium text-gray-300 mb-1 block">
                  Why do you want to join KIIT Coding Club? <span className="text-[#00f2fe]">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.whyJoin}
                  onChange={(e) => setForm({ ...form, whyJoin: e.target.value })}
                  placeholder="Tell us about your enthusiasm, what skills you bring, or what you wish to learn..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070b13] border border-white/20 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-[#00f2fe] focus:ring-1 focus:ring-[#00f2fe] resize-none"
                />
              </div>

              <div className="p-3 rounded-lg bg-[#070b13] border border-cyan-500/20 text-[11px] text-gray-400">
                ⚠️ Notice: Please register ONLY using your official KIIT Email ID. Ensure all information is correct. Incorrect details may lead to rejection. A confirmation email with the WhatsApp group link will be sent to your inbox upon submission.
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={close}
                  className="btn-secondary flex-1 py-2.5 text-sm rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary flex-1 py-2.5 text-sm rounded-lg flex items-center justify-center gap-2 font-semibold"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Submit Application
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
