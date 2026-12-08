/**
 * Eventor Academy: one short video guide per feature.
 *
 * Video files are not kept in this repo. They live in the media bucket on Backblaze B2
 * (eventor-media, under academy/), or on YouTube.
 *
 * To publish a video:
 *   1. Upload it to B2 as academy/<slug>.mp4, with its index at the front of the file
 *      (ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4) so it starts playing straight away.
 *      Then set `video: b2('first-album.mp4')`. Or, for a YouTube video, set `youtube: '<video id>'`.
 *   2. Set `duration` on its entry below.
 *   3. Optionally give it its own cover: `cover: '/academy/first-album.webp'` (16:9, 1600x900).
 *
 * A guide without a video still shows, with its cover, title and "Coming soon".
 * Each guide can be linked to directly: eventorcrm.com/academy#first-album
 */

/** Public address of a file in the media bucket's academy/ folder. */
export const b2 = (file: string) => `https://s3.eu-central-003.backblazeb2.com/eventor-media/academy/${file}`;

export type Product = 'studio-manager' | 'crm';

export type Guide = {
  slug: string;
  product: Product;
  title: string;
  blurb: string;
  /** 16:9 cover image. Shown on the card and as the video's poster. */
  cover: string;
  /** Which part of the cover to keep when it is cropped to 16:9. */
  focus?: string;
  /** The video file, once there is one. */
  video?: string;
  /** Or a YouTube video id, played in YouTube's own player once the cover is pressed. */
  youtube?: string;
  /** Length, as shown on the card, for example "3:40". */
  duration?: string;
  /**
   * The cover is a finished thumbnail with the title already on it, so the card does not draw its own title over it.
   */
  designed?: boolean;
};

export const PRODUCTS: { key: Product; title: string; lead: string }[] = [
  {
    key: 'studio-manager',
    title: 'Studio Manager',
    lead: 'The desktop app: install it, design albums, retouch, make cards and send it all to print.',
  },
  {
    key: 'crm',
    title: 'CRM',
    lead: 'The online side: bookings, clients, payments, proofing and the albums your clients open.',
  },
];

export const GUIDES: Guide[] = [
  // ── Studio Manager ──
  {
    slug: 'install',
    product: 'studio-manager',
    title: 'Install and sign in',
    blurb: 'Download the app, get past the Windows or Mac security warning, and sign in to your studio.',
    cover: '/studio/photographer-1000.webp',
    focus: 'center 30%',
  },
  {
    slug: 'first-album',
    product: 'studio-manager',
    title: 'Design your first album',
    blurb: 'From start to finish: create the album, Auto Build it from a folder of photos, shuffle pages, add text and a cover, and export for print.',
    cover: '/academy/first-album.webp',
    youtube: 'O4U_qg98PnU',
    duration: '5:38',
    designed: true,
  },
  {
    slug: 'shuffle',
    product: 'studio-manager',
    title: 'Shuffle and edit a page',
    blurb: 'Try another layout, swap photos, mirror a spread and fine-tune the crop.',
    cover: '/studio/spread-3-1600.webp',
  },
  {
    slug: 'magic-retouch',
    product: 'studio-manager',
    title: 'Magic Retouch',
    blurb: 'Smooth and brighten skin, add makeup and fix colour on the faces you choose, and compare before and after.',
    cover: '/academy/magic-retouch.webp',
    youtube: 'y9XCVZFE4qc',
    duration: '4:45',
    designed: true,
  },
  {
    slug: 'colour',
    product: 'studio-manager',
    title: 'Colour and spot healing',
    blurb: 'Auto colour, colour grading and removing spots, on one photo or many.',
    cover: '/studio/retouch-after-1100.webp',
    focus: 'center 30%',
  },
  {
    slug: 'thank-you-cards',
    product: 'studio-manager',
    title: 'Thank you cards',
    blurb: 'Make the cards from the same photos: add the couple, date and card size.',
    cover: '/studio/thank-you-cards-loop-poster.webp',
  },
  {
    slug: 'cover-designer',
    product: 'studio-manager',
    title: 'Design the album cover',
    blurb: 'Choose a cover photo, add names and text, and set the spine.',
    cover: '/studio/spread-5-1600.webp',
  },
  {
    slug: 'print-export',
    product: 'studio-manager',
    title: 'Export for the print lab',
    blurb: 'Check DPI and empty frames, then export 300 DPI JPG files and one PDF with bleed.',
    cover: '/studio/spread-2-1600.webp',
  },
  {
    slug: 'publish-album',
    product: 'studio-manager',
    title: 'Publish to your client',
    blurb: 'Send the finished album to your client as a flip-through album with music.',
    cover: '/studio/spread-4-1600.webp',
  },

  // ── CRM ──
  {
    slug: 'crm-start',
    product: 'crm',
    title: 'Set up your studio',
    blurb: 'Your studio details, logo, packages and portal link: everything to do on day one.',
    cover: '/studio/eventor-film-thumb-1600.webp',
  },
  {
    slug: 'dashboard',
    product: 'crm',
    title: 'The dashboard',
    blurb: 'Read the whole business on one screen: bookings, payments and what needs attention.',
    cover: '/assets/features/dashboard.png',
    focus: 'left top',
  },
  {
    slug: 'bookings',
    product: 'crm',
    title: 'Bookings and clients',
    blurb: 'Add a client, book a job and keep every shoot, venue and crew member in one place.',
    cover: '/assets/hero-ceremony.jpg',
  },
  {
    slug: 'team-board',
    product: 'crm',
    title: 'The team board',
    blurb: 'Move each job from cull to delivery and see what everyone is working on.',
    cover: '/assets/features/board.png',
    focus: 'left top',
  },
  {
    slug: 'payments',
    product: 'crm',
    title: 'Payments and receipts',
    blurb: 'Record advances and balances, and send receipts your client can open.',
    cover: '/assets/features/payments.png',
    focus: 'left top',
  },
  {
    slug: 'proofing',
    product: 'crm',
    title: 'Photo proofing',
    blurb: 'Share a gallery and let your client choose their album photos online.',
    cover: '/assets/portal-couple.jpg',
  },
  {
    slug: 'agreements',
    product: 'crm',
    title: 'Agreements',
    blurb: 'Send an agreement, have it signed online and keep it with the job.',
    cover: '/assets/hero-church.jpg',
  },
  {
    slug: 'virtual-album',
    product: 'crm',
    title: 'The virtual album',
    blurb: 'What your client sees: the flip-through album with its cover and music.',
    cover: '/assets/album-hero.jpg',
  },
];
