import type { ArchetypeResponse, QuestResponse, VictoryReport } from '../types';

const W = 1200;
const H = 630;
const NEON = '#CCFF00';
const BG = '#080808';
const DIM = '#888';
const GRID = '#0F0F0F';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  maxLines: number,
): number {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  let linesDrawn = 0;
  for (const word of words) {
    if (linesDrawn >= maxLines) break;
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      if (linesDrawn === maxLines - 1) {
        // truncate with ellipsis
        while (ctx.measureText(line + '…').width > maxW && line.length > 0) {
          line = line.slice(0, -1);
        }
        ctx.fillText(line + '…', x, cy);
      } else {
        ctx.fillText(line, x, cy);
      }
      line = word;
      cy += lineH;
      linesDrawn++;
    } else {
      line = test;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, cy);
    cy += lineH;
  }
  return cy;
}

export function generateShareCard(
  archetype: ArchetypeResponse,
  _quest: QuestResponse,
  report: VictoryReport,
  nickname: string,
): string {
  const canvas = document.createElement('canvas');
  canvas.width = W * 2;
  canvas.height = H * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  // background
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // subtle grid
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 0.5;
  for (let x = 0; x < W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y < H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // left neon bar
  ctx.fillStyle = NEON;
  ctx.fillRect(0, 0, 6, H);

  const LEFT = 40;
  const CONTENT_W = W - LEFT - 40;

  // top row: MIRROR + label
  ctx.font = '700 13px monospace';
  ctx.fillStyle = NEON;
  ctx.fillText('MIRROR', LEFT, 48);

  const rightLabel = 'ПСИХОЛОГИЧЕСКИЙ АНАЛИЗ';
  ctx.font = '11px monospace';
  ctx.fillStyle = DIM;
  const rlW = ctx.measureText(rightLabel).width;
  ctx.fillText(rightLabel, W - rlW - 40, 48);

  // top separator
  ctx.strokeStyle = '#1A1A1A';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(LEFT, 64); ctx.lineTo(W - 40, 64); ctx.stroke();

  // emoji + archetype name
  ctx.font = '48px serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(archetype.emoji, LEFT, 140);

  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText(archetype.archetype_name.toUpperCase(), LEFT + 68, 128);

  // user_pattern italic
  ctx.font = 'italic 14px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText(archetype.user_pattern, LEFT + 68, 152);

  // horizontal divider
  ctx.strokeStyle = '#1A1A1A';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(LEFT, 178); ctx.lineTo(W - 40, 178); ctx.stroke();

  // transformation phrase
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = NEON;
  const afterTransform = wrapText(ctx, report.transformation, LEFT, 214, CONTENT_W, 28, 2);

  // summary
  ctx.font = '13px monospace';
  ctx.fillStyle = '#fff';
  const afterSummary = wrapText(ctx, report.summary, LEFT, afterTransform + 14, CONTENT_W, 22, 3);

  // bottom: next challenge
  const bottomY = Math.max(afterSummary + 20, H - 80);
  ctx.font = '11px monospace';
  ctx.fillStyle = DIM;
  ctx.fillText('Следующий вызов:', LEFT, bottomY);
  ctx.font = '12px monospace';
  ctx.fillStyle = '#fff';
  wrapText(ctx, report.next_challenge, LEFT, bottomY + 20, CONTENT_W * 0.7, 18, 1);

  // right bottom: nickname + mirror.app
  const footerText = `${nickname} // mirror.app`;
  ctx.font = '11px monospace';
  ctx.fillStyle = DIM;
  const ftW = ctx.measureText(footerText).width;
  ctx.fillText(footerText, W - ftW - 40, H - 20);

  return canvas.toDataURL('image/png');
}

export function downloadShareCard(dataUrl: string, filename = 'mirror-victory.png') {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
