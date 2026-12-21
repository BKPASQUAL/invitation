'use client';

import React from 'react';
import { Heart, MapPin, Phone } from 'lucide-react';
import Image from 'next/image';
import { wedding } from '@/data/wedding';
import { buttonOutline, directionsUrl, Heart as SoftHeart, Reveal, Section, SectionTitle } from './ui';

/* ---------- Bride & Groom ---------- */

type CirclePhoto = { src: string; face: number[]; zoom: number; aspect: number };
type NameArt = { src: string; width: number; height: number; shift?: number };

// A name drawn with the lettering from the printed card
const NameImage: React.FC<{ name: string; art: NameArt; className: string }> = ({ name, art, className }) => (
  <Image src={art.src} alt={name} width={art.width} height={art.height} className={`w-auto ${className}`} />
);

// Places the photo so the face sits in the middle of the circle, without leaving gaps at the edges
const circleCrop = ({ face: [fx, fy], zoom, aspect }: CirclePhoto): React.CSSProperties => {
  const clamp = (v: number, min: number) => Math.min(0, Math.max(min, v));
  const left = clamp(0.5 - fx * zoom, 1 - zoom);
  const top = clamp(0.5 - fy * zoom * aspect, 1 - zoom * aspect);
  return {
    position: 'absolute',
    maxWidth: 'none',
    width: `${zoom * 100}%`,
    height: `${zoom * aspect * 100}%`,
    left: `${left * 100}%`,
    top: `${top * 100}%`,
  };
};

const PersonCard: React.FC<{
  role: string;
  person: { name: string; parents: string; nameArt: NameArt; photo: CirclePhoto };
}> = ({ role, person }) => (
  <div className="flex flex-col items-center rounded-3xl border border-blush-200 bg-white px-6 py-10 text-center shadow-xl shadow-blush-100">
    <div className="relative h-36 w-36 overflow-hidden rounded-full border-4 border-white shadow-md ring-2 ring-blush-300">
      <Image
        src={person.photo.src}
        alt={person.name}
        width={600}
        height={Math.round(600 * person.photo.aspect)}
        sizes="320px"
        loading="eager"
        style={circleCrop(person.photo)}
      />
    </div>
    {/* The left padding balances the letter-spacing after the last letter */}
    <p className="mt-6 pl-[0.35em] text-[11px] uppercase tracking-[0.35em] text-blush-500">{role}</p>
    <h3 className="mt-3 w-fit" style={{ transform: `translateX(${person.nameArt.shift ?? 0}%)` }}>
      <NameImage name={person.name} art={person.nameArt} className="mx-auto h-12 sm:h-14" />
    </h3>
    <p className="mt-3 text-sm font-medium text-ink-soft">{person.parents}</p>
  </div>
);

export const Couple: React.FC = () => (
  <Section id="couple">
    <SectionTitle title="The Bride & Groom" />
    <Reveal className="relative grid gap-6 sm:grid-cols-2">
      <PersonCard role="The Bride" person={wedding.bride} />
      <PersonCard role="The Groom" person={wedding.groom} />
      <div className="absolute left-1/2 top-1/2 hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-blush-300 bg-white shadow-md sm:flex">
        <Heart className="h-4 w-4 fill-blush-500 text-blush-500" />
      </div>
    </Reveal>
  </Section>
);

/* ---------- Events ---------- */

export const Events: React.FC = () => (
  <Section id="events">
    <SectionTitle eyebrow="Join us in celebration" title="Our Wedding Day" subtitle={wedding.dateLabel} />
    <div className="relative mx-auto max-w-xl">
      <span className="absolute bottom-6 left-[1.15rem] top-6 w-px bg-blush-300" />
      <div className="space-y-5">
        {wedding.events.map((e, i) => (
          <Reveal key={e.title} delay={i * 0.08}>
            <div className="relative flex gap-5">
              <span className="relative z-10 mt-5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blush-300 bg-white">
                <SoftHeart className="h-4 w-4 text-blush-400" />
              </span>
              <div className="flex-1 rounded-2xl border border-blush-200 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.25em] text-blush-600">{e.time}</p>
                <p className="mt-1 font-serif text-2xl text-ink">{e.title}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </Section>
);

/* ---------- Venue ---------- */

export const Venue: React.FC = () => (
  <Section id="venue" tint>
    <SectionTitle eyebrow="The venue" title="Find Us" />
    <Reveal className="text-center">
      <div className="overflow-hidden rounded-3xl border border-blush-200 shadow-xl shadow-blush-100">
        <iframe
          title="Venue map"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(wedding.venue.mapQuery)}&z=15&output=embed`}
          className="block h-72 w-full sm:h-80"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <p className="mt-6 font-serif text-3xl text-ink">{wedding.venue.name}</p>
      <p className="mt-1 text-sm text-ink-soft">{wedding.venue.address}</p>
      <a href={directionsUrl()} target="_blank" rel="noreferrer" className={`${buttonOutline} mt-6`}>
        <MapPin className="h-4 w-4 text-blush-500" /> Get directions
      </a>
    </Reveal>
  </Section>
);

/* ---------- Dress code ---------- */

export const DressCode: React.FC = () => (
  <Section id="dress-code">
    <SectionTitle eyebrow="What to wear" title="Dress Code" />
    <Reveal className="mx-auto max-w-md rounded-3xl border border-blush-200 bg-white px-6 py-8 text-center shadow-xl shadow-blush-100">
      <p className="font-serif text-2xl lining-nums text-ink sm:text-3xl">{wedding.dressCode.title}</p>
      <p className="mt-2 text-sm text-ink-soft">{wedding.dressCode.note}</p>
    </Reveal>
  </Section>
);

/* ---------- Contact ---------- */

export const Contact: React.FC = () => (
  <Section>
    <SectionTitle eyebrow="Reach out to us" title="Contact Us" />
    <Reveal className="mx-auto max-w-md space-y-3">
      {wedding.contacts.map((c) => (
        <a
          key={c.label}
          href={`tel:${c.phone.replace(/\s/g, '')}`}
          className="flex items-center justify-between rounded-2xl border border-blush-200 bg-white px-5 py-4 shadow-sm transition hover:border-blush-400"
        >
          <span className="text-ink-soft">{c.label}</span>
          <span className="flex items-center gap-2 font-medium text-ink">
            <Phone className="h-4 w-4 text-blush-500" /> {c.phone}
          </span>
        </a>
      ))}
    </Reveal>
  </Section>
);

/* ---------- Footer ---------- */

export const Footer: React.FC = () => {
  const share = async () => {
    const data = { title: `${wedding.bride.name} & ${wedding.groom.name}`, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(data.url);
    } catch {
      // Share cancelled
    }
  };

  return (
    <footer className="bg-blush-100 px-4 pb-32 pt-16 text-center">
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-rose">
        <NameImage name={wedding.bride.name} art={wedding.bride.nameArt} className="h-10 sm:h-14" />
        <span className="font-trajan text-2xl sm:text-3xl">&amp;</span>
        <NameImage name={wedding.groom.name} art={wedding.groom.nameArt} className="h-10 sm:h-14" />
      </p>
      <p className="mt-3 text-sm text-ink-soft">With love & the blessings of our families</p>
      <button type="button" onClick={share} className={`${buttonOutline} mt-7`}>
        Share this invitation
      </button>
    </footer>
  );
};
