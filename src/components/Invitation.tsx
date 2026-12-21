'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Cover } from '@/components/Cover';
import { Hero } from '@/components/Hero';
import { Couple, Events, DressCode, Venue, Contact, Footer } from '@/components/Sections';
import { Rsvp } from '@/components/Rsvp';
import { Memories } from '@/components/Memories';
import { BottomNav, MusicButton } from '@/components/Controls';
import { FallingHearts } from '@/components/ui';

// The whole invitation. guestName comes from the link, e.g. /Bawantha
export const Invitation: React.FC<{ guestName?: string }> = ({ guestName = '' }) => {
  const [opened, setOpened] = useState(false);
  const [playing, setPlaying] = useState(false);

  // Keep the page from scrolling behind the cover
  useEffect(() => {
    document.body.style.overflow = opened ? '' : 'hidden';
  }, [opened]);

  const open = () => {
    setOpened(true);
    setPlaying(true);
    window.scrollTo(0, 0);
  };

  return (
    <main className="relative">
      <AnimatePresence>{!opened && <Cover onOpen={open} guestName={guestName} />}</AnimatePresence>

      <Hero guestName={guestName} />
      <Couple />
      <Memories />
      <Events />
      <Venue />
      <DressCode />
      <Rsvp guestName={guestName} />
      <Contact />
      <Footer />

      {opened && (
        <>
          <FallingHearts />
          <BottomNav />
          <MusicButton playing={playing} onToggle={() => setPlaying((p) => !p)} />
        </>
      )}
    </main>
  );
};
