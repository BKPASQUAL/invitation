// Personal links look like /Bawantha or /Nimal-Silva?guests=2 (dashes stand for spaces).

type Params = Promise<{ [key: string]: string | string[] | undefined }>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export const nameToSlug = (name: string) => encodeURIComponent(name.trim().replace(/\s+/g, '-'));

export const slugToName = (slug: string) => {
  let text = slug;
  try {
    text = decodeURIComponent(slug);
  } catch {
    // Keep the raw text if it isn't valid encoding
  }
  return text.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
};

export const guestCountFrom = async (searchParams: Params) => {
  const n = Number(first((await searchParams).guests));
  return Number.isFinite(n) ? Math.max(0, Math.min(20, Math.floor(n))) : 0;
};

export const guestPath = (name: string, count: number) =>
  `/${nameToSlug(name)}${count > 0 ? `?guests=${count}` : ''}`;

export { first as firstParam };
