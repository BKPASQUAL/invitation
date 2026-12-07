'use client';

import React, { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  ImageIcon,
  Loader2,
  MessageCircle,
  Share2,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { wedding } from '@/data/wedding';
import { buttonOutline, buttonSolid } from '@/components/ui';
import { CoupleArt } from '@/components/CoupleArt';
import { drawInviteCard } from '@/lib/inviteCard';
import { guestPath } from '@/lib/guestLink';

// The guest list is kept in this browser only. Use "Download list" to back it up.

type Guest = { id: string; name: string; count: number; phone: string };

const STORAGE_KEY = 'invite-guest-list';
const CHANGE_EVENT = 'guest-list-change';

const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
};

const readRaw = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '[]';
  } catch {
    return '[]';
  }
};

const save = (guests: Guest[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guests));
  } catch {
    alert('Could not save in this browser. Please download the list to keep it.');
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const parse = (raw: string): Guest[] => {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const linkFor = (g: Guest) => `${window.location.origin}${guestPath(g.name, g.count)}`;

const messageFor = (g: Guest) =>
  `Dear ${g.name},\n\nWith great joy, ${wedding.bride.name} & ${wedding.groom.name} invite you to their wedding on ${wedding.dateLabel} at ${wedding.venue.name}.\n\nPlease open your invitation here:\n${linkFor(g)}`;

// WhatsApp needs digits with country code, e.g. 0771234567 -> 94771234567
const waNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('0') ? `94${digits.slice(1)}` : digits;
};

const openWhatsApp = (g: Guest) => {
  const to = g.phone ? waNumber(g.phone) : '';
  window.open(`https://wa.me/${to}?text=${encodeURIComponent(messageFor(g))}`, '_blank');
};

const fileName = (g: Guest) =>
  `invitation-${g.name.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'guest'}.png`;

const downloadBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/* ---------- Card preview & share ---------- */

const CardDialog: React.FC<{ guest: Guest; blob: Blob | null; onClose: () => void }> = ({ guest, blob, onClose }) => {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]);
  const [note, setNote] = useState('');

  const share = async () => {
    if (!blob) return;
    const file = new File([blob], fileName(guest), { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: messageFor(guest) });
      } catch {
        // Share cancelled
      }
    } else {
      // Computers usually can't share pictures to WhatsApp directly
      downloadBlob(blob, fileName(guest));
      openWhatsApp(guest);
      setNote('The card was downloaded. Attach it in the WhatsApp chat that just opened.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Invitation card for ${guest.name}`}
    >
      <div
        className="relative flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-ink shadow"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-blush-50 p-4">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={`Invitation card for ${guest.name}`} className="max-h-[60vh] w-auto rounded-xl shadow-lg" />
          ) : (
            <div className="flex h-72 items-center gap-2 text-sm text-ink-soft">
              <Loader2 className="h-4 w-4 animate-spin" /> Making the card…
            </div>
          )}
        </div>
        <div className="space-y-2 p-4">
          <button type="button" onClick={share} disabled={!blob} className={`${buttonSolid} w-full disabled:opacity-50`}>
            <Share2 className="h-4 w-4" /> Share card
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => blob && downloadBlob(blob, fileName(guest))}
              disabled={!blob}
              className={`${buttonOutline} disabled:opacity-50`}
            >
              <Download className="h-4 w-4 text-blush-500" /> Download
            </button>
            <button type="button" onClick={() => openWhatsApp(guest)} className={buttonOutline}>
              <MessageCircle className="h-4 w-4 text-green-600" /> Send link
            </button>
          </div>
          {note && <p className="pt-1 text-center text-xs text-ink-soft">{note}</p>}
        </div>
      </div>
    </div>
  );
};

/* ---------- Page ---------- */

