/**
 * Takes the screenshots used by the User guide (/guide) and records where each
 * button and panel is, so the guide can pin numbered markers on them.
 *
 *   npm run dev            (the app on :3110, with the starting data)
 *   npm run guide:capture
 *
 * Writes public/guide/*.png and src/components/guide/shots.ts. Run it again
 * after changing a screen. A missing element stops the run instead of
 * leaving a pin in the wrong place.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const BASE = process.env.GUIDE_BASE_URL || 'http://localhost:3110';
const CHROME =
  process.env.CHROME_PATH ||
  ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find((p) =>
    fs.existsSync(p),
  );
const ROOT = path.join(__dirname, '..');
const OUT_IMG = path.join(ROOT, 'public', 'guide');
const OUT_TS = path.join(ROOT, 'src', 'components', 'guide', 'shots.ts');
const WIDTH = 1440;

const HIDE_DEV = 'nextjs-portal{display:none!important} .Toastify{display:none!important}';
const shots = {};

/** Screenshot `clip` (main area, a dialog, or the whole window) and record each pin's box as % of it. */
async function shoot(page, name, area, pins) {
  await page.addStyleTag({ content: HIDE_DEV });
  await page.waitForTimeout(700);
  let clip;
  if (area === 'window') clip = { x: 0, y: 0, width: WIDTH, height: page.viewportSize().height };
  else {
    const box = await (area === 'dialog' ? page.getByRole('dialog') : page.locator('main')).boundingBox();
    // Stop where the content ends, not at the bottom of the (taller) page area.
    const bottom = await page.evaluate((sel) => {
      let b = 0;
      document.querySelectorAll(`${sel} *`).forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.height > 0 && r.width > 0) b = Math.max(b, r.bottom);
      });
      return b;
    }, area === 'dialog' ? '[role=dialog]' : 'main');
    const end = area === 'dialog' ? box.y + box.height : Math.min(box.y + box.height, bottom + 32);
    clip = { x: box.x, y: box.y, width: box.width, height: Math.min(end, page.viewportSize().height) - box.y };
  }
  const out = {};
  for (const [key, locate] of Object.entries(pins)) {
    const loc = locate(page).first();
    const b = await loc.boundingBox({ timeout: 5000 }).catch(() => null);
    if (!b) throw new Error(`${name}: pin "${key}" not found`);
    const pct = (v, total) => Math.round((v / total) * 10000) / 100;
    out[key] = {
      x: pct(b.x - clip.x, clip.width),
      y: pct(b.y - clip.y, clip.height),
      w: pct(b.width, clip.width),
      h: pct(b.height, clip.height),
    };
  }
  await page.screenshot({ path: path.join(OUT_IMG, `${name}.png`), clip });
  shots[name] = { src: `/guide/${name}.png`, width: Math.round(clip.width), height: Math.round(clip.height), pins: out };
  console.log(`✓ ${name} (${Object.keys(out).length} pins)`);
}

async function open(page, url, height, ready) {
  await page.setViewportSize({ width: WIDTH, height });
  await page.goto(BASE + url);
  await ready(page).first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(900);
}

const label = (t) => (p) => p.getByLabel(t);
const role = (r, name, opts = {}) => (p) => p.getByRole(r, { name, ...opts });
const card = (title) => (p) => p.locator('main section').filter({ has: p.getByRole('heading', { name: title, exact: true }) });
const inDialog = (fn) => (p) => fn(p.getByRole('dialog'));

