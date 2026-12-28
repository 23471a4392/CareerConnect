import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { submitContactInquiry } from '../../services/settingsService';

export const ContactPage: React.FC = () => {
  const { db, toast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      submitContactInquiry({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      toast('success', 'Inquiry sent', 'Saved locally and delivered to Admin notifications.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-widest text-terracotta">Contact</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold mt-1">Get in Touch</h1>
        <p className="text-sm text-charcoal-600 dark:text-[#C0C8C3] mt-1.5 max-w-xl">
          Questions about campus recruitment partnerships, job listings, or account support? Send a
          message directly to the CareerConnect administrator.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-5 space-y-4">
          {[
            { icon: <Mail className="w-4 h-4 text-emeraldBrand" />, label: 'Support Email', val: db.settings.supportEmail },
            { icon: <Phone className="w-4 h-4 text-emeraldBrand" />, label: 'Desk Hours', val: 'Mon – Fri · 9:30 AM – 6:30 PM IST' },
            { icon: <MapPin className="w-4 h-4 text-emeraldBrand" />, label: 'Office', val: 'Indiranagar, Bengaluru, Karnataka' },
          ].map((c) => (
            <div key={c.label} className="cc-card p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-emeraldBrand-50 dark:bg-emeraldBrand/20 flex items-center justify-center shrink-0">
                {c.icon}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-[#98A49D]">
                  {c.label}
                </p>
                <p className="text-sm font-semibold mt-0.5">{c.val}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="md:col-span-7 cc-card p-6">
          {sent ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emeraldBrand mx-auto" />
              <h2 className="text-lg font-extrabold">Message Received</h2>
              <p className="text-xs text-charcoal-600 dark:text-[#B5BFB9] max-w-sm mx-auto">
                Your inquiry has been stored locally and dispatched to the Administrator
                Notification Center (no external email is sent in local demo mode).
              </p>
              <button type="button" onClick={() => setSent(false)} className="cc-btn-secondary">
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-[#F8EAE9] border border-[#E8C8C6] text-xs font-semibold text-[#8F302B]">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="c-name" className="cc-label">Your Name *</label>
                  <input id="c-name" className="cc-input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <label htmlFor="c-email" className="cc-label">Email Address *</label>
                  <input id="c-email" type="email" className="cc-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>
              <div>
                <label htmlFor="c-subject" className="cc-label">Subject *</label>
                <input id="c-subject" className="cc-input" value={subject} onChange={(e) => setSubject(e.target.value)} required />
              </div>
              <div>
                <label htmlFor="c-msg" className="cc-label">Message *</label>
                <textarea id="c-msg" rows={4} className="cc-input" value={message} onChange={(e) => setMessage(e.target.value)} required />
              </div>
              <button type="submit" className="cc-btn-primary">
                <Send className="w-4 h-4" />
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