export default function GuestsPage() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => '[]');
  const guests = useMemo(() => parse(raw), [raw]);

  const [name, setName] = useState('');
  const [count, setCount] = useState(2);
  const [phone, setPhone] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [card, setCard] = useState<{ guest: Guest; blob: Blob | null } | null>(null);
  const artRef = useRef<HTMLDivElement>(null);

  const totalPeople = guests.reduce((sum, g) => sum + (g.count || 1), 0);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    save([{ id: crypto.randomUUID(), name: trimmed, count, phone: phone.trim() }, ...guests]);
    setName('');
    setPhone('');
  };

  const remove = (g: Guest) => {
    if (confirm(`Remove ${g.name} from the list?`)) save(guests.filter((x) => x.id !== g.id));
  };

  const copy = async (g: Guest) => {
    try {
      await navigator.clipboard.writeText(linkFor(g));
      setCopied(g.id);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      prompt('Copy this link:', linkFor(g));
    }
  };

  const showCard = async (g: Guest) => {
    setCard({ guest: g, blob: null });
    try {
      const blob = await drawInviteCard({
        guestName: g.name,
        count: g.count,
        art: artRef.current?.querySelector('svg') ?? null,
      });
      setCard((c) => (c?.guest.id === g.id ? { guest: g, blob } : c));
    } catch {
      alert('Sorry, the card could not be made in this browser.');
      setCard(null);
    }
  };

  const download = () => {
    const rows = [['Name', 'Guests', 'Phone', 'Link'], ...guests.map((g) => [g.name, g.count, g.phone, linkFor(g)])];
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }), 'guest-list.csv');
  };

  // Load a list saved earlier with "Download list"
  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const lines = (await file.text()).replace(/^﻿/, '').split(/\r?\n/).slice(1);
    const cells = (line: string) =>
      [...line.matchAll(/"((?:[^"]|"")*)"|([^,]+)/g)].map((m) => (m[1] ?? m[2] ?? '').replace(/""/g, '"'));
    const loaded: Guest[] = lines
      .map(cells)
      .filter((c) => c[0]?.trim())
      .map((c) => ({ id: crypto.randomUUID(), name: c[0].trim(), count: Number(c[1]) || 0, phone: c[2] ?? '' }));
    const known = new Set(guests.map((g) => g.name.toLowerCase()));
    save([...guests, ...loaded.filter((g) => !known.has(g.name.toLowerCase()))]);
  };

  const field =
    'w-full rounded-xl border border-blush-200 bg-white px-4 py-3 text-ink outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-100';
  const iconBtn =
    'flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-blush-200 bg-white text-ink transition hover:bg-blush-50';

  // The guest's link with a Copy button (shown short, copied in full)
  const linkBox = (g: Guest) => (
    <div className="flex items-center gap-2">
      <input
        readOnly
        value={`${window.location.host}${decodeURI(guestPath(g.name, g.count))}`}
        title={linkFor(g)}
        onFocus={(e) => e.target.select()}
        aria-label={`Invitation link for ${g.name}`}
        className="w-full min-w-0 flex-1 truncate rounded-lg border border-blush-200 bg-blush-50 px-3 py-2 text-xs text-ink outline-none focus:border-blush-400"
      />
      <button type="button" onClick={() => copy(g)} className={`${buttonOutline} shrink-0 px-3! py-2! text-xs!`}>
        {copied === g.id ? (
          <>
            <Check className="h-4 w-4 text-green-600" /> Copied
          </>
        ) : (
          <>
            <Copy className="h-4 w-4 text-blush-500" /> Copy link
          </>
        )}
      </button>
    </div>
  );

  const actions = (g: Guest, align: string) => (
    <div className={`flex gap-2 ${align}`}>
      <button type="button" onClick={() => showCard(g)} className={`${buttonSolid} px-4! py-2! text-xs!`} title="Invitation card picture">
        <ImageIcon className="h-4 w-4" /> Card
      </button>
      <div className="flex gap-2">
        <button type="button" onClick={() => openWhatsApp(g)} className={iconBtn} aria-label={`Send link to ${g.name} on WhatsApp`} title="Send link on WhatsApp">
          <MessageCircle className="h-4 w-4 text-green-600" />
        </button>
        <a href={linkFor(g)} target="_blank" rel="noreferrer" className={iconBtn} aria-label={`Preview invitation for ${g.name}`} title="Preview">
          <Eye className="h-4 w-4" />
        </a>
        <button type="button" onClick={() => remove(g)} className={iconBtn} aria-label={`Remove ${g.name}`} title="Remove">
          <Trash2 className="h-4 w-4 text-blush-600" />
        </button>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-linear-to-b from-blush-50 to-white px-4 py-12">
      {/* Drawing used inside the card picture */}
      <div ref={artRef} className="hidden" aria-hidden="true">
        <CoupleArt />
      </div>

      <div className="mx-auto max-w-6xl">
        <header className="text-center">
          <p className="text-[11px] uppercase tracking-[0.35em] text-blush-500">Guest list</p>
          <h1 className="mt-2 font-script text-4xl text-ink sm:text-5xl">
            {wedding.bride.name} & {wedding.groom.name}
          </h1>
          <p className="mt-3 text-sm text-ink-soft">
            Add each guest, then share their personal invitation card or link. Their name appears on both.
          </p>
        </header>

        <form
          onSubmit={add}
          className="mt-10 grid gap-3 rounded-3xl border border-blush-200 bg-white p-5 shadow-lg shadow-blush-100 sm:grid-cols-[1fr_7rem_10rem_auto] sm:items-end"
        >
          <label className="block text-xs tracking-wider text-ink-soft">
            Guest name
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Bawantha" className={`${field} mt-1.5`} />
          </label>
          <label className="block text-xs tracking-wider text-ink-soft">
            People
            <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={`${field} mt-1.5`}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs tracking-wider text-ink-soft">
            WhatsApp (optional)
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="077 123 4567" inputMode="tel" className={`${field} mt-1.5`} />
          </label>
          <button type="submit" className={`${buttonSolid} h-12.5`}>
            <UserPlus className="h-4 w-4" /> Add
          </button>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            <span className="font-medium text-ink">{guests.length}</span> invitations ·{' '}
            <span className="font-medium text-ink">{totalPeople}</span> people
          </p>
          <div className="flex gap-2">
            <label className={`${buttonOutline} px-4! py-2!`}>
              <Upload className="h-4 w-4 text-blush-500" /> Load list
              <input type="file" accept=".csv,text/csv" onChange={upload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={download}
              disabled={!guests.length}
              className={`${buttonOutline} px-4! py-2! disabled:opacity-40`}
            >
              <Download className="h-4 w-4 text-blush-500" /> Download list
            </button>
          </div>
        </div>

        {guests.length > 0 ? (
          <>
            {/* Computers and tablets: table */}
            <div className="mt-4 hidden overflow-hidden rounded-2xl border border-blush-200 bg-white shadow-sm md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-blush-50 text-[11px] uppercase tracking-[0.15em] text-ink-soft">
                  <tr>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 text-center font-medium">People</th>
                    <th className="px-4 py-3 font-medium">WhatsApp</th>
                    <th className="px-4 py-3 font-medium">Invitation link</th>
                    <th className="px-4 py-3 text-right font-medium">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blush-100">
                  {guests.map((g, i) => (
                    <tr key={g.id} className="hover:bg-blush-50/50">
                      <td className="px-4 py-3 text-ink-soft">{guests.length - i}</td>
                      <td className="max-w-56 truncate px-4 py-3 font-serif text-lg text-ink">{g.name}</td>
                      <td className="px-4 py-3 text-center text-ink">{g.count}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{g.phone || '—'}</td>
                      <td className="px-4 py-3">{linkBox(g)}</td>
                      <td className="px-4 py-3">{actions(g, 'justify-end')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones: one card per guest */}
            <ul className="mt-4 space-y-3 md:hidden">
              {guests.map((g, i) => (
                <li key={g.id} className="rounded-2xl border border-blush-200 bg-white p-4 shadow-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 truncate font-serif text-xl text-ink">
                      <span className="mr-2 text-sm text-ink-soft">{guests.length - i}.</span>
                      {g.name}
                    </p>
                    <p className="shrink-0 text-xs text-ink-soft">
                      {g.count} {g.count === 1 ? 'person' : 'people'}
                    </p>
                  </div>
                  {g.phone && <p className="mt-0.5 text-xs text-ink-soft">WhatsApp: {g.phone}</p>}
                  <div className="mt-3">{linkBox(g)}</div>
                  <div className="mt-3">{actions(g, 'justify-between')}</div>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-10 text-center text-sm text-ink-soft">No guests yet. Add your first guest above.</p>
        )}

        <p className="mt-12 text-center text-xs text-ink-soft">
          This list is saved in this browser only. Use “Download list” to keep a copy or move it to another device.
        </p>
      </div>

      {card && <CardDialog guest={card.guest} blob={card.blob} onClose={() => setCard(null)} />}
    </main>
  );
}
