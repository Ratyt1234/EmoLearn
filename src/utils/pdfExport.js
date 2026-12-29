/**
 * Dependency-free PDF 1.4 report generator (A4, Helvetica / Helvetica-Bold, pure vector graphics).
 * Fixes the object-ID ordering bug so /Root always references /Type /Catalog,
 * uses exact UTF-8 byte lengths for xref/Length, wraps long text cleanly,
 * renders vector mood & emotion charts, and supports arbitrary multi-page reports.
 */

const PAGE_W = 595.28; // A4 width in points
const PAGE_H = 841.89; // A4 height in points
const MARGIN = 48;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_ZONE = 26;
const BOTTOM_Y = MARGIN + FOOTER_ZONE;
const DEFAULT_GAP = 16;

const encoder = new TextEncoder();

function byteLen(str) {
  return encoder.encode(str).length;
}

function pdfEscape(text) {
  return String(text ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00B7/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function hexToRgb(hex, fallback = '0.545 0.431 0.722') {
  if (typeof hex !== 'string') return fallback;
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
}

function f(num) {
  return Number(num).toFixed(2);
}

/** Approximate character width factor for core Helvetica fonts */
function estimateTextWidth(text, size, bold = false) {
  const factor = bold ? 0.54 : 0.50;
  return String(text || '').length * size * factor;
}

function wrapText(text, maxWidth, size, bold = false) {
  const raw = String(text ?? '');
  if (!raw.trim()) return [''];
  const maxChars = Math.max(12, Math.floor(maxWidth / (size * (bold ? 0.54 : 0.50))));
  const words = raw.split(/\s+/);
  const lines = [];
  let current = '';

  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break extremely long unbroken tokens safely
      let rest = word;
      while (rest.length > maxChars) {
        lines.push(rest.slice(0, maxChars));
        rest = rest.slice(maxChars);
      }
      current = rest;
    }
  });
  if (current) lines.push(current);
  return lines;
}

function drawText(x, y, text, { size = 10, bold = false, color = '0.161 0.200 0.290' } = {}) {
  const font = bold ? '/F2' : '/F1';
  return `BT\n${color} rg\n${font} ${size} Tf\n1 0 0 1 ${f(x)} ${f(y)} Tm\n(${pdfEscape(text)}) Tj\nET\n`;
}

function drawCenteredText(cx, y, text, opts = {}) {
  const size = opts.size || 10;
  const bold = Boolean(opts.bold);
  const w = estimateTextWidth(text, size, bold);
  return drawText(cx - w / 2, y, text, opts);
}

function drawRightText(rightX, y, text, opts = {}) {
  const size = opts.size || 10;
  const bold = Boolean(opts.bold);
  const w = estimateTextWidth(text, size, bold);
  return drawText(rightX - w, y, text, opts);
}

function drawRect(x, y, w, h, { fill, stroke, lineWidth = 0.75 } = {}) {
  let out = '';
  if (fill && stroke) {
    out += `q\n${fill} rg\n${stroke} RG\n${f(lineWidth)} w\n${f(x)} ${f(y)} ${f(w)} ${f(h)} re\nB\nQ\n`;
  } else if (fill) {
    out += `q\n${fill} rg\n${f(x)} ${f(y)} ${f(w)} ${f(h)} re\nf\nQ\n`;
  } else if (stroke) {
    out += `q\n${stroke} RG\n${f(lineWidth)} w\n${f(x)} ${f(y)} ${f(w)} ${f(h)} re\nS\nQ\n`;
  }
  return out;
}

function drawRoundedRect(x, y, w, h, r, { fill, stroke, lineWidth = 0.75 } = {}) {
  const rad = Math.min(r, w / 2, h / 2);
  const k = 0.55228475 * rad;
  let path =
    `${f(x + rad)} ${f(y)} m\n` +
    `${f(x + w - rad)} ${f(y)} l\n` +
    `${f(x + w - rad + k)} ${f(y)} ${f(x + w)} ${f(y + rad - k)} ${f(x + w)} ${f(y + rad)} c\n` +
    `${f(x + w)} ${f(y + h - rad)} l\n` +
    `${f(x + w)} ${f(y + h - rad + k)} ${f(x + w - rad + k)} ${f(y + h)} ${f(x + w - rad)} ${f(y + h)} c\n` +
    `${f(x + rad)} ${f(y + h)} l\n` +
    `${f(x + rad - k)} ${f(y + h)} ${f(x)} ${f(y + h - rad + k)} ${f(x)} ${f(y + h - rad)} c\n` +
    `${f(x)} ${f(y + rad)} l\n` +
    `${f(x)} ${f(y + rad - k)} ${f(x + rad - k)} ${f(y)} ${f(x + rad)} ${f(y)} c\nh\n`;

  let out = 'q\n';
  if (fill) out += `${fill} rg\n`;
  if (stroke) out += `${stroke} RG\n${f(lineWidth)} w\n`;
  out += path;
  if (fill && stroke) out += 'B\n';
  else if (fill) out += 'f\n';
  else if (stroke) out += 'S\n';
  out += 'Q\n';
  return out;
}

