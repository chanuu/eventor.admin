import type { Metadata } from 'next';
import AlbumEmbed from '@/components/AlbumEmbed';
import DownloadSoon from '@/components/DownloadSoon';
import DownloadButton from '@/components/DownloadButton';
import { GUIDES } from '@/lib/guides';
import Shot from '@/components/Shot';
import RetouchCompare from '@/components/RetouchCompare';
import SiteFooter from '@/components/SiteFooter';
import SiteNav from '@/components/SiteNav';
import { PLANS } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Eventor Studio Manager - album design and retouching for photographers',
  description:
    'A desktop app for Windows and macOS that designs wedding albums, retouches photos and makes thank you cards, ready for print or for your client to flip through.',
};

const SECTIONS: [string, string][] = [
  ['#albums', 'Albums'], ['#retouch', 'Retouch'], ['#cards', 'Cards'], ['#print', 'Print'], ['#digital-album', 'Digital album'], ['#pricing', 'Pricing'], ['#download', 'Download'], ['#faq', 'Questions'],
];

/** A sample album, shown live on the page. */
const ALBUM = 'https://clients.eventorcrm.com/album/dea18e7b5881475a82b3dc2be1c7686d';

const TICKER = [
  'Auto Build', 'Shuffle a page', 'Faces kept in frame', 'Magic skin', 'Lip colour on chosen faces',
  'Spot healing', 'Colour grading', 'Thank you cards', 'Cover designer', 'Live DPI check',
  '300 DPI JPG and PDF', 'Publish to your client', 'Works offline', 'Windows and macOS',
];

const FAQ = [
  {
    q: 'How much does it cost?',
    a: 'Studio Manager comes with every Eventor plan: Basic at Rs. 2,350 a month, Studio at Rs. 5,000, or Loyalty, which you pay with points from the digital albums you sell. Your first month is free, and when a plan ends the app asks you to renew before you design again. Your albums stay safe on your computer.',
  },
  {
    q: 'Which computers does it run on?',
    a: 'Windows and macOS. Install it on as many computers as your Eventor plan allows, and move it from one to another by removing the old one in the app.',
  },
  {
    q: 'Do I need an internet connection?',
    a: 'Only to sign in and to publish. After that it works offline for seven days at a time, so you can design on the road or at a venue.',
  },
  {
    q: 'Are my original photos changed?',
    a: 'Never. Retouching and colour are saved with the album and in new copies, and the files from your camera stay exactly as they were.',
  },
  {
    q: 'How do I get new layouts and features?',
    a: 'The app tells you when a new version is ready and updates itself with one click, with no reinstall. New layouts, text designs and tools arrive the same way.',
  },
  {
    q: 'Does it work with Eventor CRM?',
    a: 'Yes. Your client chooses their photos in the client portal, you design the album from that selection, and you publish the finished album back to them as a flip-through album with its cover and music.',
  },
  {
    q: 'What do I send to the print lab?',
    a: 'Print-ready JPG files and one PDF at the resolution your lab asks for, with bleed. Before exporting, the app checks for low-resolution photos, empty frames and photos used twice.',
  },
];

function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="sm-ticks">
      {items.map((i) => <li key={i}>{i}</li>)}
    </ul>
  );
}

function Window({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <figure className="sm-window">
      <figcaption className="sm-window-bar"><span /><span /><span />{title}</figcaption>
      {children}
    </figure>
  );
}