(async () => {
  fs.mkdirSync(OUT_IMG, { recursive: true });
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: WIDTH, height: 900 } });
  const page = await ctx.newPage();

  // ── sign in ──
  await open(page, '/login', 900, (p) => p.getByLabel('Email'));
  await shoot(page, 'login', 'window', {
    email: label('Email'),
    password: (p) => p.locator('input[autocomplete=current-password]'),
    signin: role('button', /sign in/i),
  });
  await page.getByLabel('Email').fill('aman@google.com');
  await page.locator('input[autocomplete=current-password]').fill('aman123');
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/login'));

  // ── the layout ──
  await open(page, '/', 900, (p) => p.getByText('Revenue today'));
  await shoot(page, 'layout', 'window', {
    sidebar: (p) => p.locator('nav[aria-label=Dashboard]'),
    title: (p) => p.locator('header p').filter({ hasText: 'Overview' }),
    account: (p) => p.locator('button[aria-haspopup=menu]'),
    guide: role('link', 'User guide'),
    content: (p) => p.locator('main'),
  });

  // ── overview ──
  await open(page, '/', 1460, (p) => p.getByText('Best sellers'));
  await shoot(page, 'overview', 'main', {
    today: (p) => p.locator('main section').filter({ hasText: 'Revenue today' }),
    month: (p) => p.locator('main section').filter({ hasText: 'Revenue, 30 days' }),
    paid: (p) => p.locator('main section').filter({ hasText: 'Paid orders' }),
    customers: (p) => p.locator('main section').filter({ hasText: /^Customers/ }),
    range: (p) => p.getByRole('group', { name: 'Chart range' }),
    view: (p) => p.getByRole('group', { name: 'View' }),
    todo: card('To do'),
    recent: card('Recent orders'),
    low: card('Low stock'),
    best: card('Best sellers'),
  });

  // ── orders list ──
  await open(page, '/orders', 1150, (p) => p.getByText('EH-1136'));
  await shoot(page, 'orders', 'main', {
    tabs: (p) => p.getByRole('tablist', { name: 'Filter by status' }),
    search: label('Search orders'),
    from: label('From'),
    to: label('To'),
    sort: label('Sort'),
    row: (p) => p.locator('tbody tr').first(),
    tracking: (p) => p.getByRole('columnheader', { name: 'Tracking' }),
  });

  // ── an order: by hand ──
  await open(page, '/orders/o-1134', 1500, (p) => p.getByLabel('Move to'));
  await shoot(page, 'order', 'main', {
    status: (p) => p.locator('main h1'),
    cancel: role('button', 'Cancel order'),
    progress: (p) => p.locator('main section').first(),
    methods: role('tablist', 'Fulfilment method'),
    moveto: label('Move to'),
    note: label('Note for the history'),
    update: role('button', 'Update status'),
    items: card('Items'),
    timeline: card('Order timeline'),
    customer: card('Customer'),
    shipto: card('Ship to'),
    payments: card('Payments'),
  });

  // ── an order: attach tracking ──
  await page.getByRole('tab', { name: 'Courier tracking' }).click();
  await page.getByLabel('Tracking number').waitFor();
  await page.setViewportSize({ width: WIDTH, height: 900 });
  await page.getByRole('tab', { name: 'Courier tracking' }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shoot(page, 'attach', 'main', {
    tab: role('tab', 'Courier tracking'),
    courier: label(/^Courier( \*)?$/),
    number: label('Tracking number'),
    link: label('Tracking link'),
    eta: label('Expected delivery'),
    attach: role('button', 'Attach tracking'),
  });

  // ── an order: cancel dialog ──
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('dialog').waitFor();
  await shoot(page, 'cancel', 'dialog', {
    reason: inDialog((d) => d.getByLabel('Reason')),
    confirm: inDialog((d) => d.getByRole('button', { name: /cancel order/i })),
    keep: inDialog((d) => d.getByRole('button').filter({ hasNotText: /cancel order/i }).last()),
  });
  await page.keyboard.press('Escape');

  // ── an order with tracking: scans ──
  await open(page, '/orders/o-1125', 1300, (p) => p.getByRole('tab', { name: 'Courier tracking' }));
  await page.getByRole('tab', { name: 'Courier tracking' }).click();
  await page.getByLabel('New tracking status').waitFor();
  await shoot(page, 'scans', 'main', {
    details: role('button', 'Edit tracking'),
    scan: label('New tracking status'),
    location: label('Location'),
    add: role('button', 'Add tracking event'),
    simulate: role('button', 'Simulate courier scan'),
    history: (p) => p.locator('main ol').last(),
  });

  // ── products ──
  await open(page, '/products', 1100, (p) => p.getByText('Velvet Red Roses Crochet Bouquet'));
  await shoot(page, 'products', 'main', {
    add: role('link', 'New product'),
    search: label('Search products'),
    status: label('Status'),
    category: label('Category'),
    stock: label('Stock'),
    sort: label('Sort'),
    row: (p) => p.locator('tbody tr').first(),
  });

  // ── a product ──
  await open(page, '/products/edit-1', 1500, (p) => p.getByRole('button', { name: 'Save details' }));
  await shoot(page, 'product', 'main', {
    details: card('Details'),
    status: (p) => p.locator('main section').filter({ has: p.getByRole('button', { name: 'Save details' }) }).getByLabel(/^Status/),
    save: role('button', 'Save details'),
    variants: card('Variants & stock'),
    stocknum: (p) => p.getByTitle('Adjust stock'),
    addvariant: role('button', 'Add variant'),
    images: card('Images'),
    archive: role('button', 'Archive'),
  });

  // ── stock dialog ──
  await page.getByRole('button', { name: /Adjust stock for/ }).first().click();
  await page.getByRole('dialog').waitFor();
  await shoot(page, 'stock', 'dialog', {
    kind: inDialog((d) => d.getByRole('radiogroup', { name: 'Change type' })),
    qty: inDialog((d) => d.getByRole('spinbutton')),
    reason: inDialog((d) => d.getByLabel('Reason')),
    save: inDialog((d) => d.getByRole('button', { name: 'Save stock' })),
  });
  await page.keyboard.press('Escape');

  // ── new product ──
  await open(page, '/products/new', 1800, (p) => p.getByRole('button', { name: 'Create product' }));
  await shoot(page, 'newproduct', 'main', {
    details: card('Details'),
    variants: card('Variants'),
    images: card('Images'),
    create: (p) => p.getByRole('button', { name: 'Create product' }).last(),
  });

  // ── categories ──
  await open(page, '/categories', 900, (p) => p.getByText('Crochet Florals'));
  await shoot(page, 'categories', 'main', {
    add: role('button', 'New category'),
    row: (p) => p.locator('main li').filter({ hasText: 'Crochet Florals' }),
    count: (p) => p.getByText('7 products'),
    sub: label('Add sub-category to Crochet Florals'),
    edit: label('Edit Crochet Florals'),
    remove: label('Delete Crochet Florals'),
  });
  await page.getByRole('button', { name: 'New category' }).click();
  await page.getByRole('dialog').waitFor();
  await shoot(page, 'category', 'dialog', {
    name: inDialog((d) => d.getByLabel(/^Name/)),
    slug: inDialog((d) => d.getByLabel('URL slug')),
    parent: inDialog((d) => d.getByLabel('Parent')),
    order: inDialog((d) => d.getByLabel('Sort order')),
    visible: inDialog((d) => d.getByText('Visible on the storefront')),
    create: inDialog((d) => d.getByRole('button', { name: 'Create category' })),
  });
  await page.keyboard.press('Escape');

  // ── coupons ──
  await open(page, '/coupons', 900, (p) => p.getByText('WELCOME10'));
  await shoot(page, 'coupons', 'main', {
    add: role('button', 'New coupon'),
    search: label('Search coupons'),
    active: label('Active'),
    row: (p) => p.getByRole('row', { name: /WELCOME10/ }),
    edit: (p) => p.getByRole('row', { name: /WELCOME10/ }).getByTitle('Edit'),
    remove: (p) => p.getByRole('row', { name: /WELCOME10/ }).getByTitle('Delete'),
  });
  await page.setViewportSize({ width: WIDTH, height: 1200 });
  await page.getByRole('button', { name: 'New coupon' }).click();
  await page.getByRole('dialog').waitFor();
  await shoot(page, 'coupon', 'dialog', {
    code: inDialog((d) => d.getByLabel(/^Code/)),
    type: inDialog((d) => d.getByLabel('Discount type')),
    value: inDialog((d) => d.getByLabel(/^Percent off|^Amount off/)),
    min: inDialog((d) => d.getByLabel('Minimum order')),
    max: inDialog((d) => d.getByLabel('Maximum discount')),
    total: inDialog((d) => d.getByLabel('Total uses')),
    per: inDialog((d) => d.getByLabel('Uses per customer')),
    dates: inDialog((d) => d.getByLabel('Starts')),
    create: inDialog((d) => d.getByRole('button', { name: 'Create coupon' })),
  });
  await page.keyboard.press('Escape');

  // ── customers ──
  await open(page, '/customers', 1000, (p) => p.getByText('Priya Sharma'));
  await shoot(page, 'customers', 'main', {
    search: label('Search customers'),
    role: label('Role'),
    state: label('Account state'),
    row: (p) => p.getByRole('row', { name: /Priya Sharma/ }),
    admin: label('Make Priya Sharma an admin'),
    block: label('Block Priya Sharma'),
  });

  await browser.close();

  const ts = `/**
 * Generated by scripts/capture-guide.mjs — do not edit by hand.
 * Screenshot sizes and pin boxes (as % of the image) for the User guide.
 */
export interface Pin { x: number; y: number; w: number; h: number }
export interface Shot { src: string; width: number; height: number; pins: Record<string, Pin> }

export const SHOTS = ${JSON.stringify(shots, null, 2)} as const satisfies Record<string, Shot>;

export type ShotName = keyof typeof SHOTS;
`;
  fs.writeFileSync(OUT_TS, ts);
  console.log(`\nWrote ${Object.keys(shots).length} screenshots and ${path.relative(ROOT, OUT_TS)}`);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
