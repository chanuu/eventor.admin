'use client';

import { useEffect, useState } from 'react';

/**
 * Shown above the download buttons when /download/... found no installer to send, which is
 * the case until the first release is published. The page itself stays static.
 */
export default function DownloadSoon() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(new URLSearchParams(window.location.search).get('download') === 'soon');
  }, []);
  if (!show) return null;
  return (
    <p className="dl-soon" role="status">
      The installer is not ready to download just yet. Please try again a little later. Meanwhile you
      can <a href="/get-started">set up your studio</a>, ready to sign in.
    </p>
  );
}
