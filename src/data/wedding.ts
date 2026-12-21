// All invitation details live here. Edit this file to change names, dates, venue or contacts.

export const wedding = {
  bride: {
    name: 'Chandula',
    parents: 'Daughter of Mr. Thilak Senanayake & Mrs. Anoma Madarasinghe',
    // Circle photo. face = centre of the face as a fraction of the photo (0–1 across, 0–1 down),
    // zoom = how close to crop (1 = whole width), aspect = photo height ÷ width.
    // Name lettering cut from the printed card (width/height = the image's pixel size)
    nameArt: { src: '/images/name-chandula.png', width: 1022, height: 302 },
    photo: { src: '/couple/bride.jpg', face: [0.5, 0.33], zoom: 1.7, aspect: 1.5 },
  },
  groom: {
    name: 'Nawod',
    parents: 'Son of Mr. Anura Gamage & Mrs. Prema Aththanayake',
    // shift = nudge left/right in % of its width, so the letters look centred despite the N's long curl
    nameArt: { src: '/images/name-nawod.png', width: 908, height: 301, shift: -4 },
    photo: { src: '/couple/groom.jpg', face: [0.48, 0.34], zoom: 1.5, aspect: 1.5 },
  },

  // Local time of the ceremony (used by the countdown and calendar link)
  date: '2027-02-11T10:00:00+05:30',
  dateLabel: 'Thursday, 11 February 2027',
  dateShort: '11 · 02 · 2027',
  ceremonyTime: '10.00 AM',
  rsvpBy: '20 January 2027',

  // Picture shown when the invitation link is shared (e.g. WhatsApp preview)
  coverImage: '/images/link-preview-garden.jpg',

  // Background song: put the MP3 file in public/music/ with this name
  music: '/music/perfect.mp3',

  // Memories gallery. The FIRST photo is shown large as the highlight.
  // Put your photos in public/memories/ and list them here in order.
  // caption and focus (which part of the photo to keep in view, e.g. 'center top') are optional.
  memories: [
    { src: '/memories/memory-10.jpg', focus: '45% 55%' },
    { src: '/memories/memory-5.jpg', focus: '50% 40%' },
    { src: '/memories/memory-3.jpg', focus: '50% 45%' },
    { src: '/memories/memory-12.jpg', focus: '50% 50%' },
    { src: '/memories/memory-6.jpg', focus: '55% 40%' },
    { src: '/memories/memory-4.jpg', focus: '55% 50%' },
    { src: '/memories/memory-2.jpg', focus: '50% 40%' },
  ] as { src: string; caption?: string; focus?: string }[],

  events: [
    { time: '10:00 AM', title: 'Arrival of Guests' },
    { time: '10:32 AM', title: 'Poruwa Ceremony' },
    { time: '11:32 AM', title: 'Registration' },
  ],

  venue: {
    name: 'Monarch Imperial',
    address: 'Sri Jayawardenepura Kotte',
    mapQuery: 'Monarch Imperial, Sri Jayawardenepura Kotte, Sri Lanka',
  },

  dressCode: {
    title: 'No. 1 (Navy) or Equivalent',
    note: 'Only for service personnel',
  },

  // Shown in Contact Us.
  // Always include the country code (+94).
  contacts: [
    { label: 'Chandula', phone: '+94 77 595 3951' },
    { label: 'Nawod', phone: '+94 71 493 5658' },
  ],
};

export type Wedding = typeof wedding;
