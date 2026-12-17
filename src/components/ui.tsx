'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { wedding } from '@/data/wedding';

/* ---------- Links ---------- */

const toCalendarStamp = (d: Date) => d.toISOString().replace(/-|:|\.\d{3}/g, '');

export const calendarUrl = () => {
  const start = new Date(wedding.date);
  const end = new Date(start.getTime() + 6 * 3600 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Wedding of ${wedding.bride.name} & ${wedding.groom.name}`,
    dates: `${toCalendarStamp(start)}/${toCalendarStamp(end)}`,
    location: `${wedding.venue.name}, ${wedding.venue.address}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const directionsUrl = () =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(wedding.venue.mapQuery)}`;

/* ---------- Feather ---------- */

export const Feather: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg viewBox="0 0 40 120" className={className} style={style} aria-hidden="true">
    <path
      d="M20 3 C33 18 36 52 27 88 C25 96 22 102 20 106 C18 102 15 96 13 88 C4 52 7 18 20 3Z"
      fill="currentColor"
    />
    <path d="M20 40 L31 29 M20 58 L8 47 M20 76 L29 67 M20 90 L13 84" stroke="#fff" strokeWidth="1.6" />
    <path d="M20 8 Q21.5 60 20 117" stroke="#d08c9c" strokeWidth="1.1" fill="none" strokeLinecap="round" />
  </svg>
);

/* ---------- Falling hearts ---------- */

export const Heart: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg viewBox="0 0 24 22" className={className} style={style} aria-hidden="true">
    <path
      d="M12 21s-7.5-4.7-10-9.3C.2 8.3 1.8 3.5 6.2 2.6 8.8 2.1 10.8 3.4 12 5.3c1.2-1.9 3.2-3.2 5.8-2.7 4.4.9 6 5.7 4.2 9.1C19.5 16.3 12 21 12 21Z"
      fill="currentColor"
    />
    {/* Soft shine */}
    <path d="M6.5 6.2c-1.3.5-2 1.7-2 3" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.8" />
  </svg>
);

// Fixed positions so server and client render the same thing
const HEARTS = [
  { left: '4%', size: 16, duration: 22, delay: -2, tone: 'text-blush-300/70' },
  { left: '14%', size: 11, duration: 27, delay: -15, tone: 'text-blush-200' },
  { left: '26%', size: 14, duration: 24, delay: -8, tone: 'text-blush-400/50' },
  { left: '39%', size: 10, duration: 30, delay: -21, tone: 'text-blush-300/60' },
  { left: '52%', size: 15, duration: 25, delay: -5, tone: 'text-blush-200' },
  { left: '63%', size: 12, duration: 28, delay: -12, tone: 'text-blush-300/70' },
  { left: '75%', size: 17, duration: 23, delay: -18, tone: 'text-blush-400/45' },
  { left: '86%', size: 11, duration: 29, delay: -9, tone: 'text-blush-200' },
  { left: '95%', size: 14, duration: 26, delay: -24, tone: 'text-blush-300/60' },
];

export const FallingHearts: React.FC<{ className?: string }> = ({ className = 'fixed' }) => (
  <div aria-hidden="true" className={`pointer-events-none inset-0 z-30 overflow-hidden ${className}`}>
    {HEARTS.map((h, i) => (
      <Heart
        key={i}
        className={`falling ${h.tone}`}
        style={{
          left: h.left,
          width: h.size,
          height: h.size,
          animationDuration: `${h.duration}s`,
          animationDelay: `${h.delay}s`,
        }}
      />
    ))}
  </div>
);

/* ---------- Section pieces ---------- */

export const Section: React.FC<{
  id?: string;
  tint?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ id, tint, className = '', children }) => (
  <section
    id={id}
    className={`scroll-mt-4 px-4 py-20 sm:py-24 ${tint ? 'bg-blush-50' : 'bg-white'} ${className}`}
  >
    <div className="mx-auto max-w-4xl">{children}</div>
  </section>
);

export const SectionTitle: React.FC<{ eyebrow?: string; eyebrowClass?: string; title: string; subtitle?: string }> = ({
  eyebrow,
  eyebrowClass = 'text-blush-500',
  title,
  subtitle,
}) => (
  <Reveal className="mb-12 text-center">
    {eyebrow && <p className={`mb-3 text-[11px] uppercase tracking-[0.35em] ${eyebrowClass}`}>{eyebrow}</p>}
    <h2 className="font-serif text-3xl font-medium uppercase tracking-wide text-ink sm:text-4xl">{title}</h2>
    {subtitle && <p className="mt-2 text-sm text-ink-soft">{subtitle}</p>}
    <div className="mx-auto mt-5 flex w-32 items-center gap-2">
      <span className="h-px flex-1 bg-blush-300" />
      <Heart className="h-3.5 w-3.5 text-blush-400" />
      <span className="h-px flex-1 bg-blush-300" />
    </div>
  </Reveal>
);

export const Reveal: React.FC<{ className?: string; delay?: number; children: React.ReactNode }> = ({
  className,
  delay = 0,
  children,
}) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-60px' }}
    transition={{ duration: 0.7, delay }}
  >
    {children}
  </motion.div>
);

export const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-all cursor-pointer';
export const buttonSolid = `${buttonBase} bg-blush-600 text-white shadow-lg shadow-blush-300/50 hover:bg-[#a65d6f]`;
export const buttonOutline = `${buttonBase} border border-blush-300 bg-white text-ink shadow-sm hover:border-blush-400 hover:bg-blush-50`;
