import { Invitation } from '@/components/Invitation';
import { firstParam, guestCountFrom } from '@/lib/guestLink';

// Home page. Older links like /?to=Bawantha&guests=2 still work here.
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const name = firstParam((await searchParams).to).trim().slice(0, 60);
  return <Invitation guestName={name} guestCount={await guestCountFrom(searchParams)} />;
}