function drawCircle(cx, cy, r, { fill, stroke, lineWidth = 1 } = {}) {
  const k = 0.55228475 * r;
  let out = 'q\n';
  if (fill) out += `${fill} rg\n`;
  if (stroke) out += `${stroke} RG\n${f(lineWidth)} w\n`;
  out +=
    `${f(cx + r)} ${f(cy)} m\n` +
    `${f(cx + r)} ${f(cy + k)} ${f(cx + k)} ${f(cy + r)} ${f(cx)} ${f(cy + r)} c\n` +
    `${f(cx - k)} ${f(cy + r)} ${f(cx - r)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} c\n` +
    `${f(cx - r)} ${f(cy - k)} ${f(cx - k)} ${f(cy - r)} ${f(cx)} ${f(cy - r)} c\n` +
    `${f(cx + k)} ${f(cy - r)} ${f(cx + r)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} c\nh\n`;
  if (fill && stroke) out += 'B\n';
  else if (fill) out += 'f\n';
  else if (stroke) out += 'S\n';
  out += 'Q\n';
  return out;
}

function drawLine(x1, y1, x2, y2, { color = '0.89 0.88 0.93', width = 0.75, dash = '' } = {}) {
  return (
    `q\n${color} RG\n${f(width)} w\n` +
    (dash ? `[${dash}] 0 d\n` : '') +
    `${f(x1)} ${f(y1)} m\n${f(x2)} ${f(y2)} l\nS\nQ\n`
  );
}

/** Draw a vector Weekly Mood Intensity area/line chart inside (x, y, w, h) where y is top */
function renderLineChartBlock(block, x, topY, w) {
  const h = block.height || 158;
  const y = topY - h;
  const data = Array.isArray(block.data) ? block.data : [];
  let out = '';

  // Subtle card container
  out += drawRoundedRect(x, y, w, h, 8, {
    fill: '0.985 0.982 0.996',
    stroke: '0.898 0.882 0.941',
    lineWidth: 0.75,
  });

  // Title & subtitle
  out += drawText(x + 14, topY - 18, block.title || 'Weekly Mood Intensity', {
    size: 10.5,
    bold: true,
    color: '0.161 0.200 0.290',
  });
  if (block.subtitle) {
    out += drawText(x + 14, topY - 30, block.subtitle, {
      size: 8,
      color: '0.467 0.459 0.541',
    });
  }

  const plotX = x + 38;
  const plotW = w - 58;
  const plotBottom = y + 24;
  const plotTop = topY - 43;
  const plotH = plotTop - plotBottom;

  // Y-axis ticks & dashed horizontal gridlines (0, 2, 4, 6, 8, 10)
  for (let v = 0; v <= 10; v += 2) {
    const gy = plotBottom + (v / 10) * plotH;
    out += drawLine(plotX, gy, plotX + plotW, gy, {
      color: v === 0 ? '0.80 0.78 0.86' : '0.90 0.89 0.94',
      width: 0.65,
      dash: v === 0 ? '' : '3 3',
    });
    out += drawRightText(plotX - 6, gy - 2.5, String(v), {
      size: 7.5,
      color: '0.467 0.459 0.541',
    });
  }

  if (!data.length) {
    out += drawCenteredText(plotX + plotW / 2, plotBottom + plotH / 2, 'No check-ins in this date range.', {
      size: 9,
      color: '0.467 0.459 0.541',
    });
    return out;
  }

  const stepX = data.length > 1 ? plotW / (data.length - 1) : 0;
  const pts = data.map((d, i) => {
    const val = Math.max(0, Math.min(10, Number(d.intensity) || 0));
    const px = data.length > 1 ? plotX + i * stepX : plotX + plotW / 2;
    const py = plotBottom + (val / 10) * plotH;
    return { x: px, y: py, val, label: d.dateLabel || d.shortLabel || '', count: Number(d.count) || 0 };
  });

  // Filled area polygon
  if (pts.length > 1) {
    out += 'q\n0.863 0.816 0.937 rg\n';
    out += `${f(pts[0].x)} ${f(plotBottom)} m\n`;
    pts.forEach((p) => {
      out += `${f(p.x)} ${f(p.y)} l\n`;
    });
    out += `${f(pts[pts.length - 1].x)} ${f(plotBottom)} l\nh\nf\nQ\n`;

    // Line stroke
    out += 'q\n0.545 0.431 0.722 RG\n2 w\n1 j\n1 J\n';
    out += `${f(pts[0].x)} ${f(pts[0].y)} m\n`;
    for (let i = 1; i < pts.length; i += 1) {
      out += `${f(pts[i].x)} ${f(pts[i].y)} l\n`;
    }
    out += 'S\nQ\n';
  }

  // Data dots & X-axis labels
  pts.forEach((p) => {
    if (p.count > 0) {
      out += drawCircle(p.x, p.y, 3.2, {
        fill: '0.545 0.431 0.722',
        stroke: '1 1 1',
        lineWidth: 0.9,
      });
      out += drawCenteredText(p.x, Math.min(plotTop + 4, p.y + 7.5), String(p.val), {
        size: 7.2,
        bold: true,
        color: '0.32 0.25 0.47',
      });
    } else {
      out += drawCircle(p.x, p.y, 2.2, {
        fill: '0.84 0.82 0.90',
      });
    }
    out += drawCenteredText(p.x, plotBottom - 13, p.label, {
      size: 7.4,
      color: '0.467 0.459 0.541',
    });
  });

  return out;
}

