'use client';

import React from 'react';
import Image from 'next/image';
import { CoupleArt } from './CoupleArt';
import { motion } from 'framer-motion';
import { wedding } from '@/data/wedding';
import { FallingHearts, Feather } from './ui';

export const Cover: React.FC<{ onOpen: () => void; guestName?: string }> = ({ onOpen, guestName }) => (
  <motion.div
    key="cover"
    exit={{ opacity: 0, y: -40, transition: { duration: 0.8, ease: 'easeInOut' } }}
    className="no-scrollbar fixed inset-0 z-50 flex justify-center overflow-y-auto overflow-x-hidden bg-linear-to-b from-blush-100 via-white to-blush-100 p-4"
  >
    {/* Background decorations, clipped to the screen so they never cause scrolling */}
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blush-200/60 blur-3xl" />
      <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-blush-200/60 blur-3xl" />
      <Feather className="absolute -left-4 top-16 h-56 w-20 -rotate-25 text-blush-200 sm:left-[12%]" />
      <Feather className="absolute -right-2 bottom-10 h-64 w-24 rotate-30 text-blush-200 sm:right-[12%]" />
      <FallingHearts className="absolute" />
    </div>

    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.9 }}
      aria-label="Open the invitation"
      className="relative z-40 my-auto w-full max-w-sm shrink-0 cursor-pointer rounded-b-[2rem] rounded-t-[12rem] border border-blush-300 bg-white/85 px-6 pb-8 pt-14 text-center [@media(max-height:700px)]:pb-6 [@media(max-height:700px)]:pt-10 shadow-2xl shadow-blush-300/40 backdrop-blur-sm"
    >
      <span className="pointer-events-none absolute inset-2.5 rounded-b-[1.6rem] rounded-t-[11.5rem] border border-blush-200" />

      {guestName && (
        <div className="mb-5">
          <p className="text-[10px] uppercase tracking-[0.35em] text-blush-500">To</p>
          <p className="mt-1 break-words font-serif text-2xl italic text-ink">{guestName}</p>
          <span className="mx-auto mt-3 block h-px w-16 bg-blush-300" />
        </div>
      )}

      <p className="text-[10px] uppercase tracking-[0.35em] text-ink-soft">Together with their families</p>

      {/* Names artwork taken from the printed card */}
      <h1 className="mt-4">
        <Image src="/images/names.png" alt={`${wedding.bride.name} & ${wedding.groom.name}`} width={1327} height={774} priority className="mx-auto h-auto w-48 sm:w-56" />
      </h1>

      <p className="mt-3 font-serif text-base italic text-ink-soft">
        request the pleasure of your company at their marriage
      </p>
      <p className="mt-2 text-sm tracking-[0.3em] text-blush-600">{wedding.dateShort}</p>

      <CoupleArt className="mx-auto mt-3 h-44 w-auto sm:h-52 [@media(max-height:700px)]:h-28" />

      <span className="soft-float mt-6 inline-block rounded-full border border-blush-400 px-6 py-2 text-[11px] uppercase tracking-[0.3em] text-ink">
        Tap to open
      </span>
    </motion.button>
  </motion.div>
);
