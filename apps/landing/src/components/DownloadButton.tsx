'use client';

import { GUIDES } from '@/lib/guides';

/**
 * A download button for the installer that also saves the getting-started guide: the
 * Sinhala one when the browser is set to Sinhala, the English one otherwise.
 *
 * The installer is a normal link, so it is the download the click is for and a browser
 * never blocks it. /download/<platform> can take a second or two to answer, because it
 * looks up the newest release on GitHub, and while it is pending, a second download started
 * from this page would cancel it: visitors then got only the guide. So the guide is fetched
 * in a hidden frame of its own, which cannot interrupt the page's download. The server
 * sends the guides as attachments (netlify.toml), so the frame saves the file rather than
 * showing it.
 *
 * Some browsers ask before a page saves a second file. If the visitor says no, only the
 * guide is lost, and it is also linked under the buttons.
 */
export default function DownloadButton({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const saveGuide = () => {
    const sinhala = navigator.languages?.some((l) => l.toLowerCase().startsWith('si'));
    const guide = sinhala ? GUIDES.si : GUIDES.en;
    window.setTimeout(() => {
      const frame = document.createElement('iframe');
      frame.hidden = true;
      frame.src = guide.href;
      document.body.appendChild(frame);
      // Long enough for the download to start; the frame itself shows nothing.
      window.setTimeout(() => frame.remove(), 60_000);
    }, 1500);
  };
  return (
    <a href={href} className={className} onClick={saveGuide}>
      {children}
    </a>
  );
}
