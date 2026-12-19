'use client';

/**
 * The User guide's topics. Every screen, button and field named here exists
 * in the dashboard; screenshots come from scripts/capture-guide.mjs.
 * Examples (order numbers, products, coupons) are read from the store itself.
 */
import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgePercent,
  Ban,
  Box,
  Clock,
  CreditCard,
  Equal,
  Eye,
  FolderTree,
  Hand,
  Home,
  LayoutDashboard,
  Lock,
  Minus,
  Package,
  PackageCheck,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  TicketPercent,
  Truck,
  Undo2,
  Users,
  Wallet,
} from 'lucide-react';
import { money } from '@/lib/format';
import type { DbState } from '@/store/slices/dbSlice';
import { B, Part, Rule, Rules, Screen, Task, Tasks, type Icon, type Legend } from './parts';

/** Pin number of `key` in a legend (1-based), so steps can never point at the wrong pin. */
const pin = (legend: Legend, key: string) => legend.findIndex(([k]) => k === key) + 1;

export type TopicId = 'start' | 'overview' | 'orders' | 'order' | 'products' | 'product' | 'categories' | 'coupons' | 'customers' | 'rules';

export interface Topic {
  id: TopicId;
  title: string;
  icon: Icon;
  summary: string;
  render: (db: DbState) => React.ReactNode;
}

// ─── shared visuals ───

const STATUS_DOTS = [
  { dot: 'bg-[#A3A3A3]', means: 'Waiting', eg: 'Awaiting payment, Draft' },
  { dot: 'bg-accent', means: 'On its way', eg: 'Paid, Processing, Shipped, Out for delivery' },
  { dot: 'bg-[#15803D]', means: 'Done', eg: 'Delivered, Active, In stock' },
  { dot: 'bg-danger', means: 'Stopped or needs you', eg: 'Cancelled, Archived, Sold out' },
];

function Colours() {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {STATUS_DOTS.map((c) => (
        <div key={c.means} className="rounded-lg border border-line bg-card p-5">
          <span className={`block w-4 h-4 rounded-full ${c.dot}`} aria-hidden />
          <p className="mt-4 text-[15px] font-semibold text-ink">{c.means}</p>
          <p className="mt-1 text-[13px] text-subtle">{c.eg}</p>
        </div>
      ))}
    </div>
  );
}

const JOURNEY: { icon: Icon; name: string; who: string }[] = [
  { icon: Clock, name: 'Awaiting payment', who: 'Customer' },
  { icon: CreditCard, name: 'Paid', who: 'Customer' },
  { icon: Box, name: 'Processing', who: 'You' },
  { icon: Truck, name: 'Shipped', who: 'You or courier' },
  { icon: Home, name: 'Out for delivery', who: 'You or courier' },
  { icon: PackageCheck, name: 'Delivered', who: 'You or courier' },
];

function Journey({ counts }: { counts?: Record<string, number> }) {
  const keys = ['pending_payment', 'paid', 'processing', 'shipped', 'out_for_delivery', 'delivered'];
  return (
    <div className="rounded-lg border border-line bg-card p-6 sm:p-8 overflow-x-auto">
      <ol className="min-w-[760px] grid grid-cols-6">
        {JOURNEY.map((s, i) => (
          <li key={s.name} className="relative flex flex-col items-center text-center px-1">
            {i > 0 && <span className="absolute top-7 right-1/2 w-full h-px bg-line-strong" aria-hidden />}
            <span
              className={`relative z-10 w-14 h-14 rounded-xl border flex items-center justify-center ${
                i === JOURNEY.length - 1 ? 'bg-ink border-ink text-white' : 'bg-white border-line-strong text-ink'
              }`}
            >
              <s.icon className="w-6 h-6" strokeWidth={1.6} />
            </span>
            <span className="mt-3 text-[14px] font-semibold text-ink leading-tight">{s.name}</span>
            <span className="mt-1.5 text-[12px] text-subtle">moved by</span>
            <span className="text-[13px] font-medium text-accent">{s.who}</span>
            {counts && <span className="mt-2 text-[12px] text-subtle tnum">{counts[keys[i]] ?? 0} orders now</span>}
          </li>
        ))}
      </ol>
      <div className="min-w-[760px] grid grid-cols-6 mt-6">
        <div className="col-span-3 mx-4">
          <div className="h-3 border-x border-b border-danger/50 rounded-b-md" aria-hidden />
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[13px] text-danger font-medium">
            <Ban className="w-4 h-4" /> Can be cancelled
          </p>
        </div>
        <div className="col-span-3 mx-4">
          <div className="h-3 border-x border-b border-line-strong rounded-b-md" aria-hidden />
          <p className="mt-2 flex items-center justify-center gap-1.5 text-[13px] text-subtle font-medium">
            <Lock className="w-4 h-4" /> With the courier: can’t be cancelled
          </p>
        </div>
      </div>
    </div>
  );
}

