'use client';

import React, { useState } from 'react';
import { Check, CheckCheck, Loader2, Send } from 'lucide-react';
import { saveReply } from '@/app/rsvpActions';
import { wedding } from '@/data/wedding';
import { MAX_NAME, MAX_WISHES } from '@/lib/guestTypes';
import { buttonOutline, buttonSolid, Reveal, SectionTitle } from './ui';

// Circle that shows a tick when its answer is chosen
const Tick: React.FC<{ on: boolean }> = ({ on }) => (
  <span
    aria-hidden="true"
    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
      on ? 'border-white bg-white text-blush-600' : 'border-blush-300 bg-white'
    }`}
  >
    {on && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}
  </span>
);

export const Rsvp: React.FC<{ guestName: string }> = ({ guestName }) => {
  const [name, setName] = useState(guestName);
  const [attending, setAttending] = useState(true);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === 'saving') return;
    // WhatsApp buttons carry a phone number; "Send reply" has none and only saves on the site
    const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const phone = (button?.value ?? '').replace(/\D/g, '');

    setStatus('saving');
    // A slow or failed save must not stop the guest from replying on WhatsApp
    const tooSlow = new Promise<{ ok: boolean }>((done) => setTimeout(() => done({ ok: false }), 12000));
    const { ok } = await Promise.race([
      saveReply({ linkName: guestName, name, attending, message }).catch(() => ({ ok: false })),
      tooSlow,
    ]);
    setStatus(ok ? 'saved' : 'failed');
    if (!phone) return;

    const lines = [
      `RSVP – ${wedding.bride.name} & ${wedding.groom.name}`,
      `Name: ${name.trim()}`,
      attending ? 'Attending: Yes' : 'Attending: Sorry, can’t make it',
      message.trim() && `Wishes: ${message.trim()}`,
    ].filter(Boolean);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
    // Same tab, so pop-up blockers can't stop it (on phones this opens the WhatsApp app)
    window.location.href = url;
  };

  // Changing an answer means it has to be sent again
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    if (status !== 'saving') setStatus('idle');
  };

  const field =
    'w-full rounded-xl border border-blush-200 bg-white px-4 py-3 text-ink outline-none transition focus:border-blush-400 focus:ring-2 focus:ring-blush-100';
  const label = 'mb-1.5 block text-xs tracking-wider text-ink-soft';
  const choice = (active: boolean) =>
    `flex items-center justify-center gap-2 rounded-xl border px-2 py-3 text-sm transition cursor-pointer ${
      active ? 'border-blush-600 bg-blush-600 text-white shadow-md shadow-blush-200' : 'border-blush-200 bg-white text-ink hover:bg-blush-50'
    }`;

  return (
    <section id="rsvp" className="scroll-mt-4 bg-gradient-to-b from-blush-50 to-blush-100 px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-md">
        <SectionTitle
          eyebrow={`Kindly respond by ${wedding.rsvpBy}`}
          eyebrowClass="font-semibold text-[#9c4a5d]"
          title="Will You Join Us?"
          subtitle="Your reply reaches the family straight away"
        />
        <Reveal>
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label htmlFor="rsvp-name" className={label}>Your name</label>
              <input id="rsvp-name" required maxLength={MAX_NAME} value={name} onChange={(e) => change(setName)(e.target.value)} className={field} />
            </div>

            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Will you attend?">
              <button type="button" role="radio" aria-checked={attending} onClick={() => change(setAttending)(true)} className={choice(attending)}>
                <Tick on={attending} /> Joyfully accept
              </button>
              <button type="button" role="radio" aria-checked={!attending} onClick={() => change(setAttending)(false)} className={choice(!attending)}>
                <Tick on={!attending} /> Regretfully decline
              </button>
            </div>

            <div>
              <label htmlFor="rsvp-message" className={label}>Your wishes for the couple (optional)</label>
              <textarea id="rsvp-message" rows={3} maxLength={MAX_WISHES} value={message} onChange={(e) => change(setMessage)(e.target.value)} className={`${field} resize-none`} />
            </div>

            <button type="submit" disabled={status === 'saving'} className={`${buttonSolid} w-full py-3.5 disabled:opacity-70`}>
              {status === 'saving' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {status === 'saving' ? 'Sending…' : 'Send reply'}
            </button>

            <div role="status">
              {status === 'saved' && (
                <p className="flex items-center justify-center gap-2 rounded-xl bg-green-50 px-4 py-3 text-center text-sm text-green-700 ring-1 ring-green-200">
                  <CheckCheck className="h-4 w-4 shrink-0" /> Thank you! Your reply has been received.
                </p>
              )}
              {status === 'failed' && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-sm text-red-700 ring-1 ring-red-200">
                  Sorry, your reply could not be saved. Please try again, or send it on WhatsApp below.
                </p>
              )}
            </div>

            <div>
              <p className={`${label} text-center`}>Or reply on WhatsApp</p>
              <div className="grid grid-cols-2 gap-3">
                {wedding.contacts.map((c) => (
                  <button key={c.phone} type="submit" value={c.phone} disabled={status === 'saving'} className={`${buttonOutline} whitespace-nowrap px-3! disabled:opacity-60`}>
                    <Send className="h-4 w-4 shrink-0 text-green-600" /> Send to {c.label}
                  </button>
                ))}
              </div>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
};
