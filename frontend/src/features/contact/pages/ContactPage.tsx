import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextArea, TextInput } from '../../../components/common/AppInput';
import { useStore } from '../../../hooks/useStore';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { focusFirstInvalidControl, isValidEmailFormat } from '../../../utils/validation';

export function ContactPage() {
  useDocumentTitle('Contact Support');
  const { user, addToast } = useStore();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('Hardware & Configuration Inquiry');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (user) {
      if (!name) setName(user.name);
      if (!email) setEmail(user.email);
    }
  }, [user, name, email]);

  const rawErrors = {
    name: name.trim().length < 2 ? 'Enter your name (at least 2 characters).' : '',
    email: !isValidEmailFormat(email)
      ? 'Enter an email address in the format you@example.com.'
      : '',
    subject: subject.trim().length < 3 ? 'Enter a subject for your inquiry.' : '',
    msg: msg.trim().length < 10 ? 'Please write a message of at least 10 characters.' : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitAttempted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitAttempted(true);

    if (rawErrors.name || rawErrors.email || rawErrors.subject || rawErrors.msg) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }

    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          msg: msg.trim(),
        }),
      });
      setSent(true);
      setMsg('');
      setTouched({});
      setSubmitAttempted(false);
      addToast('Message sent to support', 'success');
    } catch (err) {
      const text = err instanceof Error ? err.message : 'Unable to send message';
      setSubmitError(text);
      addToast(text, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-text)]">
            Support &amp; Consultations
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
            Speak with a hardware specialist.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
            Need fleet quotes for Latitude workstations, guidance on OLED color accuracy, or an update on your shipment? Send us a direct note.
          </p>

          <div className="mt-8 space-y-4 text-sm text-[var(--text-main)]">
            <p className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              support@vanguardatelier.example
            </p>
            <p className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              +1 (415) 555-0188
            </p>
            <p className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              548 Market St, San Francisco, CA
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-8 text-center">
              <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-[var(--success-text)]" aria-hidden="true" />
              <h2 className="font-display text-xl font-semibold text-[var(--text-main)]">
                Message Received
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Our specialist team has logged your inquiry in the support queue and will reply shortly.
              </p>
              <Button type="button" onClick={() => setSent(false)} className="mt-6">
                Send Another Message
              </Button>
            </div>
          ) : (
            <form
              ref={formRef}
              noValidate
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8"
            >
              <p className="text-xs text-[var(--text-muted)]">Fields marked * are required.</p>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-xs font-medium text-[var(--danger-text)]"
                >
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Your Name" required error={getError('name')}>
                  {(props) => (
                    <TextInput
                      {...props}
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                    />
                  )}
                </FormField>

                <FormField label="Email Address" required error={getError('email')}>
                  {(props) => (
                    <TextInput
                      {...props}
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                    />
                  )}
                </FormField>
              </div>

              <FormField label="Subject" required error={getError('subject')}>
                {(props) => (
                  <TextInput
                    {...props}
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    onBlur={() => setTouched((p) => ({ ...p, subject: true }))}
                  />
                )}
              </FormField>

              <FormField
                label="Message"
                hint="Minimum 10 characters."
                required
                error={getError('msg')}
              >
                {(props) => (
                  <TextArea
                    {...props}
                    rows={5}
                    value={msg}
                    onChange={(e) => setMsg(e.target.value)}
                    onBlur={() => setTouched((p) => ({ ...p, msg: true }))}
                    placeholder="How can we help?"
                  />
                )}
              </FormField>

              <Button type="submit" loading={sending}>
                {sending ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
