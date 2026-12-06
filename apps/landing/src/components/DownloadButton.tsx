'use client';

import { GUIDES } from '@/lib/guides';

/**
 * A download button for the installer that also saves the getting-started guide: the
 * Sinhala one when the browser is set to Sinhala, the English one otherwise.
 *
 * The installer downloads first, as a normal link. The guide follows a moment later. Some
 * browsers ask before letting a page save a second file, so the guides are also linked
 * under the buttons.
 */
export default function DownloadButton({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const saveGuide = () => {
    const sinhala = navigator.languages?.some((l) => l.toLowerCase().startsWith('si'));
    const guide = sinhala ? GUIDES.si : GUIDES.en;
    window.setTimeout(() => {
      const a = document.createElement('a');
      a.href = guide.href;
      a.download = guide.file;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }, 1200);
  };
  return (
    <a href={href} className={className} onClick={saveGuide}>
      {children}
    </a>
  );
}