export default function StudioManagerPage() {
  return (
    <div className="sm">
      <SiteNav current="studio-manager" links={SECTIONS} dark />

      {/* ── HERO ── */}
      <header className="sm-hero">
        <div className="sm-hero-copy">
          <span className="sm-eyebrow">Eventor Studio Manager · Windows and macOS</span>
          <h1>Wedding albums, designed in a <em>minute</em>.</h1>
          <p>
            Lay out a whole album from a folder of photos, retouch faces, make the thank you cards,
            and send it all to print or to your client. One app, made for Sri Lankan studios.
          </p>
          <div className="sm-actions">
            <a href="/get-started" className="sm-primary cta-beat">Get started</a>
            <a href="#download" className="sm-secondary sm-download-cta">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" /></svg>
              Download
            </a>
          </div>
          <p className="sm-small">First month free · From Rs. 2,350 a month · <a href="#pricing">Plans</a> · Windows and Mac</p>
        </div>
        <div className="sm-hero-shot">
          <div className="sm-video sm-hero-video">
            <video
              src="/studio/studio-manager-film.mp4"
              poster="/studio/studio-manager-film-poster.webp"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="Eventor Studio Manager laying out a wedding album, retouching and making cards"
            />
          </div>
        </div>
      </header>

      {/* ── TICKER ── */}
      <div className="marquee sm-ticker" aria-label="What it does">
        <div className="marquee-track">
          {[0, 1].map((run) => (
            <div key={run} aria-hidden={run === 1} className="sm-ticker-run">
              {TICKER.map((t) => <span key={t}>{t}</span>)}
            </div>
          ))}
        </div>
      </div>

      {/* ── AUTO BUILD ── */}
      <section id="albums" className="sm-section">
        <div className="sm-split">
          <div>
            <span className="sm-kicker">Auto Build</span>
            <h2>A first draft of the whole album, in one click.</h2>
            <p>
              Choose the photos and the style. Auto Build puts them in the order they were taken,
              starts a new spread when the day moves on, and lays every spread out from hundreds of
              original layouts. No page is left blank.
            </p>
            <Ticks items={[
              'Keeps the story in order, from getting ready to the last dance',
              'Sets aside blurry and repeated shots for you to check',
              'Styles from full and busy to fine art with open paper',
              'Starts from your client\'s own selection in Eventor',
            ]} />
          </div>
          <Window title="Lead and small stack beside a full page">
            <Shot name="spread-3" alt="A spread with one large photo on the right page and a small stack on the left" />
          </Window>
        </div>
      </section>

      {/* ── SHUFFLE ── */}
      <section className="sm-section sm-tint">
        <div className="sm-split sm-flip">
          <div>
            <span className="sm-kicker">Shuffle</span>
            <h2>Not quite right? Shuffle it.</h2>
            <p>
              Every click tries another layout for the same photos and crops them around the faces,
              so nobody loses the top of their head. Happy with one page? Shuffle just the other.
            </p>
            <div className="sm-chips" aria-hidden>
              <span>L</span><span className="on">Both</span><span>R</span>
            </div>
            <Ticks items={[
              'Shuffle the left page, the right page or both',
              'Crops follow the faces in each photo',
              'Mirror a spread, or move anything by hand in the designer',
              'Undo any step',
            ]} />
          </div>
          <Window title="Full page with a tall and a square">
            <Shot name="spread-4" alt="A spread with a dancing bride on the left page and two photos on the right" />
          </Window>
        </div>
      </section>

      {/* ── RETOUCH ── */}
      <section id="retouch" className="sm-section">
        <div className="sm-center">
          <span className="sm-kicker">Magic Retouch</span>
          <h2>Retouching that keeps the person.</h2>
          <p>
            Magic skin smooths, brightens and evens every face at once. Eyes, brows and lips stay
            sharp, and each person keeps their own skin colour. Drag the line to compare.
          </p>
        </div>
        <Window title="Magic Retouch">
          <RetouchCompare alt="Magic Retouch in Eventor Studio Manager, with the Magic skin sliders" />
        </Window>
        <div className="sm-grid">
          {[
            ['Magic skin', 'Smooth, brighten and even tone, with the texture kept up to half strength.'],
            ['Makeup', 'Lip colour, blush, contour and highlight, only on the faces you choose.'],
            ['Healing and clone', 'Spots, stray hairs and marks gone with a brush.'],
            ['Colour', 'Auto colour, tone, a colour mixer, grading wheels and a white balance picker.'],
          ].map(([title, text]) => (
            <div key={title} className="sm-card"><h3>{title}</h3><p>{text}</p></div>
          ))}
        </div>
      </section>

      {/* ── CARDS ── */}
      <section id="cards" className="sm-section sm-tint">
        <div className="sm-split">
          <div>
            <span className="sm-kicker">Thank you cards</span>
            <h2>The thank you cards, from the same photos.</h2>
            <p>
              Pick a few photos and Eventor offers a card in every design that suits them, with the
              couple&rsquo;s names and date already in place. Change the words, then export for print.
            </p>
            <Ticks items={[
              'A design for every number of photos',
              'Names and dates filled in for you',
              'Print-ready at 300 DPI',
            ]} />
          </div>
          <div className="sm-video">
            <video src="/studio/thank-you-cards-loop.mp4" poster="/studio/thank-you-cards-loop-poster.webp" autoPlay muted loop playsInline preload="none" aria-label="Making a thank you card in Eventor Studio Manager" />
          </div>
        </div>
      </section>

      {/* ── PRINT AND PUBLISH ── */}
      <section id="print" className="sm-section">
        <div className="sm-split sm-flip">
          <div>
            <span className="sm-kicker">Print and publish</span>
            <h2>Ready for the lab. Ready for the client.</h2>
            <p>
              Every photo shows its print resolution as you work, so a soft photo is caught before
              it is printed. When the album is done, export it for the lab or send it to your client
              as an album they can flip through, with its cover and music.
            </p>
            <div className="sm-stats">
              <div><strong>DPI</strong><span>shown live on every photo</span></div>
              <div><strong>JPG + PDF</strong><span>print-ready, with bleed</span></div>
              <div><strong>Covers</strong><span>linen, leather, fabric or velvet</span></div>
              <div><strong>1 click</strong><span>to publish to your client</span></div>
            </div>
          </div>
          <Window title="Custom layout">
            <Shot name="spread-5" alt="A spread of three photos across both pages, with the print resolution shown on each" />
          </Window>
        </div>
      </section>

      {/* ── DIGITAL ALBUM ── */}
      <section id="digital-album" className="sm-section sm-tint">
        <div className="sm-center">
          <span className="sm-kicker">Eventor digital albums</span>
          <h2>Keep your memories close.</h2>
          <p>
            Every album you design can also live online. Your couple turns real pages on a phone,
            tablet or computer, with their cover and their song, and shares it with the people who
            could not be there. Try it: turn the pages below.
          </p>
        </div>
        <div className="sm-album-wide">
          <AlbumEmbed src={ALBUM} title="A sample Eventor digital album. Turn the pages to look through it." />
          <ul className="sm-album-points">
            <li><strong>Turns like a real album</strong><span>Pages curl as they turn, on any screen.</span></li>
            <li><strong>Their cover and their song</strong><span>The cover you designed, with music playing as they read.</span></li>
            <li><strong>Shared with one link</strong><span>Send it to family abroad. Nothing to install, no account.</span></li>
            <li><strong>Published from Studio Manager</strong><span>One click when the album is done.</span></li>
          </ul>
          <div className="sm-actions sm-album-actions">
            <a href={ALBUM} target="_blank" rel="noopener" className="sm-secondary">Open full screen ↗</a>
          </div>
        </div>
      </section>

      {/* ── MADE FOR PHOTOGRAPHERS ── */}
      <section className="sm-section sm-maker">
        <div className="sm-maker-row">
          <img
            src="/studio/photographer-1000.webp"
            srcSet="/studio/photographer-600.webp 600w, /studio/photographer-1000.webp 1000w"
            sizes="(max-width: 900px) 80vw, 420px"
            alt="A photographer in his studio, holding a camera"
            width={1000}
            height={1500}
            loading="lazy"
          />
          <div>
            <span className="sm-kicker">Made for photographers</span>
            <h2>Spend the evening with the photos, not the software.</h2>
            <p>
              Studio Manager does the slow parts: the first layout, the skin, the cards and the checks
              before print. The hours go into the choices only you can make.
            </p>
            <p>
              It is built with studios in Sri Lanka, and it keeps getting better: when a new version
              is ready, the app offers it and updates itself, with new layouts, text designs and
              tools included.
            </p>
            <div className="sm-actions">
              <a href="/get-started" className="sm-primary">Get started</a>
              <a href="/crm" className="sm-secondary">See Eventor CRM</a>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section id="pricing" className="sm-section">
        <div className="sm-center">
          <span className="sm-kicker">Pricing</span>
          <h2>Studio Manager comes with every plan.</h2>
          <p>Your first month is free. After that, pay monthly in LKR, or pay with the digital albums you sell.</p>
        </div>
        <div className="smp-grid">
          {PLANS.map((p) => (
            <div key={p.name} className={`smp-card${p.dark ? ' featured' : ''}`}>
              <span className="smp-name">{p.name}</span>
              <div className="smp-price"><strong>{p.price}</strong><span>/ month</span></div>
              <p className="smp-desc">{p.desc}</p>
              <ul className="sm-ticks smp-ticks">
                {p.features.map((f) => <li key={f}>{f}</li>)}
              </ul>
              <a href={`/get-started?plan=${p.name.toLowerCase()}`} className={p.dark ? 'sm-primary smp-cta' : 'sm-secondary smp-cta'}>{p.cta}</a>
            </div>
          ))}
        </div>
        <div className="smp-loyalty">
          <strong>How Loyalty points work</strong>
          <p>
            Each digital album you publish to a client earns <b>10 points</b>, once per album. A month
            of Loyalty uses 10, so one album a month keeps you going and <b>12 albums cover a year</b>.
            If a month starts without enough points, you get <b>one extra month</b> to reach 20.
          </p>
        </div>
      </section>

      {/* ── DOWNLOAD ── */}
      <section id="download" className="sm-section">
        <div className="sm-center">
          <span className="sm-kicker">Download</span>
          <h2>Install Studio Manager.</h2>
          <p>
            Free to download. Sign in with your Eventor account to start designing. New versions
            arrive inside the app, so you only install it once.
          </p>
        </div>
        <DownloadSoon />
        <div className="dl-grid">
          <div className="dl-card">
            <div className="dl-head">
              <span className="dl-icon" aria-hidden>
                <svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M3 5.1 10.4 4v7.2H3zm8.4-1.2L21 2.5v8.7h-9.6zM3 12.8h7.4V20L3 18.9zm8.4 0H21v8.7l-9.6-1.4z" /></svg>
              </span>
              <div>
                <h3>Windows</h3>
                <p>Windows 10 or 11, 64-bit</p>
              </div>
            </div>
            <DownloadButton href="/download/windows" className="sm-primary dl-button">Download for Windows</DownloadButton>
            <div className="dl-note">
              <strong>You may see a security warning.</strong> The app is not code-signed yet, so
              Windows SmartScreen may say it is from an unknown publisher. Choose{' '}
              <b>More info</b>, then <b>Run anyway</b>.
            </div>
          </div>

          <div className="dl-card">
            <div className="dl-head">
              <span className="dl-icon" aria-hidden>
                <svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 4.9c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.2.1 2.3-.6 3-1.5z" /></svg>
              </span>
              <div>
                <h3>Mac</h3>
                <p>macOS 11 or later, Apple Silicon and Intel</p>
              </div>
            </div>
            <DownloadButton href="/download/mac" className="sm-primary dl-button">Download for Mac</DownloadButton>
            <div className="dl-note">
              <strong>You may see a security warning.</strong> The app is not signed by Apple yet,
              so macOS may say it cannot check it. Open <b>System Settings</b>, then{' '}
              <b>Privacy &amp; Security</b>, and choose <b>Open Anyway</b> next to Eventor Studio Manager.
            </div>
          </div>
        </div>
        <p className="dl-foot">
          The warning is only about the missing signature. The installer comes straight from Eventor,
          and signed versions are on the way.
        </p>
        <p className="dl-foot dl-guide">
          The getting-started guide downloads with the app. If it did not, get it here:{' '}
          <a href={GUIDES.en.href} download={GUIDES.en.file}>English</a> ·{' '}
          <a href={GUIDES.si.href} download={GUIDES.si.file} lang="si">සිංහල</a> (PDF)
        </p>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="sm-section sm-tint">
        <div className="sm-faq">
          <h2>Questions</h2>
          {FAQ.map((f) => (
            <details key={f.q} className="faq sm-faq-item">
              <summary>
                {f.q}
                <span className="faq-mark" aria-hidden><span className="bar" /><span className="bar v" /></span>
              </summary>
              <p className="faq-answer">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CLOSING ── */}
      <section className="sm-section">
        <div className="sm-closing">
          <h2>Your next album could be finished tonight.</h2>
          <p>Sign up for Eventor, choose the plan with Studio Manager, and install it on your computer.</p>
          <div className="sm-actions">
            <a href="/get-started" className="sm-light">Get started</a>
            <a href="#download" className="sm-ghost">Download</a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
