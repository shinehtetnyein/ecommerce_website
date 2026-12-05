import { useEffect, useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';

export function ContactPage() {
  const { user, addToast } = useStore();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('Hardware & Configuration Inquiry');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (user) {
      if (!name) setName(user.name);
      if (!email) setEmail(user.email);
    }
  }, [user, name, email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, msg }),
      });
      setSent(true);
      setMsg('');
      addToast('Message sent to support', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#6366F1]">
            Support &amp; Consultations
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827]">
            Speak with a hardware specialist.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">
            Need fleet quotes for Latitude workstations, guidance on OLED color accuracy, or an update on your shipment? Send us a direct note.
          </p>

          <div className="mt-8 space-y-4 text-sm text-[#111827]">
            <p className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-[#6B7280]" />
              support@vanguardatelier.example
            </p>
            <p className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-[#6B7280]" />
              +1 (415) 555-0188
            </p>
            <p className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-[#6B7280]" />
              548 Market St, San Francisco, CA
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="rounded-2xl border border-[#111827]/8 bg-[#F9FAFB] p-8 text-center">
              <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-[#111827]" />
              <h2 className="font-display text-xl font-semibold text-[#111827]">
                Message Received
              </h2>
              <p className="mt-2 text-sm text-[#6B7280]">
                Our specialist team has logged your inquiry in the support queue and will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-6 rounded-lg bg-[#111827] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-[#111827]/8 bg-white p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]">
                  Message
                </label>
                <textarea
                  rows={5}
                  required
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-lg border border-[#111827]/12 px-3.5 py-2.5 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="rounded-lg bg-[#111827] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#1F2937] disabled:opacity-50"
              >
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
