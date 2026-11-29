import { Suspense } from 'react';
import Link from 'next/link';
import OnboardingForm from '@/components/OnboardingForm';
import SiteFooter from '@/components/SiteFooter';
import SiteNav from '@/components/SiteNav';
import { PLANS } from '@/lib/content';

export const metadata = {
  title: 'Get started with Eventor',
  description: 'Create your studio on Eventor and send your first client portal today.',
};

export default function GetStartedPage({
  searchParams,
}: {
  searchParams: { plan?: string };
}) {
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL ?? 'https://app.eventorcrm.com';
  const selected = PLANS.find((p) => p.name.toLowerCase() === (searchParams.plan ?? '').toLowerCase())
    ?? PLANS[0];

  return (
    <div className="gs">
      <SiteNav current="crm" />

      <div className="gs-row">
        {/* Left: what they're signing up for */}
        <div className="gs-copy">
          <span className="home-eyebrow">Start your studio</span>
          <h1>Set up Eventor in a couple of <em>minutes</em>.</h1>
          <p className="gs-lead">
            You get your own studio workspace, a branded client portal, Studio Manager and your first
            month free. No card needed to start, and add billing when you are ready.
          </p>

          <div className="gs-plan">
            <span className="home-tag">{selected.name} plan</span>
            <div className="gs-price">
              <strong>{selected.price}</strong>
              <span>/ month after the trial</span>
            </div>
            <ul className="gs-ticks">
              {selected.features.map((f) => <li key={f}>{f}</li>)}
            </ul>
            <Link href="/crm#pricing" className="home-go">Compare plans →</Link>
          </div>

          <ul className="gs-ticks gs-promises">
            {[
              'Your studio, staff and roles, set up automatically',
              'Client portal ready to send on day one',
              'Cancel any time, and export your data whenever you like',
            ].map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>

        {/* Right: the form */}
        <Suspense fallback={null}>
          <OnboardingForm adminUrl={adminUrl} plan={selected.name} />
        </Suspense>
      </div>

      <SiteFooter />
    </div>
  );
}
