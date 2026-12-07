'use client';

import { useState } from 'react';

/**
 * Studio onboarding.
 *
 * Details are collected here, then handed to the admin app to create the
 * account. Account creation needs the Supabase service role key, which lives
 * only on the admin deployment — copying it into this public marketing site
 * would widen the blast radius for no benefit.
 */
export default function OnboardingForm({ adminUrl, plan }: { adminUrl: string; plan: string }) {
  const [studio, setStudio] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [touched, setTouched] = useState(false);

  const slug = studio.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const phoneLooksValid = phoneOk(phone);
  const ready = studio.trim().length > 1 && name.trim().length > 1 && emailLooksValid && phoneLooksValid;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!ready) return;

    const params = new URLSearchParams({
      studio: studio.trim(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      plan,
    });
    window.location.href = `${adminUrl.replace(/\/$/, '')}/signup?${params}`;
  }

  return (
    <div className="gs-form">
      <h2>Create your studio</h2>
      <p className="gs-form-lead">Tell us about your studio. You will choose a password on the next step.</p>

      <form onSubmit={handleSubmit}>
        <Field label="Studio name" hint={slug ? `Your portal will live at /${slug}` : undefined}>
          <input
            value={studio}
            onChange={(e) => setStudio(e.target.value)}
            placeholder="Eventor Studio"
            style={input}
            autoFocus
          />
        </Field>

        <Field label="Your name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Saman Perera" style={input} />
        </Field>

        <Field
          label="Work email"
          hint={touched && email && !emailLooksValid ? 'Check this email address.' : undefined}
          hintError={touched && !!email && !emailLooksValid}
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="saman@example.com"
            style={input}
            autoComplete="email"
          />
        </Field>

        <Field
          label="Mobile number"
          hint={touched && phone && !phoneLooksValid ? 'Check this number, for example 077 123 4567.' : 'For WhatsApp help while you set up.'}
          hintError={touched && !!phone && !phoneLooksValid}
        >
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="077 123 4567"
            style={input}
            autoComplete="tel"
            inputMode="tel"
          />
        </Field>

        <button type="submit" disabled={!ready} className="gs-submit">
          Continue with the {plan} plan
        </button>

        <p className="gs-fine">
          By continuing you agree to our terms and privacy policy. We will never contact your clients
          without your say-so.
        </p>
      </form>
    </div>
  );
}

function Field({ label, hint, hintError, children }: {
  label: string;
  hint?: string;
  hintError?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="gs-field">
      <span>{label}</span>
      {children}
      {hint && <small className={hintError ? 'err' : ''}>{hint}</small>}
    </label>
  );
}

/** A Sri Lankan mobile (077 123 4567, 77…, +94…) or any number with its + country code. */
function phoneOk(raw: string) {
  const v = raw.trim();
  const d = v.replace(/\D/g, '');
  if (v.startsWith('+')) return d.length >= 8 && d.length <= 15;
  return /^0\d{9}$/.test(d) || /^7\d{8}$/.test(d) || /^94\d{9}$/.test(d);
}

/** The look lives in globals.css (`.gs-field input`). */
const input: React.CSSProperties = {};
