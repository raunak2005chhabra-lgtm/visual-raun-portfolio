// Frames are measured in units of local film width. This keeps the pictures
// and perforations in proportion as the strip curves towards the viewer.
const PITCH = 1.16;
const SPROCKETS = 7;

export function drawFilm(canvas, stills, progress) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);
  if (!width || !height || !progress) return;

  const rate = 0.42 * height / width;
  const unitAt = x => Math.log1p(x * 0.42 / 0.32) / rate;
  const point = (f, offset = 0) => {
    const u = Math.expm1(f * rate) * 0.32 / 0.42;
    const phase = u * Math.PI * 2;
    const y = height * (0.5 - 0.135 * Math.sin(phase));
    const size = height * (0.32 + 0.42 * u);
    const slope = -0.135 * Math.PI * 2 * height / width * Math.cos(phase);
    const dy = offset * size / Math.hypot(1, slope);
    return { x: u * width - slope * dy, y: y + dy, size };
  };

  // Trace both long edges, sampling more often on longer runs.
  const patch = (from, to, top, bottom, steps) => {
    const path = new Path2D();
    for (let i = 0; i <= steps; i++) {
      const p = point(from + (to - from) * i / steps, top);
      path.lineTo(p.x, p.y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = point(from + (to - from) * i / steps, bottom);
      path.lineTo(p.x, p.y);
    }
    path.closePath();
    return path;
  };

  // Unspool before the deck reaches mid-screen, then continue feeding frames.
  const tip = unitAt(Math.min(1.08, progress * 3.1)) + Math.max(0, progress - 0.35) * 4;
  const end = unitAt(1.22);
  const ribbon = patch(0, Math.min(tip, end), -0.5, 0.5, 120);
  ctx.fillStyle = '#241f1c';
  ctx.fill(ribbon);
  ctx.lineWidth = Math.max(1, height / 160);
  ctx.strokeStyle = '#d4b78f80';
  ctx.stroke(ribbon);

  const holes = new Path2D();
  for (let f = tip, i = 0; f > 0; f -= PITCH, i++) {
    if (f - PITCH > end) continue;
    const from = f - PITCH + 0.025;
    const to = f - 0.025;
    const { image, column, columns } = stills[i % stills.length];
    if (image.complete && image.naturalWidth) {
      const a = point(from);
      const b = point(to);
      const centre = point((from + to) / 2);
      const frame = patch(from, to, -0.334, 0.334, 15);
      const w = Math.hypot(b.x - a.x, b.y - a.y) + centre.size * 0.24;
      const h = Math.max(a.size, b.size) * 0.85;
      const sw = image.naturalWidth / columns;
      const sh = image.naturalHeight;
      const scale = Math.max(w / sw, h / sh);
      ctx.save();
      ctx.clip(frame);
      ctx.translate(centre.x, centre.y);
      ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      ctx.scale(scale, scale);
      ctx.drawImage(image, sw * column, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
    }
    for (let j = 0; j < SPROCKETS; j++) {
      const hole = f - (j + 0.5) * PITCH / SPROCKETS;
      holes.addPath(patch(hole - 0.042, hole + 0.042, -0.455, -0.38, 1));
      holes.addPath(patch(hole - 0.042, hole + 0.042, 0.38, 0.455, 1));
    }
  }
  ctx.fillStyle = '#d7cbb5';
  ctx.fill(holes);

  const gloss = ctx.createLinearGradient(0, 0, width, 0);
  gloss.addColorStop(0, '#090708ef');
  gloss.addColorStop(0.21, '#1a151350');
  gloss.addColorStop(0.35, '#edc9a01c');
  gloss.addColorStop(0.57, '#100c0b5e');
  gloss.addColorStop(0.82, '#24171212');
  gloss.addColorStop(1, '#cda67920');
  ctx.fillStyle = gloss;
  ctx.fill(ribbon);
}
