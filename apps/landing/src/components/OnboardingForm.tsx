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
  const [touched, setTouched] = useState(false);

  const slug = studio.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const ready = studio.trim().length > 1 && name.trim().length > 1 && emailLooksValid;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!ready) return;

    const params = new URLSearchParams({
      studio: studio.trim(),
      name: name.trim(),
      email: email.trim(),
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

/** The look lives in globals.css (`.gs-field input`). */
const input: React.CSSProperties = {};
