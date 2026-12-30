// Formas y colores básicos para dibujar en un canvas.
export const COLORS = {
  cream: '#fbf1df',
  dark: '#27060c',
  pink: '#f0cdbd',
  orange: '#ff6b3d',
  track: '#2a0911',
};

export function fillPolygon(ctx, fill, points) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
}

export function fillEllipse(ctx, x, y, radiusX, radiusY, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function strokeEllipse(ctx, x, y, radiusX, radiusY) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function fillPill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
}

export function drawText(ctx, text, x, y, { size, color, weight = 700, align = 'center' }) {
  ctx.font = `${weight} ${size}px Figtree, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
