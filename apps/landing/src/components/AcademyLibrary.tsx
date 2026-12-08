'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { GUIDES, PRODUCTS, type Guide } from '@/lib/academy';

const PRODUCT_LABEL: Record<Guide['product'], string> = { 'studio-manager': 'Studio Manager', crm: 'CRM' };

const playable = (g: Guide) => !!(g.video || g.youtube);

/**
 * YouTube's privacy-enhanced player, started as soon as it opens, so the viewer goes
 * straight from our cover into the video without YouTube's own title screen.
 * rel=0 keeps suggestions at the end to this channel's videos.
 */
const youtubeSrc = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1&color=white&iv_load_policy=3`;

/**
 * The Academy's cards and its player. A card with a video opens it over the page; the
 * address gets the guide's #slug, so a link to one video can be sent on WhatsApp.
 */
export default function AcademyLibrary() {
  const [open, setOpen] = useState<Guide | null>(null);

  // Open the guide named in the address, and follow back/forward.
  useEffect(() => {
    const sync = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      const g = GUIDES.find((x) => x.slug === slug);
      setOpen(g && playable(g) ? g : null);
      if (g && !playable(g)) document.getElementById(g.slug)?.scrollIntoView({ block: 'center' });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const play = (g: Guide) => {
    if (!playable(g)) return;
    history.pushState(null, '', `#${g.slug}`);
    setOpen(g);
  };

  const close = useCallback(() => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setOpen(null);
  }, []);

  return (
    <>
      {PRODUCTS.map((p) => {
        const guides = GUIDES.filter((g) => g.product === p.key);
        const ready = guides.filter(playable).length;
        return (
          <section key={p.key} id={`${p.key}-guides`} className="ac-section">
            <div className="ac-section-head">
              <div>
                <h2>{p.title}</h2>
                <p>{p.lead}</p>
              </div>
              {ready > 0 && (
                <span className="ac-count">
                  {ready} {ready === 1 ? 'video' : 'videos'}
                </span>
              )}
            </div>
            <div className="ac-grid">
              {guides.map((g, i) => <Card key={g.slug} guide={g} n={i + 1} onPlay={play} />)}
            </div>
          </section>
        );
      })}

      {open && <Player guide={open} onClose={close} />}
    </>
  );
}

function Card({ guide: g, n, onPlay }: { guide: Guide; n: number; onPlay: (g: Guide) => void }) {
  const ready = playable(g);
  const Tag = ready ? 'button' : 'div';
  return (
    <article id={g.slug} className={`ac-card ${ready ? 'ready' : 'soon'}${g.designed ? ' designed' : ''}`}>
      <Tag
        className="ac-thumb"
        {...(ready ? { type: 'button' as const, onClick: () => onPlay(g), 'aria-label': `Play: ${g.title}` } : {})}
      >
        <img src={g.cover} alt="" loading="lazy" style={{ objectPosition: g.focus ?? 'center' }} />
        {g.designed ? (
          // The cover already carries the title, number and length.
          <span className="ac-visually-hidden" role="heading" aria-level={3}>{g.title}</span>
        ) : (
          <>
            <span className="ac-shade" />
            <span className="ac-chip">{PRODUCT_LABEL[g.product]} · {String(n).padStart(2, '0')}</span>
            <span className="ac-thumb-title" role="heading" aria-level={3}>{g.title}</span>
          </>
        )}
        {/* A guide without its video yet is shown in grey, with nothing to press. */}
        {ready && (
          <>
            <span className="ac-play" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            {g.duration && !g.designed && <span className="ac-time">{g.duration}</span>}
          </>
        )}
      </Tag>
      <div className="ac-body">
        <p>{g.blurb}</p>
      </div>
    </article>
  );
}

function Player({ guide: g, onClose }: { guide: Guide; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="ac-modal" role="dialog" aria-modal="true" aria-label={g.title} onClick={onClose}>
      <div className="ac-modal-box" ref={dialog} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <div className="ac-modal-head">
          <div>
            <span className="ac-modal-kicker">{PRODUCT_LABEL[g.product]}</span>
            <h2>{g.title}</h2>
          </div>
          <button type="button" className="ac-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {g.youtube ? (
          <iframe
            key={g.slug}
            className="ac-yt"
            src={youtubeSrc(g.youtube)}
            title={g.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <video key={g.slug} src={g.video} poster={g.cover} controls autoPlay playsInline preload="metadata" />
        )}
        <p>{g.blurb}</p>
      </div>
    </div>
  );
}
