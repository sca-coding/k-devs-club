'use client';

import { useState } from 'react';
import { toast } from 'sonner';

export function Contact() {
  const [waModal, setWaModal] = useState(false);
  const [emailModal, setEmailModal] = useState(false);

  const [waForm, setWaForm] = useState({
    fullName: '',
    rollNumber: '',
    department: '',
    section: '',
    mobile: '',
    email: '',
    queryMessage: '',
  });

  const [emailForm, setEmailForm] = useState({
    fullName: '',
    rollNumber: '',
    department: '',
    section: '',
    mobile: '',
    email: '',
    queryMessage: '',
  });

  function validateKiit(email: string) {
    return email.trim().toLowerCase().endsWith('@kiit.ac.in');
  }

  function submitWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    if (!validateKiit(waForm.email)) {
      toast.error('Use KIIT email (@kiit.ac.in) ❌');
      return;
    }
    if (!/^\d{10,15}$/.test(waForm.mobile.replace(/\D/g, ''))) {
      toast.error('Invalid mobile number ❌');
      return;
    }

    const message = `Hello K{devs} Team,

*Student Details:*
- Name: ${waForm.fullName}
- Roll Number: ${waForm.rollNumber}
- Department: ${waForm.department}
- Section: ${waForm.section}
- Mobile: ${waForm.mobile}
- KIIT Email: ${waForm.email}

*Query:*
${waForm.queryMessage}`;

    window.open(`https://wa.me/917366006363?text=${encodeURIComponent(message)}`, '_blank');
    setWaModal(false);
    setWaForm({ fullName: '', rollNumber: '', department: '', section: '', mobile: '', email: '', queryMessage: '' });
    toast.success('Redirecting to WhatsApp...');
  }

  function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!validateKiit(emailForm.email)) {
      toast.error('Use KIIT email (@kiit.ac.in) ❌');
      return;
    }

    const subject = `K{devs} Query - ${emailForm.rollNumber}`;
    const body = `Hello K{devs} Team,

Student Details:
- Name: ${emailForm.fullName}
- Roll Number: ${emailForm.rollNumber}
- Department: ${emailForm.department}
- Section: ${emailForm.section}
- Mobile: ${emailForm.mobile}
- KIIT Email: ${emailForm.email}

Query:
${emailForm.queryMessage}`;

    window.location.href = `mailto:coding.fca@kiit.ac.in?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setEmailModal(false);
    setEmailForm({ fullName: '', rollNumber: '', department: '', section: '', mobile: '', email: '', queryMessage: '' });
    toast.success('Opening email client...');
  }

  return (
    <section id="contact" className="contact">
      <div className="container">
        <h2 className="section-title">Contact &amp; <span>Support</span></h2>
        <p className="section-subtitle">Get in touch with the K{'{devs}'} team for queries and support</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-12 mt-6">
          <div className="flex flex-col items-center text-center p-2 sm:p-4">
            <div className="contact-icon-circle whatsapp-circle shadow-[0_0_25px_rgba(37,211,102,0.4)] animate-bounce duration-1000">
              <i className="fab fa-whatsapp"></i>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">WhatsApp Query</h3>
            <p className="text-muted-custom text-sm mb-6 max-w-sm">
              Fill a quick form with your details and query. We&apos;ll redirect you to WhatsApp with all information pre-filled for easy communication.
            </p>
            <button
              id="whatsappBtn"
              onClick={() => setWaModal(true)}
              className="w-full sm:w-auto min-w-[220px] py-3.5 px-6 rounded-xl font-bold text-black bg-[#25d366] hover:bg-[#20ba59] shadow-[0_0_25px_rgba(37,211,102,0.5)] hover:shadow-[0_0_35px_rgba(37,211,102,0.8)] hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fab fa-whatsapp text-lg"></i> WhatsApp Query
            </button>
          </div>

          <div className="flex flex-col items-center text-center p-2 sm:p-4">
            <div className="contact-icon-circle email-circle shadow-[0_0_25px_rgba(231,76,60,0.4)] animate-bounce duration-1000">
              <i className="fas fa-envelope"></i>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Email Query</h3>
            <p className="text-muted-custom text-sm mb-6 max-w-sm">
              For detailed queries, use our email form. We&apos;ll respond to your KIIT email within 24 hours.
            </p>
            <button
              id="emailQueryBtn"
              onClick={() => setEmailModal(true)}
              className="w-full sm:w-auto min-w-[220px] py-3.5 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-[#e74c3c] to-[#c0392b] hover:from-[#d63031] hover:to-[#a8251e] shadow-[0_0_25px_rgba(231,76,60,0.5)] hover:shadow-[0_0_35px_rgba(231,76,60,0.8)] hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <i className="fas fa-envelope text-lg"></i> Send Email Query
            </button>
          </div>
        </div>
      </div>

      {/* WhatsApp Modal */}
      {waModal && (
        <div id="whatsappModal" className="modal block" onClick={() => setWaModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header whatsapp-header">
              <h2><i className="fab fa-whatsapp"></i> WhatsApp Query Form</h2>
              <button className="close-modal" onClick={() => setWaModal(false)}>&times;</button>
            </div>
            <div className="modal-body text-left">
              <p className="modal-subtitle">Fill this form and we&apos;ll redirect you to WhatsApp with all your query details</p>
              <form onSubmit={submitWhatsApp} id="whatsappForm">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="wpFullName">Full Name *</label>
                    <input type="text" id="wpFullName" required value={waForm.fullName} onChange={(e) => setWaForm({ ...waForm, fullName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="wpRollNumber">Roll Number *</label>
                    <input type="text" id="wpRollNumber" required value={waForm.rollNumber} onChange={(e) => setWaForm({ ...waForm, rollNumber: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="wpDepartment">Department *</label>
                    <select id="wpDepartment" required value={waForm.department} onChange={(e) => setWaForm({ ...waForm, department: e.target.value })}>
                      <option value="">Select Department</option>
                      <option value="MCA">Master in Computer Application</option>
                      <option value="BCA">Bachelor in Computer Application</option>
                      <option value="Msc">Master in Computer Science</option>
                      <option value="Bsc">Bachelor in Computer Science</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="wpSection">Section *</label>
                    <input type="text" id="wpSection" required value={waForm.section} onChange={(e) => setWaForm({ ...waForm, section: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="wpMobile">WhatsApp Number *</label>
                    <input type="tel" id="wpMobile" required placeholder="Include country code (e.g., 91XXXXXXXXXX)" value={waForm.mobile} onChange={(e) => setWaForm({ ...waForm, mobile: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="wpEmail">KIIT Email ID *</label>
                    <input type="email" id="wpEmail" required value={waForm.email} onChange={(e) => setWaForm({ ...waForm, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="wpQueryMessage">Query Message *</label>
                  <textarea id="wpQueryMessage" rows={4} required placeholder="Describe your query in detail..." value={waForm.queryMessage} onChange={(e) => setWaForm({ ...waForm, queryMessage: e.target.value })}></textarea>
                </div>
                <div className="form-footer">
                  <button type="submit" className="btn btn-whatsapp-contact">
                    <i className="fab fa-whatsapp"></i> Continue to WhatsApp
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setWaModal(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {emailModal && (
        <div id="emailModal" className="modal block" onClick={() => setEmailModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header email-header">
              <h2><i className="fas fa-envelope"></i> Email Query Form</h2>
              <button className="close-modal" onClick={() => setEmailModal(false)}>&times;</button>
            </div>
            <div className="modal-body text-left">
              <p className="modal-subtitle">Fill this form to send an email query to the K{'{devs}'} team</p>
              <form onSubmit={submitEmail} id="emailForm">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="fullName">Full Name *</label>
                    <input type="text" id="fullName" required value={emailForm.fullName} onChange={(e) => setEmailForm({ ...emailForm, fullName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="rollNumber">Roll Number *</label>
                    <input type="text" id="rollNumber" required value={emailForm.rollNumber} onChange={(e) => setEmailForm({ ...emailForm, rollNumber: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="department">Department *</label>
                    <select id="department" required value={emailForm.department} onChange={(e) => setEmailForm({ ...emailForm, department: e.target.value })}>
                      <option value="">Select Department</option>
                      <option value="MCA">Master in Computer Application</option>
                      <option value="BCA">Bachelor in Computer Application</option>
                      <option value="Msc">Master in Computer Science</option>
                      <option value="Bsc">Bachelor in Computer Science</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="section">Section *</label>
                    <input type="text" id="section" required value={emailForm.section} onChange={(e) => setEmailForm({ ...emailForm, section: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="mobile">Mobile Number *</label>
                    <input type="tel" id="mobile" required value={emailForm.mobile} onChange={(e) => setEmailForm({ ...emailForm, mobile: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="email">KIIT Email ID *</label>
                    <input type="email" id="email" required value={emailForm.email} onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="queryMessage">Query Message *</label>
                  <textarea id="queryMessage" rows={5} required value={emailForm.queryMessage} onChange={(e) => setEmailForm({ ...emailForm, queryMessage: e.target.value })}></textarea>
                </div>
                <div className="form-footer">
                  <button type="submit" className="btn btn-primary">
                    <i className="fas fa-paper-plane"></i> Send Email Query
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setEmailModal(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
