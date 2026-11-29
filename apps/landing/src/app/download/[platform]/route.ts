import { NextResponse } from 'next/server';

/**
 * /download/windows and /download/mac: send the visitor straight to the newest installer.
 *
 * The app's own repo is private, so its installers are published to a public repo that holds
 * only releases. Their names include the version, so this looks the newest one up rather
 * than hard-coding a file. Drafts are not visible here, so nothing downloads until a
 * release is published on purpose. When there is none yet, or GitHub cannot be reached,
 * the visitor lands back on the page with a note.
 */
const REPO = 'chanuu/eventor-studio-manager-releases';

const PICK: Record<string, (name: string) => boolean> = {
  windows: (n) => /-setup\.exe$/i.test(n),
  mac: (n) => /\.dmg$/i.test(n),
};

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: { platform: string } }) {
  const pick = PICK[params.platform];
  const soon = new URL('/studio-manager?download=soon#download', request.url);
  if (!pick) return NextResponse.redirect(soon, 302);

  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'eventor-landing' },
      // Ask GitHub at most every ten minutes; a new release shows up within that.
      next: { revalidate: 600 },
    });
    if (res.ok) {
      const release = (await res.json()) as { assets?: { name: string; browser_download_url: string }[] };
      const assets = (release.assets ?? []).filter((a) => pick(a.name));
      // On a Mac, the universal build runs on both Apple Silicon and Intel.
      const asset = assets.find((a) => /universal/i.test(a.name)) ?? assets[0];
      if (asset) return NextResponse.redirect(asset.browser_download_url, 302);
    }
  } catch {
    // Fall through to the note on the page.
  }
  return NextResponse.redirect(soon, 302);
}