/** Draw a vector Emotion Distribution donut chart + breakdown legend inside (x, topY, w) */
function renderDonutChartBlock(block, x, topY, w) {
  const data = Array.isArray(block.data) ? block.data : [];
  const total = data.reduce((s, d) => s + (Number(d.count) || 0), 0);
  const legendRows = Math.max(data.length, 1);
  const h = block.height || Math.max(152, 54 + legendRows * 17.5);
  const y = topY - h;
  let out = '';

  out += drawRoundedRect(x, y, w, h, 8, {
    fill: '0.985 0.982 0.996',
    stroke: '0.898 0.882 0.941',
    lineWidth: 0.75,
  });

  out += drawText(x + 14, topY - 18, block.title || 'Emotion Distribution', {
    size: 10.5,
    bold: true,
    color: '0.161 0.200 0.290',
  });
  if (block.subtitle) {
    out += drawText(x + 14, topY - 30, block.subtitle, {
      size: 8,
      color: '0.467 0.459 0.541',
    });
  }

  if (!data.length || total <= 0) {
    out += drawCenteredText(x + w / 2, y + h / 2 - 6, 'No check-ins recorded in this date range.', {
      size: 9,
      color: '0.467 0.459 0.541',
    });
    return out;
  }

  // Donut on the left
  const outerR = 45;
  const innerR = 27;
  const cx = x + 80;
  const cy = y + (h - 30) / 2;

  let startAngle = Math.PI / 2; // Start at 12 o'clock
  data.forEach((slice) => {
    const val = Number(slice.count) || 0;
    if (val <= 0) return;
    const sweep = (val / total) * Math.PI * 2;
    const endAngle = startAngle - sweep;
    const rgb = hexToRgb(slice.color, '0.545 0.431 0.722');

    // Full pie wedge approximated with crisp 3-degree steps
    const steps = Math.max(8, Math.ceil((sweep / (Math.PI * 2)) * 120));
    out += `q\n${rgb} rg\n${f(cx)} ${f(cy)} m\n`;
    for (let i = 0; i <= steps; i += 1) {
      const a = startAngle - (sweep * i) / steps;
      out += `${f(cx + Math.cos(a) * outerR)} ${f(cy + Math.sin(a) * outerR)} l\n`;
    }
    out += 'h\nf\nQ\n';

    // Subtle white separator line between wedges when multiple emotions exist
    if (data.length > 1) {
      out += drawLine(
        cx,
        cy,
        cx + Math.cos(startAngle) * (outerR + 0.5),
        cy + Math.sin(startAngle) * (outerR + 0.5),
        { color: '0.985 0.982 0.996', width: 1.1 }
      );
    }
    startAngle = endAngle;
  });

  // Cut out center donut hole with background color + center total label
  out += drawCircle(cx, cy, innerR, { fill: '0.985 0.982 0.996' });
  out += drawCenteredText(cx, cy + 2, String(total), {
    size: 13,
    bold: true,
    color: '0.161 0.200 0.290',
  });
  out += drawCenteredText(cx, cy - 9, total === 1 ? 'check-in' : 'check-ins', {
    size: 7,
    color: '0.467 0.459 0.541',
  });

  // Legend & mini percentage bars on the right
  const legX = x + 158;
  const barW = Math.max(70, w - 340);
  const startY = topY - 50 - Math.max(0, (h - 56 - data.length * 17.5) / 2);

  data.forEach((slice, idx) => {
    const ry = startY - idx * 17.5;
    const pct = Math.round(((Number(slice.count) || 0) / total) * 100);
    const rgb = hexToRgb(slice.color, '0.545 0.431 0.722');

    out += drawCircle(legX + 4, ry + 3, 3.8, { fill: rgb });
    out += drawText(legX + 13, ry, slice.name || 'Emotion', {
      size: 8.8,
      bold: true,
      color: '0.161 0.200 0.290',
    });

    const trackX = legX + 74;
    out += drawRoundedRect(trackX, ry + 0.8, barW, 5.2, 2.6, { fill: '0.91 0.90 0.95' });
    const fillW = Math.max(3, (pct / 100) * barW);
    out += drawRoundedRect(trackX, ry + 0.8, fillW, 5.2, 2.6, { fill: rgb });

    const detail = `${slice.count} (${pct}%) - avg ${slice.avgIntensity ?? 0}/10`;
    out += drawText(trackX + barW + 10, ry, detail, {
      size: 7.9,
      color: '0.36 0.37 0.44',
    });
  });

  return out;
}