function CancelFlow() {
  const results: { icon: Icon; text: string }[] = [
    { icon: Undo2, text: 'Items go back in stock' },
    { icon: Tag, text: 'The coupon can be used again' },
    { icon: Wallet, text: 'Paid money is refunded' },
  ];
  return (
    <div className="rounded-lg border border-line bg-card p-6 flex flex-col xl:flex-row xl:items-center gap-5">
      <div className="flex items-center gap-3 shrink-0">
        <span className="w-12 h-12 rounded-xl border border-danger/50 text-danger flex items-center justify-center">
          <Ban className="w-5 h-5" strokeWidth={1.7} />
        </span>
        <p className="text-[15px] font-semibold text-ink">When you cancel</p>
      </div>
      <ArrowRight className="hidden xl:block w-5 h-5 text-subtle shrink-0" />
      <div className="grid sm:grid-cols-3 gap-3 flex-1">
        {results.map((r) => (
          <div key={r.text} className="flex items-center gap-3 rounded-md bg-canvas border border-line px-4 py-3">
            <r.icon className="w-5 h-5 text-ink shrink-0" strokeWidth={1.6} />
            <span className="text-[14px] text-ink">{r.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A small figure for a topic's header strip. */
function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line bg-card px-4 py-3">
      <p className="text-[12px] text-subtle">{label}</p>
      <p className="text-[20px] font-semibold tracking-tight text-ink tnum">{value}</p>
    </div>
  );
}

const countBy = (db: DbState) => {
  const out: Record<string, number> = {};
  for (const o of db.orders) out[o.status] = (out[o.status] ?? 0) + 1;
  return out;
};

const firstOrder = (db: DbState, status: string) => db.orders.filter((o) => o.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.orderNumber;

// ─── legends: what each pin on each screenshot is ───

const L_LOGIN: Legend = [
  ['email', 'Email', 'Your admin email.'],
  ['password', 'Password', 'The eye icon shows what you typed.'],
  ['signin', 'Sign in', 'Opens the dashboard. You stay signed in until you sign out.'],
];

const L_LAYOUT: Legend = [
  ['sidebar', 'Sidebar', 'Every area of the store. Click a name to go there; the page you are on is highlighted.'],
  ['title', 'Page name', 'Where you are right now.'],
  ['account', 'Your account', 'Your name and email. Click it to sign out.'],
  ['guide', 'User guide', 'This guide, always one click away.'],
  ['content', 'The page', 'What you work with: numbers, lists, forms.'],
];

const L_OVERVIEW: Legend = [
  ['today', 'Revenue today', 'Money from orders paid since midnight. Underneath: the last 7 days.'],
  ['month', 'Revenue, 30 days', 'Money from orders paid in the last 30 days. Underneath: all time.'],
  ['paid', 'Paid orders', 'How many orders were paid, and the average order value.'],
  ['customers', 'Customers', 'Everyone with an account, and how many joined in the last 30 days.'],
  ['range', 'Date range', 'Show the last 7, 14, 30 or 90 days of sales.'],
  ['view', 'Chart or table', 'See sales as bars, or as a list of days.'],
  ['todo', 'To do', 'Orders waiting on their next step. Click a row to open exactly those orders.'],
  ['recent', 'Recent orders', 'The latest orders. Click one to open it.'],
  ['low', 'Low stock', '5 or fewer left. Red means sold out. Click to restock.'],
  ['best', 'Best sellers', 'What sold the most, and what it brought in.'],
];

const L_ORDERS: Legend = [
  ['tabs', 'Status tabs', 'Show only orders in one status, e.g. Paid = waiting to be packed.'],
  ['search', 'Search', 'Type an order number, customer name or email, then press Enter.'],
  ['from', 'From', 'Only orders placed on or after this day.'],
  ['to', 'To', 'Only orders placed on or before this day.'],
  ['sort', 'Sort', 'Newest, oldest, biggest or smallest total first.'],
  ['row', 'An order', 'Number, date, customer, items, status and total. Click to open it.'],
  ['tracking', 'Tracking', 'The courier’s tracking number, once one is attached.'],
];

const L_ORDER: Legend = [
  ['status', 'Order number and status', 'When it was placed, and where it is now.'],
  ['cancel', 'Cancel order', 'Only shown while the order can still be cancelled.'],
  ['progress', 'Progress', 'The steps the order has passed, with dates.'],
  ['methods', 'Two ways to ship', 'Update by hand, or Courier tracking.'],
  ['moveto', 'Move to', 'The next step. Only steps allowed right now are listed.'],
  ['note', 'Note for the history', 'Optional. Shown on the order timeline, e.g. “Packed at the workshop”.'],
  ['update', 'Update status', 'Saves the move.'],
  ['items', 'Items', 'What was bought, prices, shipping and total.'],
  ['timeline', 'Order timeline', 'Every change: what, when and who.'],
  ['customer', 'Customer', 'Name, email, phone, and a link to their account.'],
  ['shipto', 'Ship to', 'The delivery address.'],
  ['payments', 'Payments', 'How it was paid, and whether the payment went through.'],
];

const L_ATTACH: Legend = [
  ['tab', 'Courier tracking', 'Switch here when a courier carries the parcel.'],
  ['courier', 'Courier', 'Delhivery, Blue Dart, DTDC, Ecom Express, Xpressbees, Shadowfax, India Post or Other.'],
  ['number', 'Tracking number', 'Exactly as printed on the courier label.'],
  ['link', 'Tracking link', 'Optional. The courier’s tracking page for the customer.'],
  ['eta', 'Expected delivery', 'Optional. When the courier says it will arrive.'],
  ['attach', 'Attach tracking', 'Saves it. The order moves to Processing.'],
];

const L_SCANS: Legend = [
  ['details', 'Edit tracking', 'Fix a wrong courier or tracking number.'],
  ['scan', 'New tracking status', 'What the courier reports: picked up, in transit, out for delivery, delivered, or delivery failed.'],
  ['location', 'Location', 'Optional. Where the scan happened, e.g. “Kochi hub”.'],
  ['add', 'Add tracking event', 'Saves the scan. The order follows on its own.'],
  ['simulate', 'Simulate courier scan', 'Records the scan as if the courier sent it.'],
  ['history', 'Tracking history', 'Every scan, newest first.'],
];

const L_CANCEL: Legend = [
  ['reason', 'Reason', 'Why it is cancelled. Saved on the timeline.'],
  ['confirm', 'Cancel order', 'Cancels it. This can’t be undone.'],
  ['keep', 'Keep order', 'Closes this box without changing anything.'],
];

const L_PRODUCTS: Legend = [
  ['add', 'New product', 'Add something new to sell.'],
  ['search', 'Search', 'Name, brand or description. Press Enter.'],
  ['status', 'Status', 'Draft, Active or Archived.'],
  ['category', 'Category', 'Only one category’s products.'],
  ['stock', 'Stock', 'In stock or out of stock.'],
  ['sort', 'Sort', 'Newest, name, price or rating.'],
  ['row', 'A product', 'Photo, name, category, price, stock and status. Click to open it.'],
];

const L_PRODUCT: Legend = [
  ['details', 'Details', 'Name, link, brand, category, description and Featured.'],
  ['status', 'Status', 'Draft (hidden), Active (in the shop) or Archived (taken off).'],
  ['save', 'Save details', 'Saves changes to this box.'],
  ['variants', 'Variants & stock', 'Each version you sell, with its own code (SKU), price and stock.'],
  ['stocknum', 'Stock number', 'Click it to change the stock.'],
  ['addvariant', 'Add variant', 'Add a new size, colour or set.'],
  ['images', 'Images', 'Product photos. The first is the thumbnail.'],
  ['archive', 'Archive', 'Takes the product off the shop.'],
];

const L_STOCK: Legend = [
  ['kind', 'What happened', 'Received (add), Remove (take away) or Recount (set exactly).'],
  ['qty', 'How many', 'The number of units. Below it you see what the stock becomes.'],
  ['reason', 'Reason', 'Optional, e.g. “New batch from artisan”.'],
  ['save', 'Save stock', 'Saves the new stock.'],
];

const L_NEWPRODUCT: Legend = [
  ['details', 'Details', 'Name (required), category, status, description.'],
  ['variants', 'Variants', 'At least one: name, price in rupees and stock. The SKU (product code) is made for you. Add variant for more.'],
  ['images', 'Images', 'Photo links in display order.'],
  ['create', 'Create product', 'Saves it and opens the product page.'],
];

const L_CATEGORIES: Legend = [
  ['add', 'New category', 'Add a top-level category.'],
  ['row', 'A category', 'Name and web link.'],
  ['count', 'Products', 'How many products are in it.'],
  ['sub', 'Add sub-category', 'Add a category inside this one.'],
  ['edit', 'Edit', 'Rename, move, reorder or hide it.'],
  ['remove', 'Delete', 'Only when it is empty.'],
];

const L_CATEGORY: Legend = [
  ['name', 'Name', 'What shoppers see, e.g. “Crochet Florals”.'],
  ['slug', 'URL slug', 'The web link. Made from the name if left empty.'],
  ['parent', 'Parent', 'Put it inside another category, or leave it top-level.'],
  ['order', 'Sort order', 'Lower numbers come first.'],
  ['visible', 'Visible on the storefront', 'Switch off to hide it without deleting.'],
  ['create', 'Create category', 'Saves it.'],
];

const L_COUPONS: Legend = [
  ['add', 'New coupon', 'Create a discount code.'],
  ['search', 'Search', 'Find a code.'],
  ['active', 'Active', 'Show only codes that are on, or off.'],
  ['row', 'A coupon', 'Code, discount, limits, uses so far, dates and state.'],
  ['edit', 'Edit', 'Change the code’s rules, or switch it off.'],
  ['remove', 'Delete', 'Removes the code for good.'],
];

const L_COUPON: Legend = [
  ['code', 'Code', 'What customers type. Letters, digits, - and _.'],
  ['type', 'Discount type', 'Percentage off, or a fixed amount off.'],
  ['value', 'Percent / Amount off', 'How much it takes off.'],
  ['min', 'Minimum order', 'The order must be at least this much.'],
  ['max', 'Maximum discount', 'The most a percentage code can take off.'],
  ['total', 'Total uses', 'How many times it can be used in all. Empty = no limit.'],
  ['per', 'Uses per customer', 'How many times one customer can use it.'],
  ['dates', 'Starts / Expires', 'When it works. Empty = no limit.'],
  ['create', 'Create coupon', 'Saves it.'],
];

const L_CUSTOMERS: Legend = [
  ['search', 'Search', 'Name or email. Press Enter.'],
  ['role', 'Role', 'Customers or admins.'],
  ['state', 'Account state', 'Active or blocked accounts.'],
  ['row', 'A person', 'Name, email, phone, role, when they joined, last sign-in.'],
  ['admin', 'Make admin', 'Gives them access to this dashboard.'],
  ['block', 'Block', 'Stops them from signing in or ordering.'],
];

// ─── topics ───

export const TOPICS: Topic[] = [
  {
    id: 'start',
    title: 'Start here',
    icon: Eye,
    summary: 'Sign in, find your way around, and read any status at a glance.',
    render: (db) => (
      <>
        <Part title="The store at a glance">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: LayoutDashboard, name: 'Overview', does: 'How the store is doing today', to: 'overview', n: null },
              { icon: Package, name: 'Orders', does: 'Get every order to the customer', to: 'orders', n: `${db.orders.length} orders` },
              { icon: ShoppingBag, name: 'Products', does: 'What we sell, prices and stock', to: 'products', n: `${db.products.length} products` },
              { icon: FolderTree, name: 'Categories', does: 'How products are grouped', to: 'categories', n: `${db.categories.length} categories` },
              { icon: TicketPercent, name: 'Coupons', does: 'Discount codes', to: 'coupons', n: `${db.coupons.length} coupons` },
              { icon: Users, name: 'Customers', does: 'Who buys, and who runs the store', to: 'customers', n: `${db.users.filter((u) => u.role === 'customer').length} customers` },
            ].map((a) => (
              <Link key={a.name} href={`/guide?topic=${a.to}`} className="group rounded-lg border border-line bg-card p-5 hover:border-ink transition-colors">
                <a.icon className="w-6 h-6 text-ink" strokeWidth={1.6} />
                <p className="mt-4 text-[15px] font-semibold text-ink flex items-center gap-1.5">
                  {a.name} <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
                <p className="mt-1 text-[14px] text-muted">{a.does}</p>
                {a.n && <p className="mt-3 text-[12px] text-subtle tnum">{a.n}</p>}
              </Link>
            ))}
          </div>
        </Part>
        <Part title="Signing in" hint="The first screen you see.">
          <Screen shot="login" legend={L_LOGIN} />
        </Part>
        <Part title="Finding your way around" hint="Every page has the same frame. Hover a number to see the part.">
          <Screen shot="layout" legend={L_LAYOUT} />
          <Tasks>
            <Task
              title="Go to any area"
              path={['Sidebar', 'Click the area']}
              steps={[{ text: <>Click a name in the sidebar, e.g. <B>Orders</B>.</>, pin: pin(L_LAYOUT, 'sidebar') }, { text: 'The page name at the top changes to show where you are.', pin: pin(L_LAYOUT, 'title') }]}
            />
            <Task
              title="Sign out"
              path={['Your name (top right)', 'Sign out']}
              steps={[{ text: <>Click your name at the top right.</>, pin: pin(L_LAYOUT, 'account') }, { text: <>Click <B>Sign out</B>.</> }]}
              result="You are back on the sign-in screen."
            />
          </Tasks>
        </Part>
        <Part title="Read any status by its dot" hint="The same colours are used on every page.">
          <Colours />
        </Part>
      </>
    ),
  },

  {
    id: 'overview',
    title: 'Overview',
    icon: LayoutDashboard,
    summary: 'How the store is doing, and what needs doing next.',
    render: (db) => {
      const c = countBy(db);
      const low = db.variants.filter((v) => v.isActive && v.stock <= 5).sort((a, b) => a.stock - b.stock)[0];
      const lowName = low ? db.products.find((p) => p.id === low.productId)?.name : undefined;
      return (
        <>
          <Part title="The Overview page" hint="Sidebar → Overview. The first page after you sign in.">
            <Screen shot="overview" legend={L_OVERVIEW} />
          </Part>
          <Part title="What you do here">
            <Tasks>
              <Task
                title="Find orders that need you"
                why={`Right now ${c.paid ?? 0} orders are paid and waiting to be packed.`}
                path={['Sidebar', 'Overview', 'To do', 'Paid']}
                steps={[{ text: <>Look at the <B>To do</B> box.</>, pin: pin(L_OVERVIEW, 'todo') }, { text: <>Click <B>Paid</B> (ready to pack).</> }]}
                result="The Orders page opens showing only those orders."
              />
              <Task
                title="Restock something that is running low"
                why={lowName ? `e.g. “${lowName}” has ${low!.stock === 0 ? 'sold out' : `${low!.stock} left`}.` : undefined}
                path={['Sidebar', 'Overview', 'Low stock', 'Click the product', 'Stock number', 'Received', 'Save stock']}
                steps={[
                  { text: <>In <B>Low stock</B>, click the product.</>, pin: pin(L_OVERVIEW, 'low') },
                  { text: <>On the product page, click the stock number in <B>Variants &amp; stock</B>.</> },
                  { text: <>Choose <B>Received</B>, type how many arrived, click <B>Save stock</B>.</> },
                ]}
              />
              <Task
                title="Check sales for a period"
                path={['Sidebar', 'Overview', 'Sales', '7d / 14d / 30d / 90d']}
                steps={[
                  { text: <>Pick a range above the chart.</>, pin: pin(L_OVERVIEW, 'range') },
                  { text: <>Hover a bar for that day’s money and orders, or switch to <B>Table</B>.</>, pin: pin(L_OVERVIEW, 'view') },
                ]}
              />
              <Task
                title="Open a recent order"
                path={['Sidebar', 'Overview', 'Recent orders', 'Click the order']}
                steps={[{ text: <>Click any order in <B>Recent orders</B>.</>, pin: pin(L_OVERVIEW, 'recent') }]}
                result="The order opens, ready to fulfil."
              />
            </Tasks>
          </Part>
        </>
      );
    },
  },

  {
    id: 'orders',
    title: 'Orders',
    icon: Package,
    summary: 'Every order in the store, and how to find any one fast.',
    render: (db) => {
      const c = countBy(db);
      const example = firstOrder(db, 'out_for_delivery') ?? db.orders[0]?.orderNumber;
      return (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
            <Fact label="All orders" value={db.orders.length} />
            <Fact label="Waiting to be packed (Paid)" value={c.paid ?? 0} />
            <Fact label="With the courier" value={(c.shipped ?? 0) + (c.out_for_delivery ?? 0)} />
            <Fact label="Delivered" value={c.delivered ?? 0} />
          </div>
          <Part title="The journey of an order" hint="Every order moves left to right. Numbers show how many orders are at each step now.">
            <Journey counts={c} />
          </Part>
          <Part title="The Orders page" hint="Sidebar → Orders.">
            <Screen shot="orders" legend={L_ORDERS} />
          </Part>
          <Part title="What you do here">
            <Tasks>
              <Task
                title="Find one order"
                path={['Sidebar', 'Orders', 'Search', 'Type the number', 'Enter']}
                steps={[
                  { text: <>Click in <B>Search</B> and type the order number, e.g. <B>{example}</B>, or the customer’s name or email.</>, pin: pin(L_ORDERS, 'search') },
                  { text: 'Press Enter. Click the order to open it.', pin: pin(L_ORDERS, 'row') },
                ]}
              />
              <Task
                title="See everything waiting to be packed"
                path={['Sidebar', 'Orders', 'Paid']}
                steps={[{ text: <>Click the <B>Paid</B> tab.</>, pin: pin(L_ORDERS, 'tabs') }]}
                result={`${c.paid ?? 0} orders, ready to pack.`}
              />
              <Task
                title="Orders between two dates"
                path={['Sidebar', 'Orders', 'From', 'To']}
                steps={[
                  { text: <>Pick the first day in <B>From</B>.</>, pin: pin(L_ORDERS, 'from') },
                  { text: <>Pick the last day in <B>To</B>.</>, pin: pin(L_ORDERS, 'to') },
                ]}
              />
              <Task
                title="Biggest orders first"
                path={['Sidebar', 'Orders', 'Sort', 'Highest total']}
                steps={[{ text: <>Open <B>Sort</B> and choose the highest total.</>, pin: pin(L_ORDERS, 'sort') }]}
              />
            </Tasks>
            <p className="text-[13px] text-muted">
              Tip: your filters stay in the page address. Bookmark it, or send it to a colleague, and they see the same list.
            </p>
          </Part>
        </>
      );
    },
  },

  {
    id: 'order',
    title: 'Fulfilling an order',
    icon: Truck,
    summary: 'Pack, ship and deliver an order, by hand or with courier tracking. Or cancel it.',
    render: (db) => {
      const paidExample = firstOrder(db, 'paid');
      return (
        <>
          <Part title="Inside an order" hint={`Sidebar → Orders → click an order${paidExample ? ` (e.g. ${paidExample})` : ''}.`}>
            <Screen shot="order" legend={L_ORDER} />
          </Part>

          <Part title="Two ways to move an order along" hint="Use whichever fits. You can switch between them on the same order.">
            <div className="grid md:grid-cols-2 gap-4">
              {[
                { icon: Hand, t: 'Update by hand', w: 'You deliver it yourself, or the parcel has no tracking number.' },
                { icon: Truck, t: 'Courier tracking', w: 'A courier carries it. Each scan you add moves the order for you.' },
              ].map((x) => (
                <div key={x.t} className="rounded-lg border border-line bg-card p-5 flex gap-4">
                  <x.icon className="w-6 h-6 text-ink shrink-0" strokeWidth={1.6} />
                  <div>
                    <p className="text-[15px] font-semibold text-ink">{x.t}</p>
                    <p className="mt-1 text-[14px] text-muted">{x.w}</p>
                  </div>
                </div>
              ))}
            </div>
            <Tasks>
              <Task
                title="Pack and ship an order by hand"
                path={['Sidebar', 'Orders', 'Open the order', 'Fulfilment', 'Update by hand', 'Move to', 'Update status']}
                steps={[
                  { text: <>In <B>Fulfilment</B>, stay on <B>Update by hand</B>.</>, pin: pin(L_ORDER, 'methods') },
                  { text: <>In <B>Move to</B>, choose the next step: <B>Processing</B> once packed, then <B>Shipped</B>, <B>Out for delivery</B>, <B>Delivered</B>.</>, pin: pin(L_ORDER, 'moveto') },
                  { text: <>Optional: add a <B>Note for the history</B>.</>, pin: pin(L_ORDER, 'note') },
                  { text: <>Click <B>Update status</B>.</>, pin: pin(L_ORDER, 'update') },
                ]}
                result="The progress bar and timeline update. Repeat for each step."
              />
              <Task
                title="Check what was ordered and where it goes"
                path={['Sidebar', 'Orders', 'Open the order']}
                steps={[
                  { text: <><B>Items</B>: products, prices, shipping and total.</>, pin: pin(L_ORDER, 'items') },
                  { text: <><B>Ship to</B>: the delivery address.</>, pin: pin(L_ORDER, 'shipto') },
                  { text: <><B>Payments</B>: how it was paid.</>, pin: pin(L_ORDER, 'payments') },
                ]}
              />
            </Tasks>
          </Part>

          <Part title="Shipping with a courier" hint="Sidebar → Orders → open a paid order → Fulfilment → Courier tracking.">
            <Screen shot="attach" legend={L_ATTACH} />
            <Tasks>
              <Task
                title="Attach the courier’s tracking number"
                why="Do this when you hand the parcel to the courier."
                path={['Sidebar', 'Orders', 'Open the order', 'Courier tracking', 'Attach tracking']}
                steps={[
                  { text: <>Click <B>Courier tracking</B>.</>, pin: pin(L_ATTACH, 'tab') },
                  { text: <>Choose the <B>Courier</B>.</>, pin: pin(L_ATTACH, 'courier') },
                  { text: <>Type the <B>Tracking number</B> from the label.</>, pin: pin(L_ATTACH, 'number') },
                  { text: <>Click <B>Attach tracking</B>.</>, pin: pin(L_ATTACH, 'attach') },
                ]}
                result="The order moves to Processing, and the tracking number shows on the Orders page."
              />
            </Tasks>
            <Screen shot="scans" legend={L_SCANS} caption="After tracking is attached: record each courier scan." />
            <Tasks>
              <Task
                title="Record a courier scan"
                why="Picked up makes the order Shipped; Out for delivery and Delivered move it on."
                path={['Sidebar', 'Orders', 'Open the order', 'Courier tracking', 'New tracking status', 'Add tracking event']}
                steps={[
                  { text: <>Choose what happened in <B>New tracking status</B>.</>, pin: pin(L_SCANS, 'scan') },
                  { text: <>Optional: add the <B>Location</B>.</>, pin: pin(L_SCANS, 'location') },
                  { text: <>Click <B>Add tracking event</B>.</>, pin: pin(L_SCANS, 'add') },
                ]}
                result="The scan joins the tracking history and the order follows."
              />
              <Task
                title="Fix a wrong tracking number"
                path={['Sidebar', 'Orders', 'Open the order', 'Courier tracking', 'Edit tracking', 'Save tracking']}
                steps={[
                  { text: <>Click <B>Edit tracking</B>.</>, pin: pin(L_SCANS, 'details') },
                  { text: <>Correct the courier or number, then click <B>Save tracking</B>.</> },
                ]}
              />
            </Tasks>
          </Part>

          <Part title="Cancelling an order" hint="Sidebar → Orders → open the order → Cancel order (top right).">
            <CancelFlow />
            <div className="space-y-6">
              <Screen shot="cancel" legend={L_CANCEL} />
              <Task
                title="Cancel an order"
                why="Possible while it is Awaiting payment, Paid or Processing."
                path={['Sidebar', 'Orders', 'Open the order', 'Cancel order', 'Reason', 'Cancel order']}
                steps={[
                  { text: <>Click <B>Cancel order</B> at the top right of the order.</> },
                  { text: <>Write the <B>Reason</B>.</>, pin: pin(L_CANCEL, 'reason') },
                  { text: <>Click <B>Cancel order</B> to confirm.</>, pin: pin(L_CANCEL, 'confirm') },
                ]}
                result="Stock goes back, the coupon is freed and paid money is refunded. This can’t be undone."
              />
            </div>
          </Part>
        </>
      );
    },
  },

  {
    id: 'products',
    title: 'Products',
    icon: ShoppingBag,
    summary: 'Everything the shop sells, and how to add something new.',
    render: (db) => {
      const active = db.products.filter((p) => p.status === 'active').length;
      const outOf = db.variants.filter((v) => v.isActive && v.stock === 0).length;
      return (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
            <Fact label="Products" value={db.products.length} />
            <Fact label="Live in the shop" value={active} />
            <Fact label="Categories" value={db.categories.length} />
            <Fact label="Sold out" value={outOf} />
          </div>
          <Part title="The Products page" hint="Sidebar → Products.">
            <Screen shot="products" legend={L_PRODUCTS} />
          </Part>
          <Part title="A product’s life" hint="Every product is in one of three states.">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              {[
                { name: 'Draft', note: 'Only admins can see it', dot: 'bg-[#A3A3A3]' },
                { name: 'Active', note: 'Live in the shop', dot: 'bg-[#15803D]' },
                { name: 'Archived', note: 'Taken off the shop', dot: 'bg-danger' },
              ].map((s, i) => (
                <React.Fragment key={s.name}>
                  {i > 0 && <ArrowRight className="hidden sm:block w-5 h-5 text-subtle shrink-0" />}
                  <div className="flex-1 rounded-lg border border-line bg-card p-5">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${s.dot}`} aria-hidden />
                    <p className="mt-2 text-[15px] font-semibold text-ink">{s.name}</p>
                    <p className="text-[13px] text-muted">{s.note}</p>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </Part>
          <Part title="Adding a product" hint="Sidebar → Products → New product.">
            <Screen shot="newproduct" legend={L_NEWPRODUCT} />
            <Tasks>
              <Task
                title="Add a new product"
                path={['Sidebar', 'Products', 'New product', 'Fill in', 'Create product']}
                steps={[
                  { text: <>Fill in <B>Details</B>: the name, category and a description.</>, pin: pin(L_NEWPRODUCT, 'details') },
                  { text: <>In <B>Variants</B>, give each version a name, a price in rupees and the stock. Leave <B>SKU</B> empty and a code is made for you, e.g. EH-CROCHET-MARIGOLD-01.</>, pin: pin(L_NEWPRODUCT, 'variants') },
                  { text: <>Add photo links in <B>Images</B>. The first is the thumbnail.</>, pin: pin(L_NEWPRODUCT, 'images') },
                  { text: <>Click <B>Create product</B>.</>, pin: pin(L_NEWPRODUCT, 'create') },
                ]}
                result="It is saved as a Draft. Check it, then set Status to Active to put it in the shop."
              />
              <Task
                title="Find a product"
                path={['Sidebar', 'Products', 'Search', 'Enter']}
                steps={[
                  { text: <>Type in <B>Search</B> and press Enter, or narrow by <B>Category</B> or <B>Stock</B>.</>, pin: pin(L_PRODUCTS, 'search') },
                  { text: 'Click the product to open it.', pin: pin(L_PRODUCTS, 'row') },
                ]}
              />
            </Tasks>
          </Part>
        </>
      );
    },
  },

  {
    id: 'product',
    title: 'Editing a product',
    icon: Box,
    summary: 'Change details, prices, stock and photos, or take a product off the shop.',
    render: (db) => {
      const p = db.products.find((x) => x.id === 'edit-1') ?? db.products[0];
      return (
        <>
          <Part title="The product page" hint={`Sidebar → Products → click a product${p ? ` (e.g. ${p.name})` : ''}.`}>
            <Screen shot="product" legend={L_PRODUCT} />
          </Part>
          <Part title="Changing stock" hint="Click the stock number of a variant. Pick what happened.">
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { icon: Plus, name: 'Received', when: 'A new batch arrived', eg: '10 + 5 = 15' },
                { icon: Minus, name: 'Remove', when: 'Damaged or lost', eg: '10 − 2 = 8' },
                { icon: Equal, name: 'Recount', when: 'You counted the shelf', eg: 'set to 12' },
              ].map((s) => (
                <div key={s.name} className="rounded-lg border border-line bg-card p-5">
                  <s.icon className="w-5 h-5 text-ink" strokeWidth={1.8} />
                  <p className="mt-3 text-[15px] font-semibold text-ink">{s.name}</p>
                  <p className="text-[13px] text-muted">{s.when}</p>
                  <p className="mt-2 text-[13px] font-medium text-accent tnum">{s.eg}</p>
                </div>
              ))}
            </div>
            <div className="space-y-6">
              <Screen shot="stock" legend={L_STOCK} />
              <Task
                title="Update the stock"
                path={['Sidebar', 'Products', 'Open the product', 'Variants & stock', 'Stock number', 'Save stock']}
                steps={[
                  { text: <>Click the stock number of the variant.</> },
                  { text: <>Choose <B>Received</B>, <B>Remove</B> or <B>Recount</B>.</>, pin: pin(L_STOCK, 'kind') },
                  { text: 'Type the number. Check what the stock becomes underneath.', pin: pin(L_STOCK, 'qty') },
                  { text: <>Click <B>Save stock</B>.</>, pin: pin(L_STOCK, 'save') },
                ]}
                result="Stock can never go below zero. It also goes back up on its own when an order is cancelled."
              />
            </div>
          </Part>
          <Part title="Other changes">
            <Tasks>
              <Task
                title="Put a product in the shop"
                path={['Sidebar', 'Products', 'Open the product', 'Status', 'Active', 'Save details']}
                steps={[
                  { text: <>Set <B>Status</B> to <B>Active</B>.</>, pin: pin(L_PRODUCT, 'status') },
                  { text: <>Click <B>Save details</B>.</>, pin: pin(L_PRODUCT, 'save') },
                ]}
                result="Shoppers can now see and buy it."
              />
              <Task
                title="Change a price"
                path={['Sidebar', 'Products', 'Open the product', 'Variants & stock', 'Edit (pencil)', 'Save variant']}
                steps={[
                  { text: <>In <B>Variants &amp; stock</B>, click the pencil on the variant.</>, pin: pin(L_PRODUCT, 'variants') },
                  { text: <>Change the <B>Price</B> (in rupees), then click <B>Save variant</B>.</> },
                ]}
              />
              <Task
                title="Add a size, colour or set"
                path={['Sidebar', 'Products', 'Open the product', 'Add variant', 'Add variant']}
                steps={[
                  { text: <>Click <B>Add variant</B>.</>, pin: pin(L_PRODUCT, 'addvariant') },
                  { text: <>Give it a name, a price and opening stock. The <B>SKU</B> fills itself in. Click <B>Add variant</B>.</> },
                ]}
              />
              <Task
                title="Add a photo"
                path={['Sidebar', 'Products', 'Open the product', 'Images', 'Image URL', 'Add']}
                steps={[
                  { text: <>In <B>Images</B>, paste the photo link into <B>Image URL</B>.</>, pin: pin(L_PRODUCT, 'images') },
                  { text: <>Optional: describe it in <B>Alt text</B>. Click <B>Add</B>.</> },
                ]}
              />
              <Task
                title="Take a product off the shop"
                path={['Sidebar', 'Products', 'Open the product', 'Archive', 'Archive product']}
                steps={[
                  { text: <>Click <B>Archive</B>.</>, pin: pin(L_PRODUCT, 'archive') },
                  { text: <>Confirm with <B>Archive product</B>.</> },
                ]}
                result="It disappears from the shop. Past orders keep it. Set Status to Active to bring it back."
              />
              <Task
                title="Stop selling one version"
                path={['Sidebar', 'Products', 'Open the product', 'Variants & stock', 'Deactivate', 'Deactivate']}
                steps={[{ text: <>Click the box icon on the variant, then <B>Deactivate</B>.</>, pin: pin(L_PRODUCT, 'variants') }]}
              />
            </Tasks>
          </Part>
        </>
      );
    },
  },

  {
    id: 'categories',
    title: 'Categories',
    icon: FolderTree,
    summary: 'How products are grouped in the shop.',
    render: (db) => (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-10">
          {db.categories
            .filter((c) => !c.parentId)
            .map((c) => (
              <Fact key={c.id} label={c.name} value={`${db.products.filter((p) => p.categoryId === c.id && p.status !== 'archived').length} products`} />
            ))}
        </div>
        <Part title="The Categories page" hint="Sidebar → Categories.">
          <Screen shot="categories" legend={L_CATEGORIES} />
        </Part>
        <Part title="Adding or changing a category" hint="Sidebar → Categories → New category (or the pencil on a row).">
          <Screen shot="category" legend={L_CATEGORY} />
          <Tasks>
            <Task
              title="Add a category"
              path={['Sidebar', 'Categories', 'New category', 'Name', 'Create category']}
              steps={[
                { text: <>Click <B>New category</B>.</>, pin: pin(L_CATEGORIES, 'add') },
                { text: <>Type the <B>Name</B>.</>, pin: pin(L_CATEGORY, 'name') },
                { text: <>Click <B>Create category</B>.</>, pin: pin(L_CATEGORY, 'create') },
              ]}
            />
            <Task
              title="Add a category inside another"
              path={['Sidebar', 'Categories', '+ on the parent', 'Name', 'Create category']}
              steps={[
                { text: <>Click <B>+</B> on the parent category.</>, pin: pin(L_CATEGORIES, 'sub') },
                { text: <>Type the <B>Name</B> and click <B>Create category</B>.</> },
              ]}
            />
            <Task
              title="Hide a category without deleting it"
              path={['Sidebar', 'Categories', 'Edit (pencil)', 'Visible on the storefront', 'Save category']}
              steps={[
                { text: <>Click the pencil on the category.</>, pin: pin(L_CATEGORIES, 'edit') },
                { text: <>Switch off <B>Visible on the storefront</B>, click <B>Save category</B>.</>, pin: pin(L_CATEGORY, 'visible') },
              ]}
            />
            <Task
              title="Delete a category"
              why="Only possible when it has no products and no categories inside it."
              path={['Sidebar', 'Categories', 'Delete (bin)', 'Delete category']}
              steps={[
                { text: <>Click the bin on the category.</>, pin: pin(L_CATEGORIES, 'remove') },
                { text: <>Confirm with <B>Delete category</B>.</> },
              ]}
            />
          </Tasks>
        </Part>
      </>
    ),
  },

  {
    id: 'coupons',
    title: 'Coupons',
    icon: TicketPercent,
    summary: 'Discount codes customers type at checkout.',
    render: (db) => {
      const c = db.coupons.find((x) => x.isActive) ?? db.coupons[0];
      return (
        <>
          {c && (
            <Part title="How a coupon reads" hint={`A real coupon from your store: ${c.code}.`}>
              <div className="grid lg:grid-cols-[minmax(0,380px)_1fr] gap-6 items-center">
                <div className="relative rounded-lg border-2 border-dashed border-line-strong bg-card px-7 py-5">
                  <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-canvas border-2 border-dashed border-line-strong" aria-hidden />
                  <span className="absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-canvas border-2 border-dashed border-line-strong" aria-hidden />
                  <p className="flex items-center gap-2 text-subtle text-[12px]">
                    <BadgePercent className="w-4 h-4" /> Coupon
                  </p>
                  <p className="mt-1 text-[26px] font-semibold tracking-tight text-ink font-mono">{c.code}</p>
                  <p className="text-[15px] text-ink">{c.type === 'percentage' ? `${c.value}% off` : `${money(c.value, { whole: true })} off`}</p>
                  {c.description && <p className="mt-1 text-[13px] text-muted">{c.description}</p>}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Fact label="Minimum order" value={c.minOrderAmount ? money(c.minOrderAmount, { whole: true }) : 'None'} />
                  <Fact label="Most it takes off" value={c.maxDiscount != null ? money(c.maxDiscount, { whole: true }) : 'No cap'} />
                  <Fact label="Uses per customer" value={c.perUserLimit} />
                  <Fact label="Used so far" value={c.usedCount} />
                </div>
              </div>
            </Part>
          )}
          <Part title="The Coupons page" hint="Sidebar → Coupons.">
            <Screen shot="coupons" legend={L_COUPONS} />
          </Part>
          <Part title="Creating a coupon" hint="Sidebar → Coupons → New coupon.">
            <Screen shot="coupon" legend={L_COUPON} />
            <Tasks>
              <Task
                title="Create a coupon"
                path={['Sidebar', 'Coupons', 'New coupon', 'Fill in', 'Create coupon']}
                steps={[
                  { text: <>Type the <B>Code</B>, e.g. DIWALI15.</>, pin: pin(L_COUPON, 'code') },
                  { text: <>Choose <B>Discount type</B> and how much it takes off.</>, pin: pin(L_COUPON, 'type') },
                  { text: <>Set a <B>Minimum order</B> and limits if you want them.</>, pin: pin(L_COUPON, 'min') },
                  { text: <>Optional: <B>Starts</B> and <B>Expires</B> dates.</>, pin: pin(L_COUPON, 'dates') },
                  { text: <>Click <B>Create coupon</B>.</>, pin: pin(L_COUPON, 'create') },
                ]}
              />
              <Task
                title="Pause a coupon"
                why="Switching it off keeps it for later. Deleting removes it for good."
                path={['Sidebar', 'Coupons', 'Edit (pencil)', 'Active', 'Save coupon']}
                steps={[
                  { text: <>Click the pencil on the coupon.</>, pin: pin(L_COUPONS, 'edit') },
                  { text: <>Switch off <B>Active</B>, click <B>Save coupon</B>.</> },
                ]}
              />
            </Tasks>
          </Part>
        </>
      );
    },
  },

  {
    id: 'customers',
    title: 'Customers',
    icon: Users,
    summary: 'Everyone with an account: customers and admins.',
    render: (db) => {
      const customers = db.users.filter((u) => u.role === 'customer');
      const recent = customers.filter((u) => Date.now() - new Date(u.createdAt).getTime() < 30 * 86_400_000).length;
      return (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-10">
            <Fact label="Customers" value={customers.length} />
            <Fact label="Joined in the last 30 days" value={recent} />
            <Fact label="Admins" value={db.users.filter((u) => u.role === 'admin').length} />
          </div>
          <Part title="The Customers page" hint="Sidebar → Customers.">
            <Screen shot="customers" legend={L_CUSTOMERS} />
          </Part>
          <Part title="What you do here">
            <Tasks>
              <Task
                title="See a customer’s orders"
                path={['Sidebar', 'Customers', 'Search', 'Orders (on the row)']}
                steps={[
                  { text: 'Search for the customer by name or email.', pin: pin(L_CUSTOMERS, 'search') },
                  { text: <>Click the orders icon on their row.</>, pin: pin(L_CUSTOMERS, 'row') },
                ]}
                result="The Orders page opens with only their orders."
              />
              <Task
                title="Block an account"
                why="Stops someone from signing in or ordering. You can unblock them any time."
                path={['Sidebar', 'Customers', 'Block (on the row)', 'Block account']}
                steps={[
                  { text: <>Click the block icon on their row.</>, pin: pin(L_CUSTOMERS, 'block') },
                  { text: <>Confirm with <B>Block account</B>.</> },
                ]}
              />
              <Task
                title="Give someone access to this dashboard"
                why="Admins can change every order, product, price and coupon. Give it carefully."
                path={['Sidebar', 'Customers', 'Make admin (on the row)', 'Grant admin']}
                steps={[
                  { text: <>Click the shield icon on their row.</>, pin: pin(L_CUSTOMERS, 'admin') },
                  { text: <>Confirm with <B>Grant admin</B>.</> },
                ]}
              />
            </Tasks>
          </Part>
        </>
      );
    },
  },

  {
    id: 'rules',
    title: 'Store rules',
    icon: ShieldCheck,
    summary: 'What the store always does, and what it never allows.',
    render: () => (
      <>
        <Part title="Orders">
          <Rules>
            <Rule icon={CreditCard} rule="Only a payment makes an order “Paid”" why="You can’t mark an order paid yourself." />
            <Rule icon={ArrowRight} rule="Orders only move forward" why="No going back a step, no skipping ahead." />
            <Rule icon={Ban} rule="Cancel only before it ships" why="Once the courier has it, it can’t be cancelled." warn />
            <Rule icon={Undo2} rule="Cancelling puts things back" why="Stock returns, the coupon is freed, paid money is refunded." />
            <Rule icon={Truck} rule="Late courier scans never move an order back" why="They are kept in the history but marked “not applied”." />
            <Rule icon={Tag} rule="A tracking number is used once per courier" why="Two parcels can’t share one number." />
          </Rules>
        </Part>
        <Part title="Products and stock">
          <Rules>
            <Rule icon={ShoppingBag} rule="Shoppers only see Active products" why="Drafts and archived products stay hidden." />
            <Rule icon={Minus} rule="Stock never goes below zero" why="You can’t remove what isn’t on the shelf." />
            <Rule icon={Tag} rule="Every SKU is one of a kind" why="Made for you if left empty; a code you type can’t already be in use." />
            <Rule icon={Box} rule="An Active product needs a variant on sale" why="Something has to be buyable." />
            <Rule icon={FolderTree} rule="Only empty categories can be deleted" why="Move the products out first, or hide the category." />
          </Rules>
        </Part>
        <Part title="Money, coupons and people">
          <Rules>
            <Rule icon={Wallet} rule="Revenue counts paid orders only" why="Unpaid and cancelled orders never count." />
            <Rule icon={Truck} rule="Shipping is ₹79, free from ₹999" why="Worked out on the order after any discount." />
            <Rule icon={TicketPercent} rule="Every coupon code is one of a kind" why="A percentage coupon takes off at most 100%." />
            <Rule icon={ShieldCheck} rule="You can’t lock yourself out" why="You can’t block yourself or remove your own admin access." />
            <Rule icon={Package} rule="Low stock means 5 or fewer" why="Those products show on the Overview." />
          </Rules>
        </Part>
        <Part title="Colours">
          <Colours />
        </Part>
      </>
    ),
  },
];
