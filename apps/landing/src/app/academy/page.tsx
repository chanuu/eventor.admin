import type { Metadata } from 'next';
import AcademyLibrary from '@/components/AcademyLibrary';
import SiteFooter from '@/components/SiteFooter';
import SiteNav from '@/components/SiteNav';
import { GUIDES } from '@/lib/academy';
import { GUIDES as PDF } from '@/lib/guides';

export const metadata: Metadata = {
  title: 'Eventor Academy - video guides for Studio Manager and CRM',
  description:
    'Short video guides for every Eventor feature: installing Studio Manager, designing albums, retouching, thank you cards, printing, bookings, payments and proofing.',
};

const SECTIONS: [string, string][] = [
  ['#studio-manager-guides', 'Studio Manager'], ['#crm-guides', 'CRM'], ['#help', 'Help'],
];

export default function AcademyPage() {
  return (
    <div className="sm ac">
      <SiteNav current="academy" links={SECTIONS} dark />

      <header className="ac-hero">
        <span className="sm-eyebrow">Eventor Academy</span>
        <h1>Learn Eventor, <em>one feature at a time</em>.</h1>
        <p>
          Short video guides for everything in Studio Manager and the CRM, from installing the app to
          sending the album to print. Watch the one you need, then get back to work.
        </p>
        <div className="ac-hero-stats">
          <span><b>{GUIDES.filter((g) => g.video || g.youtube).length}</b> video guides</span>
          <span><b>2</b> products</span>
        </div>
      </header>

      <AcademyLibrary />

      <section id="help" className="ac-help">
        <div>
          <h2>Prefer to read?</h2>
          <p>The getting-started guide covers installing, signing in and your first album, step by step, with pictures.</p>
        </div>
        <div className="sm-actions">
          <a href={PDF.en.href} download={PDF.en.file} className="sm-primary">Getting started (PDF)</a>
          <a href={PDF.si.href} download={PDF.si.file} className="sm-secondary">සිංහල (PDF)</a>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
