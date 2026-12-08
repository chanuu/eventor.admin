'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { GUIDES, PRODUCTS, type Guide } from '@/lib/academy';

const PRODUCT_LABEL: Record<Guide['product'], string> = { 'studio-manager': 'Studio Manager', crm: 'CRM' };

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
      setOpen(g?.video ? g : null);
      if (g && !g.video) document.getElementById(g.slug)?.scrollIntoView({ block: 'center' });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const play = (g: Guide) => {
    if (!g.video) return;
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
        const ready = guides.filter((g) => g.video).length;
        return (
          <section key={p.key} id={`${p.key}-guides`} className="ac-section">
            <div className="ac-section-head">
              <div>
                <h2>{p.title}</h2>
                <p>{p.lead}</p>
              </div>
              <span className="ac-count">
                {guides.length} guides{ready > 0 && ready < guides.length ? ` · ${ready} ready` : ''}
              </span>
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
  const ready = !!g.video;
  const Tag = ready ? 'button' : 'div';
  return (
    <article id={g.slug} className={`ac-card ${ready ? 'ready' : 'soon'}`}>
      <Tag
        className="ac-thumb"
        {...(ready ? { type: 'button' as const, onClick: () => onPlay(g), 'aria-label': `Play: ${g.title}` } : {})}
      >
        <img src={g.cover} alt="" loading="lazy" style={{ objectPosition: g.focus ?? 'center' }} />
        <span className="ac-shade" />
        <span className="ac-chip">{PRODUCT_LABEL[g.product]} · {String(n).padStart(2, '0')}</span>
        <span className="ac-thumb-title" role="heading" aria-level={3}>{g.title}</span>
        {ready ? (
          <>
            <span className="ac-play" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            {g.duration && <span className="ac-time">{g.duration}</span>}
          </>
        ) : (
          <span className="ac-time ac-soon">Coming soon</span>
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
        <video key={g.slug} src={g.video} poster={g.cover} controls autoPlay playsInline preload="metadata" />
        <p>{g.blurb}</p>
      </div>
    </div>
  );
}
