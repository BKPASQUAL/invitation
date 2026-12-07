// Personal links look like /Bawantha or /Nimal-Silva (dashes stand for spaces).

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

export const guestPath = (name: string) => `/${nameToSlug(name)}`;

export { first as firstParam };
