import { promises as fs } from 'node:fs';
import path from 'node:path';
import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import type { Guest } from './guestTypes';

// Server-only. The guest list is one JSON file:
//  - On Vercel: guest-list/guests.json in your Vercel Blob store (connect a Blob store to the project).
//  - On your computer without a Blob store: data/guests.json in this project folder.

const BLOB_PATH = 'guest-list/guests.json';
const LOCAL_FILE = path.join(process.cwd(), 'data', 'guests.json');

// Make the Blob store "Private" in Vercel (the list has phone numbers).
// For an older public store, set GUEST_BLOB_ACCESS=public.
const ACCESS = process.env.GUEST_BLOB_ACCESS === 'public' ? 'public' : 'private';

const blobConnected = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export class StorageNotSetUpError extends Error {
  constructor() {
    super('Guest list storage is not set up. In Vercel, open this project → Storage → create a Blob store and connect it, then redeploy.');
  }
}

const clean = (data: unknown): Guest[] => (Array.isArray(data) ? data.filter((g) => g && typeof g.id === 'string') : []);

type Snapshot = { guests: Guest[]; etag?: string };

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
const sameTag = (a = '', b = '') => a.replace(/^W\//, '').replace(/"/g, '') === b.replace(/^W\//, '').replace(/"/g, '');

export class StaleListError extends Error {
  constructor() {
    super('Could not read the newest guest list. Please try again in a minute.');
  }
}

// The file itself is served through a cache that can be up to a minute old. So first ask Blob
// which version is newest (head), then download exactly that version. Saving an old copy
// would undo changes, so if the newest version can't be read we stop instead.
async function readBlob(): Promise<Snapshot> {
  for (let attempt = 0; attempt < 5; attempt++) {
    if (attempt) await sleep(400 * attempt);
    let latest;
    try {
      latest = await head(BLOB_PATH);
    } catch (e) {
      if (e instanceof BlobNotFoundError) return { guests: [] };
      throw e;
    }
    // A different address for each version, so the cache can't hand back an older one
    const url = new URL(latest.url);
    url.searchParams.set('v', latest.etag.replace(/\W/g, ''));
    const res = await get(url.toString(), { access: ACCESS, useCache: false });
    if (!res || res.statusCode !== 200) continue;
    const text = await new Response(res.stream).text();
    if (res.blob.etag && !sameTag(res.blob.etag, latest.etag)) continue;
    return { guests: clean(JSON.parse(text)), etag: latest.etag };
  }
  throw new StaleListError();
}

async function read(): Promise<Snapshot> {
  if (blobConnected()) return readBlob();
  if (process.env.VERCEL) throw new StorageNotSetUpError();
  try {
    return { guests: clean(JSON.parse(await fs.readFile(LOCAL_FILE, 'utf8'))) };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { guests: [] };
    throw e;
  }
}

async function write(guests: Guest[], etag?: string) {
  const json = JSON.stringify(guests, null, 2);
  if (blobConnected()) {
    await put(BLOB_PATH, json, {
      access: ACCESS,
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      // Only save if nobody else changed the list since we read it
      ...(etag ? { ifMatch: etag } : {}),
    });
    return;
  }
  await fs.mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await fs.writeFile(LOCAL_FILE, json + '\n', 'utf8');
}

export const readGuests = async () => (await read()).guests;

// Read the latest list, change it, save it. If Chandula and someone else save at the same
// moment, the later one reads the list again and retries, so no change is lost.
export async function changeGuests(change: (guests: Guest[]) => Guest[]): Promise<Guest[]> {
  for (let attempt = 0; ; attempt++) {
    const { guests, etag } = await read();
    const next = change(guests);
    try {
      await write(next, etag);
      return next;
    } catch (e) {
      // Someone else saved first: wait a moment, read their list, and try again
      if (e instanceof BlobPreconditionFailedError && attempt < 4) {
        await sleep(300 * (attempt + 1));
        continue;
      }
      throw e;
    }
  }
}