/** Render a row of KPI summary tiles */
function renderKpiBlock(block, x, topY, w) {
  const items = Array.isArray(block.items) ? block.items : [];
  if (!items.length) return '';
  const h = block.height || 54;
  const gap = 9;
  const tileW = (w - gap * (items.length - 1)) / items.length;
  const y = topY - h;
  let out = '';

  items.forEach((item, i) => {
    const tx = x + i * (tileW + gap);
    out += drawRoundedRect(tx, y, tileW, h, 7, {
      fill: '0.957 0.945 0.984',
      stroke: '0.89 0.867 0.941',
      lineWidth: 0.7,
    });
    out += drawText(tx + 11, y + h - 24, String(item.value ?? '-'), {
      size: String(item.value ?? '').length > 10 ? 11 : 14,
      bold: true,
      color: '0.161 0.200 0.290',
    });
    out += drawText(tx + 11, y + 11, String(item.label ?? ''), {
      size: 7.4,
      color: '0.467 0.459 0.541',
    });
  });

  return out;
}

/** Paginate mixed text lines and rich visual blocks cleanly across A4 pages */
function layoutPages(items) {
  const pages = [];
  let current = [];
  let y = PAGE_H - MARGIN;

  const ensureSpace = (neededHeight) => {
    if (y - neededHeight < BOTTOM_Y && current.length) {
      pages.push(current);
      current = [];
      y = PAGE_H - MARGIN;
    }
  };

  (items || []).forEach((item) => {
    if (!item) return;

    if (item.type === 'kpis') {
      const h = item.height || 50;
      ensureSpace(h + 8);
      current.push({ ...item, height: h, topY: y });
      y -= h + 11;
      return;
    }

    if (item.type === 'lineChart') {
      const h = item.height || 158;
      ensureSpace(h + 8);
      current.push({ ...item, height: h, topY: y });
      y -= h + 11;
      return;
    }

    if (item.type === 'donutChart') {
      const count = Array.isArray(item.data) ? item.data.length : 0;
      const h = item.height || Math.max(152, 54 + Math.max(count, 1) * 17.5);
      ensureSpace(h + 8);
      current.push({ ...item, height: h, topY: y });
      y -= h + 12;
      return;
    }

    if (item.type === 'divider') {
      const gap = item.gap || 11;
      ensureSpace(gap);
      current.push({ type: 'divider', y: y - 2 });
      y -= gap;
      return;
    }

    if (item.type === 'spacer') {
      const gap = item.gap || 8;
      if (y - gap >= BOTTOM_Y) y -= gap;
      return;
    }

    if (item.type === 'accentBar') {
      ensureSpace(30);
      current.push({ type: 'accentBar', topY: y });
      y -= 28;
      return;
    }

    // Plain/legacy text line with automatic word-wrapping
    const size = item.size || 10;
    const bold = Boolean(item.bold);
    const gap = item.gap || DEFAULT_GAP;
    const text = item.text ?? '';
    if (!String(text).trim()) {
      y -= gap;
      return;
    }
    const wrapped = wrapText(text, CONTENT_W, size, bold);
    wrapped.forEach((lineStr, idx) => {
      const lineGap = idx === wrapped.length - 1 ? gap : Math.max(13, size + 3.5);
      ensureSpace(lineGap);
      current.push({
        type: 'text',
        y,
        text: lineStr,
        size,
        bold,
        color: item.color || '0.161 0.200 0.290',
      });
      y -= lineGap;
    });
  });

  if (current.length || !pages.length) pages.push(current);
  return pages;
}

