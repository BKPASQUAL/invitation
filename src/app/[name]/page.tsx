import type { Metadata } from 'next';
import { Invitation } from '@/components/Invitation';
import { guestCountFrom, slugToName } from '@/lib/guestLink';
import { wedding } from '@/data/wedding';

// Personal invitation: /Bawantha shows "To Bawantha" on the invitation.

type Props = {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guest = slugToName((await params).name);
  const couple = `${wedding.bride.name} & ${wedding.groom.name}`;
  return {
    title: `${guest}, you're invited — ${couple}`,
    description: `Dear ${guest}, you are warmly invited to the wedding of ${couple} on ${wedding.dateLabel}.`,
    openGraph: {
      title: `${guest}, you're invited to our wedding`,
      description: `${couple} · ${wedding.dateLabel} · ${wedding.venue.name}`,
      images: [wedding.coverImage],
    },
    robots: { index: false, follow: false },
  };
}

export default async function GuestInvitation({ params, searchParams }: Props) {
  const guest = slugToName((await params).name);
  return <Invitation guestName={guest} guestCount={await guestCountFrom(searchParams)} />;
}
