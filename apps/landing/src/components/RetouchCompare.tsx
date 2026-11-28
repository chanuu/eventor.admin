'use client';

import { useCallback, useRef, useState } from 'react';
import Shot from './Shot';

/**
 * The Magic Retouch screenshot with a live before and after over its photo.
 *
 * The app's screen stays exactly as captured. Only the photo area, measured from the
 * 1600 by 824 screenshot (x 239 to 1108, y 57 to 775), is covered by the two photos,
 * and visitors drag the line to compare them, as in the app itself.
 */
const AREA = { left: 239 / 1600, top: 57 / 824, width: 869 / 1600, height: 718 / 824 };
const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

export default function RetouchCompare({ alt }: { alt: string }) {
  const [split, setSplit] = useState(50);
  const [moved, setMoved] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const moveTo = useCallback((clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    setSplit(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
    setMoved(true);
  }, []);

  const photo = (name: string) => ({
    src: `/studio/retouch-${name}-1100.webp`,
    srcSet: `/studio/retouch-${name}-640.webp 640w, /studio/retouch-${name}-1100.webp 1100w`,
    sizes: '(max-width: 900px) 55vw, 660px',
  });

  return (
    <div className="rc">
      <Shot name="retouch" alt={alt} />
      <div
        ref={box}
        className={`rc-area ${moved ? 'moved' : ''}`}
        style={{ left: pct(AREA.left), top: pct(AREA.top), width: pct(AREA.width), height: pct(AREA.height) }}
        onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); moveTo(e.clientX); }}
        onPointerMove={(e) => { if (dragging.current) moveTo(e.clientX); }}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}
      >
        <img {...photo('after')} alt="" className="rc-photo" loading="lazy" decoding="async" draggable={false} />
        <img
          {...photo('before')}
          alt=""
          className="rc-photo"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
        <span className="rc-tag rc-before" aria-hidden>Before</span>
        <span className="rc-tag rc-after" aria-hidden>After</span>
        <div
          className="rc-line"
          style={{ left: `${split}%` }}
          role="slider"
          tabIndex={0}
          aria-label="Compare before and after Magic Retouch"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(split)}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 2;
            if (e.key === 'ArrowLeft') { setSplit((s) => Math.max(0, s - step)); setMoved(true); e.preventDefault(); }
            if (e.key === 'ArrowRight') { setSplit((s) => Math.min(100, s + step)); setMoved(true); e.preventDefault(); }
          }}
        >
          <span className="rc-knob" aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </div>
      </div>
    </div>
  );
}