function buildPageStream(pageItems, pageNum, totalPages) {
  let out = '';

  pageItems.forEach((el) => {
    if (el.type === 'accentBar') {
      // Purple -> blue -> cyan brand header bar
      const segW = CONTENT_W / 3;
      out += drawRect(MARGIN, el.topY - 3, segW, 3.2, { fill: '0.659 0.333 0.969' });
      out += drawRect(MARGIN + segW, el.topY - 3, segW, 3.2, { fill: '0.231 0.510 0.965' });
      out += drawRect(MARGIN + segW * 2, el.topY - 3, segW, 3.2, { fill: '0.133 0.827 0.933' });
    } else if (el.type === 'divider') {
      out += drawLine(MARGIN, el.y, MARGIN + CONTENT_W, el.y, {
        color: '0.89 0.88 0.93',
        width: 0.7,
      });
    } else if (el.type === 'kpis') {
      out += renderKpiBlock(el, MARGIN, el.topY, CONTENT_W);
    } else if (el.type === 'lineChart') {
      out += renderLineChartBlock(el, MARGIN, el.topY, CONTENT_W);
    } else if (el.type === 'donutChart') {
      out += renderDonutChartBlock(el, MARGIN, el.topY, CONTENT_W);
    } else if (el.type === 'text') {
      out += drawText(MARGIN, el.y, el.text, {
        size: el.size,
        bold: el.bold,
        color: el.color,
      });
    }
  });

  // Clean page footer on every page
  out += drawLine(MARGIN, MARGIN - 6, MARGIN + CONTENT_W, MARGIN - 6, {
    color: '0.90 0.89 0.94',
    width: 0.6,
  });
  out += drawText(MARGIN, MARGIN - 20, 'EmoLearn - Private emotional awareness report', {
    size: 7.5,
    color: '0.52 0.52 0.60',
  });
  out += drawRightText(MARGIN + CONTENT_W, MARGIN - 20, `Page ${pageNum} of ${totalPages}`, {
    size: 7.5,
    color: '0.52 0.52 0.60',
  });

  return out;
}

/**
 * Build valid PDF 1.4 bytes.
 * Fixed object layout guarantees /Root ALWAYS points to /Type /Catalog (object 1):
 *   1 = /Catalog
 *   2 = /Pages
 *   3 = /Font /Helvetica
 *   4 = /Font /Helvetica-Bold
 *   5+ = alternating content streams and /Page objects
 */
export function buildPdfBytes(items) {
  const pages = layoutPages(items);
  const objects = [];

  // Reserve IDs 1..4 upfront (never spliced/shifted!)
  objects.push(''); // 1: Catalog
  objects.push(''); // 2: Pages
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3: Regular
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4: Bold

  const pageIds = [];
  pages.forEach((pageItems, idx) => {
    const stream = buildPageStream(pageItems, idx + 1, pages.length);
    const streamByteLength = byteLen(stream);
    const contentId = objects.length + 1;
    objects.push(`<< /Length ${streamByteLength} >>\nstream\n${stream}endstream`);

    const pageId = objects.length + 1;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  });

  objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks = [];
  const offsets = [0];
  let cursor = 0;

  const pushStr = (s) => {
    const b = encoder.encode(s);
    chunks.push(b);
    cursor += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Fix binary marker bytes cleanly as ISO-8859-1 / raw PDF comment bytes
  chunks[0] = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
    0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a,
  ]);
  cursor = chunks[0].length;

  objects.forEach((body, idx) => {
    offsets.push(cursor);
    pushStr(`${idx + 1} 0 obj\n${body}\nendobj\n`);
  });

  const xrefPos = cursor;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  const bytes = new Uint8Array(cursor);
  let pos = 0;
  chunks.forEach((chunk) => {
    bytes.set(chunk, pos);
    pos += chunk.length;
  });

  return { bytes, pageCount: pages.length };
}

export function downloadPdfReport(filename, items) {
  const safeName = filename && filename.endsWith('.pdf') ? filename : `${filename || 'emolearn-report'}.pdf`;
  const { bytes, pageCount } = buildPdfBytes(items);
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return { ok: true, filename: safeName, size: bytes.length, pageCount };
}
