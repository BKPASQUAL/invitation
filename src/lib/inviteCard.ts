import { wedding } from '@/data/wedding';

// Draws a printable-style invitation card with the guest's name and returns it as a PNG.

const W = 1080;
const H = 1560;

const INK = '#6b3a48';
const INK_SOFT = '#8a6971';
const BLUSH_500 = '#d08c9c';
const BLUSH_600 = '#b56b7d';

const svgToImage = (svg: SVGSVGElement) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '400');
    clone.setAttribute('height', '480');
    clone.removeAttribute('class');
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  });

const archPath = (ctx: CanvasRenderingContext2D, inset: number) => {
  const x = inset;
  const y = inset;
  const w = W - inset * 2;
  const h = H - inset * 2;
  const r = w / 2;
  const br = 56;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + br, y + h);
  ctx.arcTo(x, y + h, x, y + h - br, br);
  ctx.closePath();
};

export async function drawInviteCard({
  guestName,
  count,
  art,
}: {
  guestName: string;
  count: number;
  art: SVGSVGElement | null;
}): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const family = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
  const script = family('--font-pinyon', 'cursive');
  const serif = family('--font-cormorant', 'Georgia, serif');
  const sans = family('--font-jost', 'sans-serif');

  await Promise.all(
    [`120px ${script}`, `italic 60px ${serif}`, `500 40px ${serif}`, `28px ${sans}`, `500 28px ${sans}`].map((f) =>
      document.fonts.load(f).catch(() => null),
    ),
  );

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Background: soft blush with glows
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#fdf2f4');
  bg.addColorStop(0.5, '#ffffff');
  bg.addColorStop(1, '#fdf2f4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, r] of [
    [0, 0, 520],
    [W, H, 600],
  ]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(249, 227, 232, 0.9)');
    g.addColorStop(1, 'rgba(249, 227, 232, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Arched card with a double border
  archPath(ctx, 60);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.shadowColor = 'rgba(227, 167, 181, 0.35)';
  ctx.shadowBlur = 40;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#f1cbd4';
  ctx.lineWidth = 3;
  ctx.stroke();
  archPath(ctx, 82);
  ctx.strokeStyle = '#f9e3e8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const spacing = (px: number) => {
    if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
  };
  const text = (str: string, y: number, font: string, color: string, track = 0, maxWidth = 780) => {
    spacing(track);
    ctx.font = font;
    ctx.fillStyle = color;
    // Shrink long text so it stays inside the card
    let size = Number(/(\d+)px/.exec(font)?.[1] ?? 30);
    while (ctx.measureText(str).width > maxWidth && size > 18) {
      size -= 2;
      ctx.font = font.replace(/\d+px/, `${size}px`);
    }
    ctx.fillText(str, W / 2 + track / 2, y);
    spacing(0);
  };

  // Guest name
  text('TO', 250, `500 26px ${sans}`, BLUSH_500, 8);
  text(guestName, 330, `italic 68px ${serif}`, INK, 0, 700);
  ctx.fillStyle = '#f1cbd4';
  ctx.fillRect(W / 2 - 50, 372, 100, 2);

  // Couple
  text('TOGETHER WITH THEIR FAMILIES', 445, `26px ${sans}`, INK_SOFT, 7);
  text(wedding.bride.name, 595, `140px ${script}`, INK);
  text('&', 675, `72px ${script}`, BLUSH_500);
  text(wedding.groom.name, 795, `140px ${script}`, INK);
  text('request the pleasure of your company at their marriage', 875, `italic 38px ${serif}`, INK_SOFT);

  // Date and place
  text(wedding.dateLabel.toUpperCase(), 945, `500 30px ${sans}`, BLUSH_600, 5);
  text(`Ceremony ${wedding.ceremonyTime} · ${wedding.venue.name}`, 1008, `500 42px ${serif}`, INK);
  text(wedding.venue.address, 1052, `26px ${sans}`, INK_SOFT, 1);

  // Cartoon couple
  if (art) {
    try {
      const img = await svgToImage(art);
      const h = 310;
      const w = (h * 200) / 240;
      ctx.drawImage(img, (W - w) / 2, 1085, w, h);
    } catch {
      // Card still works without the drawing
    }
  }

  // "Invitation for N guests" pill
  if (count > 0) {
    const label = `INVITATION FOR ${count} ${count === 1 ? 'GUEST' : 'GUESTS'}`;
    spacing(5);
    ctx.font = `500 24px ${sans}`;
    const pw = ctx.measureText(label).width + 70;
    spacing(0);
    ctx.beginPath();
    ctx.roundRect(W / 2 - pw / 2, 1413, pw, 54, 27);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = BLUSH_500;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(label, 1448, `500 24px ${sans}`, INK, 5);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the card'))), 'image/png'),
  );
}
