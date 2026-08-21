export function clearStage(ctx: CanvasRenderingContext2D, width: number, height: number, accent: string): void {
  ctx.fillStyle = '#080b0d';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
  for (let y = 0; y <= height; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, `${accent}0d`); gradient.addColorStop(0.7, 'transparent');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
}

export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: CanvasTextAlign = 'left'): void {
  ctx.save(); ctx.font = '600 9px ui-monospace, monospace'; ctx.textAlign = align;
  ctx.letterSpacing = '1px'; ctx.fillStyle = 'rgba(237,242,240,.52)'; ctx.fillText(text, x, y); ctx.restore();
}
