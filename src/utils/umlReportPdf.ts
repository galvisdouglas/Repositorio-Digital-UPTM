import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const NAVY: [number, number, number] = [27, 54, 93];
const BLUE: [number, number, number] = [43, 91, 132];
const LIGHT_BLUE: [number, number, number] = [234, 243, 250];
const HIGHLIGHT_BLUE: [number, number, number] = [184, 217, 240];
const BORDER_BLUE: [number, number, number] = [74, 127, 167];
const SLATE_TEXT: [number, number, number] = [38, 46, 58];
const MUTED: [number, number, number] = [100, 116, 139];
const GRID_LINE: [number, number, number] = [234, 239, 245];
const FRAME_BG: [number, number, number] = [250, 252, 254];
const CODE_BG: [number, number, number] = [244, 247, 251];

const PAGE_W = 215.9; // Letter width mm
const PAGE_H = 279.4; // Letter height mm
const MARGIN = 20;
const CONTENT_W = PAGE_W - MARGIN * 2;

function addHeaderFooter(doc: jsPDF) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text('Informe de Análisis y Modelado UML - Repositorio Digital UPTMKR', PAGE_W - MARGIN, 13, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(
    'Universidad Politécnica Territorial del Estado Mérida "Kléber Ramírez"  |  Documentación Técnica UML',
    PAGE_W / 2,
    PAGE_H - 12,
    { align: 'center' }
  );
}

function drawSectionHeading(doc: jsPDF, title: string, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...NAVY);
  doc.text(title, MARGIN, y);
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.6);
  doc.line(MARGIN, y + 2.5, PAGE_W - MARGIN, y + 2.5);
  return y + 9;
}

function drawSubHeading(doc: jsPDF, title: string, y: number): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...BLUE);
  doc.text(title, MARGIN, y);
  return y + 6;
}

function drawParagraph(doc: jsPDF, text: string, y: number, fontSize = 10, italic = false): number {
  doc.setFont('helvetica', italic ? 'italic' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(...SLATE_TEXT);
  const lines = doc.splitTextToSize(text, CONTENT_W);
  doc.text(lines, MARGIN, y);
  return y + lines.length * (fontSize * 0.45) + 2;
}

function drawLabeledParagraph(doc: jsPDF, label: string, body: string, y: number): number {
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  const labelText = `${label} `;
  const full = `${labelText}${body}`;
  const lines = doc.splitTextToSize(full, CONTENT_W);
  const labelW = doc.getTextWidth(labelText);

  if (lines.length > 0) {
    doc.text(labelText, MARGIN, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_TEXT);
    const firstRest = lines[0].slice(labelText.length);
    doc.text(firstRest, MARGIN + labelW, y);
    for (let i = 1; i < lines.length; i++) {
      doc.text(lines[i], MARGIN, y + i * 4.4);
    }
  }
  return y + lines.length * 4.4 + 1.8;
}

function drawBulletLabeled(doc: jsPDF, label: string, body: string, y: number): number {
  doc.setFillColor(...NAVY);
  doc.circle(MARGIN + 3.5, y - 1.1, 0.75, 'F');
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...SLATE_TEXT);
  const full = `${label} ${body}`;
  const lines = doc.splitTextToSize(full, CONTENT_W - 7);
  const prefix = `${label} `;
  const prefixW = doc.getTextWidth(prefix);

  if (lines.length > 0) {
    doc.text(prefix, MARGIN + 6.5, y);
    doc.setFont('helvetica', 'normal');
    const firstRest = lines[0].slice(prefix.length);
    doc.text(firstRest, MARGIN + 6.5 + prefixW, y);
    for (let i = 1; i < lines.length; i++) {
      doc.text(lines[i], MARGIN + 6.5, y + i * 4.4);
    }
  }
  return y + lines.length * 4.4 + 1.6;
}

function drawDiagramCanvas(doc: jsPDF, x: number, y: number, w: number, h: number) {
  doc.setFillColor(...FRAME_BG);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(x, y, w, h, 2, 2, 'FD');

  // Subtle architectural grid
  doc.setDrawColor(...GRID_LINE);
  doc.setLineWidth(0.15);
  for (let gx = x + 6; gx < x + w; gx += 6) {
    doc.line(gx, y + 0.5, gx, y + h - 0.5);
  }
  for (let gy = y + 6; gy < y + h; gy += 6) {
    doc.line(x + 0.5, gy, x + w - 0.5, gy);
  }
}

function drawStickActor(doc: jsPDF, cx: number, cy: number, label: string, scale = 1) {
  doc.setDrawColor(51, 65, 85);
  doc.setFillColor(255, 255, 255);
  doc.setLineWidth(0.45);
  const r = 2.6 * scale;
  doc.circle(cx, cy - 6 * scale, r, 'FD');
  // Torso
  doc.line(cx, cy - 3.4 * scale, cx, cy + 3.2 * scale);
  // Arms
  doc.line(cx - 4.2 * scale, cy - 1.2 * scale, cx + 4.2 * scale, cy - 1.2 * scale);
  // Legs
  doc.line(cx, cy + 3.2 * scale, cx - 3.2 * scale, cy + 8 * scale);
  doc.line(cx, cy + 3.2 * scale, cx + 3.2 * scale, cy + 8 * scale);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE_TEXT);
  doc.text(label, cx, cy + 12 * scale, { align: 'center' });
}

function drawUseCaseOval(
  doc: jsPDF,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lines: string[],
  highlight = false
) {
  doc.setFillColor(...(highlight ? HIGHLIGHT_BLUE : LIGHT_BLUE));
  doc.setDrawColor(...(highlight ? NAVY : BORDER_BLUE));
  doc.setLineWidth(highlight ? 0.65 : 0.45);
  doc.ellipse(cx, cy, rx, ry, 'FD');

  doc.setFont('helvetica', highlight ? 'bold' : 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...NAVY);
  const lineH = 3.0;
  const startY = cy - ((lines.length - 1) * lineH) / 2 + 1.0;
  lines.forEach((l, i) => {
    doc.text(l, cx, startY + i * lineH, { align: 'center' });
  });
}

function drawArrow(
  doc: jsPDF,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  dashed = false,
  label?: string,
  labelOffsetX = 0,
  labelOffsetY = -1.6
) {
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.35);
  if (dashed) {
    doc.setLineDashPattern([1.6, 1.2], 0);
  } else {
    doc.setLineDashPattern([], 0);
  }
  doc.line(x1, y1, x2, y2);
  doc.setLineDashPattern([], 0);

  // Open V arrowhead
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 2.4;
  const a1 = angle - Math.PI / 6;
  const a2 = angle + Math.PI / 6;
  doc.line(x2, y2, x2 - headLen * Math.cos(a1), y2 - headLen * Math.sin(a1));
  doc.line(x2, y2, x2 - headLen * Math.cos(a2), y2 - headLen * Math.sin(a2));

  if (label) {
    const mx = (x1 + x2) / 2 + labelOffsetX;
    const my = (y1 + y2) / 2 + labelOffsetY;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(51, 65, 85);
    const lLines = label.split('\n');
    lLines.forEach((ll, idx) => {
      doc.text(ll, mx, my + idx * 2.5, { align: 'center' });
    });
  }
}

function drawSolidLine(doc: jsPDF, x1: number, y1: number, x2: number, y2: number) {
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.35);
  doc.setLineDashPattern([], 0);
  doc.line(x1, y1, x2, y2);
}

function drawIndividualLegend(doc: jsPDF, x: number, y: number, w: number) {
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, w, 9.5, 1.5, 1.5, 'FD');

  const midY = y + 4.8;
  // Association
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.4);
  doc.line(x + 8, midY, x + 18, midY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('Asociación', x + 20, midY + 1);

  // Dashed include/extend
  drawArrow(doc, x + 44, midY, x + 56, midY, true);
  doc.text('<<include>> / <<extend>>', x + 58, midY + 1);

  // Oval
  doc.setFillColor(...LIGHT_BLUE);
  doc.setDrawColor(...BORDER_BLUE);
  doc.setLineWidth(0.35);
  doc.ellipse(x + 101, midY, 4.5, 2.2, 'FD');
  doc.text('Caso de Uso', x + 108, midY + 1);
}

function drawGeneralUseCaseDiagram(doc: jsPDF, startY: number): number {
  const x = MARGIN;
  const y = startY;
  const w = CONTENT_W;
  const h = 122;

  drawDiagramCanvas(doc, x, y, w, h);

  // Top Visual Paradigm-style banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(x + 2.5, y + 2.5, w - 5, 13, 'FD');
  doc.setFillColor(...NAVY);
  doc.rect(x + 2.5, y + 2.5, 1.8, 13, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text('REPOSITORIO DIGITAL UPTMKR', x + 7, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text('Diagrama de Casos de Uso · Sistema de Gestión de Repositorio', x + 7, y + 13);

  // Visual Paradigm badge
  doc.setFillColor(226, 232, 240);
  doc.roundedRect(x + w - 27, y + 5, 21, 5.5, 1, 1, 'F');
  doc.setFontSize(6.2);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('Visual Paradigm', x + w - 16.5, y + 8.7, { align: 'center' });

  // System Boundary
  const bx = x + 42;
  const by = y + 20;
  const bw = w - 47;
  const bh = 97;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.45);
  doc.roundedRect(bx, by, bw, bh, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...NAVY);
  doc.text('Límite del Sistema: REPOSITORIO DIGITAL UPTMKR', bx + bw / 2, by + 5.2, { align: 'center' });

  // Actors
  const ax = x + 17;
  const adminY = y + 40;
  const editorY = y + 64;
  const viewerY = y + 86;
  drawStickActor(doc, ax, adminY, 'Administrador', 0.85);
  drawStickActor(doc, ax, editorY, 'Editor', 0.85);
  drawStickActor(doc, ax, viewerY, 'Viewer', 0.85);

  // Ovals inside boundary
  const cu01 = { x: bx + 65, y: by + 16, rx: 19, ry: 6.5 };
  const cu02 = { x: bx + 27, y: by + 30, rx: 18, ry: 6.5 };
  const cu03 = { x: bx + 27, y: by + 46, rx: 18, ry: 6.5 };
  const cu04 = { x: bx + 104, y: by + 38, rx: 19, ry: 6.5 };
  const cu05 = { x: bx + 27, y: by + 62, rx: 18, ry: 6.5 };
  const cu07 = { x: bx + 104, y: by + 57, rx: 19, ry: 6.8 };
  const cu08 = { x: bx + 27, y: by + 77, rx: 18, ry: 6.2 };
  const cu06 = { x: bx + 104, y: by + 76, rx: 18, ry: 6.2 };
  const cu09 = { x: bx + 27, y: by + 90, rx: 18, ry: 5.5 };

  // Associations (draw before ovals so lines end cleanly at edges)
  const aRight = ax + 4.5;
  // Admin associations
  [cu01, cu02, cu03, cu04, cu05, cu08].forEach((t) => {
    drawSolidLine(doc, aRight, adminY - 1, t.x - t.rx + 2, t.y);
  });
  // Editor associations
  [cu01, cu03, cu08, cu09].forEach((t) => {
    drawSolidLine(doc, aRight, editorY - 1, t.x - t.rx + 2, t.y);
  });
  // Viewer associations
  [cu01, cu08, cu09].forEach((t) => {
    drawSolidLine(doc, aRight, viewerY - 1, t.x - t.rx + 2, t.y);
  });

  // Include / Extend relationships
  drawArrow(doc, cu02.x + 14, cu02.y - 4, cu01.x - 14, cu01.y + 4, true, '<<include>>', -4, -1.5);
  drawArrow(doc, cu03.x + 14, cu03.y - 5, cu01.x - 8, cu01.y + 6, true, '<<include>>', -2, 0);
  drawArrow(doc, cu04.x - 14, cu04.y - 4, cu01.x + 13, cu01.y + 4, true, '<<include>>', 5, -2);
  drawArrow(doc, cu05.x + 15, cu05.y - 4, cu01.x - 2, cu01.y + 6.5, true, '<<include>>', 5, 6);
  drawArrow(doc, cu03.x + 18, cu03.y - 1, cu04.x - 19, cu04.y + 1, true, '<<extend>>', 0, -1.5);
  drawArrow(doc, cu07.x - 19, cu07.y + 1, cu05.x + 18, cu05.y - 1, true, '<<extend>>', 0, -1.8);
  drawArrow(doc, cu06.x - 16, cu06.y - 4, cu03.x + 16, cu03.y + 4, true, '<<extend>>', 4, -2);
  drawArrow(doc, cu06.x - 18, cu06.y - 1, cu05.x + 18, cu05.y + 2, true, '<<extend>>', 0, 3);
  drawArrow(doc, cu06.x - 10, cu06.y - 6, cu01.x + 6, cu01.y + 6.5, true, '<<extend>>', 7, -4);

  // Draw ovals on top
  drawUseCaseOval(doc, cu01.x, cu01.y, cu01.rx, cu01.ry, ['CU-01: Autenticación', 'de usuarios']);
  drawUseCaseOval(doc, cu02.x, cu02.y, cu02.rx, cu02.ry, ['CU-02: Registro de', 'nuevos Usuarios']);
  drawUseCaseOval(doc, cu03.x, cu03.y, cu03.rx, cu03.ry, ['CU-03: Registro y control', 'de proyectos']);
  drawUseCaseOval(doc, cu04.x, cu04.y, cu04.rx, cu04.ry, ['CU-04: Registro y control', 'de PNF']);
  drawUseCaseOval(doc, cu05.x, cu05.y, cu05.rx, cu05.ry, ['CU-05:', 'Bases de Datos']);
  drawUseCaseOval(doc, cu07.x, cu07.y, cu07.rx, cu07.ry, ['CU-07:', 'Respaldo y restauración', 'de Bases de Datos']);
  drawUseCaseOval(doc, cu08.x, cu08.y, cu08.rx, cu08.ry, ['CU-08: Generación de', 'Reportes']);
  drawUseCaseOval(doc, cu06.x, cu06.y, cu06.rx, cu06.ry, ['CU-06:', 'Logs de usuarios']);
  drawUseCaseOval(doc, cu09.x, cu09.y, cu09.rx, cu09.ry, ['CU-09:', 'Consultar Proyectos']);

  // Legend box bottom-left
  const lx = x + 3;
  const ly = y + 99;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.roundedRect(lx, ly, 36.5, 19, 1.2, 1.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(...NAVY);
  doc.text('LEYENDA', lx + 2, ly + 4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.4);
  doc.setTextColor(...SLATE_TEXT);
  doc.line(lx + 2, ly + 7.2, lx + 7, ly + 7.2);
  doc.text('Asociación', lx + 8.5, ly + 8);
  drawArrow(doc, lx + 2, ly + 10.7, lx + 7, ly + 10.7, true);
  doc.text('<<include>> / <<extend>>', lx + 8.5, ly + 11.4);
  doc.setFillColor(...LIGHT_BLUE);
  doc.setDrawColor(...BORDER_BLUE);
  doc.ellipse(lx + 4.5, ly + 14.3, 2.5, 1.3, 'FD');
  doc.text('Caso de Uso', lx + 8.5, ly + 14.8);
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.rect(lx + 2.2, ly + 16.4, 4.6, 1.8, 'FD');
  doc.text('Límite del Sistema', lx + 8.5, ly + 17.8);

  return y + h + 5;
}

interface IndividualDiagramSpec {
  codeTitle: string;
  subtitle: string;
  actors: string[];
  mainLines: string[];
  targets: {
    lines: string[];
    relLabel: string;
  }[];
  figureCaption: string;
  actorsText: string;
  includeText: string;
  extendText: string;
  explanationText: string;
}

function drawIndividualUseCaseDiagram(doc: jsPDF, spec: IndividualDiagramSpec, startY: number): number {
  const x = MARGIN;
  const y = startY;
  const w = CONTENT_W;
  const h = 94;

  drawDiagramCanvas(doc, x, y, w, h);

  // Diagram Title & Subtitle
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(spec.codeTitle, x + w / 2, y + 7.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(spec.subtitle, x + w / 2, y + 12.2, { align: 'center' });

  // System Boundary
  const bx = x + 38;
  const by = y + 16;
  const bw = w - 44;
  const bh = 62;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.45);
  doc.roundedRect(bx, by, bw, bh, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...NAVY);
  doc.text('Límite del Sistema: REPOSITORIO DIGITAL UPTMKR', bx + bw / 2, by + 5.2, { align: 'center' });

  // Main oval
  const mainCx = bx + 33;
  const mainCy = by + bh / 2 + 2;
  const mainRx = 22;
  const mainRy = 10;

  // Actors on left
  const actorX = x + 18;
  const actorCount = spec.actors.length;
  const actorPositions: number[] =
    actorCount === 1
      ? [mainCy]
      : actorCount === 2
      ? [by + 20, by + 48]
      : [by + 14, by + 34, by + 54];

  spec.actors.forEach((actorName, i) => {
    const ay = actorPositions[i];
    drawStickActor(doc, actorX, ay, actorName, actorCount === 3 ? 0.72 : 0.85);
    drawArrow(doc, actorX + 5.5, ay, mainCx - mainRx - 1, mainCy + (i - (actorCount - 1) / 2) * 3.5, false);
  });

  // Target ovals on right
  const targetCx = bx + bw - 26;
  const tCount = spec.targets.length;
  const targetYs: number[] =
    tCount === 2 ? [by + 21, by + 48] : [by + 16, by + 35, by + 53];
  const tRx = 21;
  const tRy = tCount === 3 ? 7.2 : 8.5;

  spec.targets.forEach((t, i) => {
    const ty = targetYs[i];
    drawArrow(
      doc,
      mainCx + mainRx - 1,
      mainCy + (ty - mainCy) * 0.18,
      targetCx - tRx - 1,
      ty,
      true,
      t.relLabel,
      0,
      i === 0 ? -2.2 : 2.8
    );
    drawUseCaseOval(doc, targetCx, ty, tRx, tRy, t.lines, false);
  });

  // Main oval drawn last for clean edges
  drawUseCaseOval(doc, mainCx, mainCy, mainRx, mainRy, spec.mainLines, true);

  // Legend at bottom of diagram
  drawIndividualLegend(doc, x + 22, y + h - 12.5, w - 44);

  return y + h + 5;
}

function drawActivityDiagram(doc: jsPDF, startY: number): number {
  const x = MARGIN;
  const y = startY;
  const w = CONTENT_W;
  const h = 134;

  drawDiagramCanvas(doc, x, y, w, h);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text('DIAGRAMA DE ACTIVIDADES: REPOSITORIO DIGITAL UPTMKR', x + w / 2, y + 7.5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text('Gestión y Control de Proyectos - Modelo UML de Actividades', x + w / 2, y + 12, { align: 'center' });

  // 4 Swimlanes
  const sx = x + 4;
  const sy = y + 16;
  const sw = w - 8;
  const sh = h - 20;
  const colW = sw / 4;
  const lanes = ['Editor / Admin', 'Sistema Web UPTMKR', 'Base de Datos', 'Auditoría / Logs'];
  const headerColors: [number, number, number][] = [
    [43, 108, 152],
    [35, 92, 134],
    [27, 68, 104],
    [40, 118, 134],
  ];

  lanes.forEach((lane, i) => {
    const lx = sx + i * colW;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.35);
    doc.rect(lx, sy, colW, sh, 'FD');
    doc.setFillColor(...headerColors[i]);
    doc.rect(lx, sy, colW, 8.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(255, 255, 255);
    doc.text(lane, lx + colW / 2, sy + 5.6, { align: 'center' });
  });

  const cx = (laneIdx: number) => sx + laneIdx * colW + colW / 2;

  const drawBox = (laneIdx: number, cy: number, lines: string[], bw = 34, bh = 11) => {
    const bx = cx(laneIdx) - bw / 2;
    const by = cy - bh / 2;
    doc.setFillColor(...LIGHT_BLUE);
    doc.setDrawColor(...BORDER_BLUE);
    doc.setLineWidth(0.4);
    doc.roundedRect(bx, by, bw, bh, 2.2, 2.2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.4);
    doc.setTextColor(...NAVY);
    const lh = 2.8;
    const ty = cy - ((lines.length - 1) * lh) / 2 + 0.9;
    lines.forEach((l, idx) => doc.text(l, cx(laneIdx), ty + idx * lh, { align: 'center' }));
  };

  const drawDiamond = (laneIdx: number, cy: number, lines: string[]) => {
    const mx = cx(laneIdx);
    const rx = 13;
    const ry = 7.5;
    doc.setFillColor(219, 234, 254);
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.4);
    doc.lines(
      [
        [rx, ry],
        [-rx, ry],
        [-rx, -ry],
        [rx, -ry],
      ],
      mx,
      cy - ry,
      [1, 1],
      'FD',
      true
    );
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...NAVY);
    lines.forEach((l, idx) => doc.text(l, mx, cy - 0.6 + idx * 2.6, { align: 'center' }));
  };

  const drawEndNode = (laneIdx: number, cy: number, label: string) => {
    const mx = cx(laneIdx);
    doc.setDrawColor(30, 41, 59);
    doc.setFillColor(255, 255, 255);
    doc.setLineWidth(0.45);
    doc.circle(mx, cy, 2.8, 'FD');
    doc.setFillColor(30, 41, 59);
    doc.circle(mx, cy, 1.6, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...SLATE_TEXT);
    doc.text(label, mx, cy + 6, { align: 'center' });
  };

  // Start node
  doc.setFillColor(30, 41, 59);
  doc.circle(cx(0), sy + 14.5, 2.3, 'F');
  drawArrow(doc, cx(0), sy + 16.8, cx(0), sy + 21.5);

  // Row 1: Ingresar credenciales -> Validar credenciales -> Consultar Usuarios
  const r1 = sy + 27;
  drawBox(0, r1, ['Ingresar credenciales', '(Usuario y Clave)']);
  drawBox(1, r1, ['Validar credenciales']);
  drawBox(2, r1, ['Consultar Usuarios']);
  drawArrow(doc, cx(0) + 17, r1, cx(1) - 17, r1);
  drawArrow(doc, cx(1) + 17, r1, cx(2) - 17, r1);

  // Row 2: Decision ¿Credenciales válidas?
  const r2 = sy + 45;
  drawDiamond(1, r2, ['¿Credenciales', 'válidas?']);
  // Arrow from Consultar Usuarios down then left to diamond
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.35);
  doc.line(cx(2), r1 + 5.5, cx(2), r2);
  drawArrow(doc, cx(2), r2, cx(1) + 13, r2);

  // No branch -> Mostrar error de acceso -> Fin de sesión
  drawBox(0, r2, ['Mostrar error de acceso'], 34, 9.5);
  drawArrow(doc, cx(1) - 13, r2, cx(0) + 17, r2, false, 'No', 0, -1.5);
  drawEndNode(0, sy + 57, 'Fin de sesión');
  drawArrow(doc, cx(0), r2 + 4.8, cx(0), sy + 54);

  // Yes branch -> fork bar -> Cargar proyecto y PDF
  const r3 = sy + 72;
  drawArrow(doc, cx(1), r2 + 7.5, cx(1), sy + 59.5, false, 'Sí', 3, 0);
  doc.setLineWidth(0.9);
  doc.setDrawColor(...NAVY);
  doc.line(cx(1) - 6, sy + 60, cx(1) + 6, sy + 60);
  doc.setLineWidth(0.35);
  doc.setDrawColor(71, 85, 105);
  doc.line(cx(1), sy + 60, cx(1), sy + 63);
  doc.line(cx(1), sy + 63, cx(0) - 19, sy + 63);
  doc.line(cx(0) - 19, sy + 63, cx(0) - 19, r3);
  drawArrow(doc, cx(0) - 19, r3, cx(0) - 17, r3);

  // Row 3: Cargar proyecto y PDF -> Validar datos y PNF
  drawBox(0, r3, ['Cargar proyecto y PDF', '(metadatos y PNF)']);
  drawBox(1, r3, ['Validar datos y PNF'], 34, 9.5);
  drawArrow(doc, cx(0) + 17, r3, cx(1) - 17, r3);

  // Row 4: Decision ¿Datos válidos?
  const r4 = sy + 88;
  drawDiamond(1, r4, ['¿Datos', 'válidos?']);
  drawArrow(doc, cx(1), r3 + 4.8, cx(1), r4 - 7.5);

  // No branch -> Notificar errores / Solicitar corrección -> loop back up
  drawBox(0, r4, ['Notificar errores /', 'Solicitar corrección']);
  drawArrow(doc, cx(1) - 13, r4, cx(0) + 17, r4, false, 'No', 0, -1.5);
  drawArrow(doc, cx(0), r4 - 5.5, cx(0), r3 + 5.5);

  // Yes branch -> Guardar proyecto y archivo -> Registrar en Logs
  drawBox(2, r4, ['Guardar proyecto', 'y archivo']);
  drawBox(3, r4, ['Registrar en Logs', '(Auditoría de actividad)']);
  drawArrow(doc, cx(1) + 13, r4, cx(2) - 17, r4, false, 'Sí', 0, -1.5);
  drawArrow(doc, cx(2) + 17, r4, cx(3) - 17, r4);

  // Row 5: Generar Reporte PDF/Excel -> Descargar Reporte -> Fin del proceso
  const r5 = sy + 102;
  drawBox(1, r5, ['Generar Reporte', 'PDF/Excel']);
  drawBox(0, r5, ['Descargar Reporte /', 'Confirmación']);
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.35);
  doc.line(cx(3), r4 + 5.5, cx(3), r5);
  drawArrow(doc, cx(3), r5, cx(1) + 17, r5);
  drawArrow(doc, cx(1) - 17, r5, cx(0) + 17, r5);

  drawEndNode(0, sy + 111.5, 'Fin del proceso');
  drawArrow(doc, cx(0), r5 + 5.5, cx(0), sy + 108.6);

  return y + h + 5;
}

function drawCommunicationDiagram(doc: jsPDF, startY: number): number {
  const x = MARGIN;
  const y = startY;
  const w = CONTENT_W;
  const h = 106;

  drawDiagramCanvas(doc, x, y, w, h);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text('DIAGRAMA DE COMUNICACIÓN - REPOSITORIO DIGITAL UPTMKR', x + w / 2, y + 7.5, { align: 'center' });
  doc.setDrawColor(...BORDER_BLUE);
  doc.setLineWidth(0.5);
  doc.line(x + 28, y + 9.2, x + w - 28, y + 9.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...MUTED);
  doc.text('Escenario: Registro de Proyectos y Auditoría', x + w / 2, y + 13.8, { align: 'center' });

  const drawObj = (ox: number, oy: number, ow: number, oh: number, label: string, sub?: string) => {
    doc.setFillColor(...LIGHT_BLUE);
    doc.setDrawColor(...BORDER_BLUE);
    doc.setLineWidth(0.45);
    doc.roundedRect(ox - ow / 2, oy - oh / 2, ow, oh, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...NAVY);
    if (sub) {
      doc.text(sub, ox, oy - 1.2, { align: 'center' });
      doc.text(label, ox, oy + 2.8, { align: 'center' });
    } else {
      doc.text(label, ox, oy + 1, { align: 'center' });
    }
  };

  // Node positions
  const nEditor = { x: x + 18, y: y + 48, w: 22, h: 15 };
  const nUI = { x: x + 56, y: y + 48, w: 26, h: 10 };
  const nAuth = { x: x + 88, y: y + 26, w: 28, h: 10 };
  const nProjCtrl = { x: x + 90, y: y + 66, w: 30, h: 10 };
  const nPNF = { x: x + 128, y: y + 46, w: 24, h: 10 };
  const nProjMod = { x: x + 128, y: y + 66, w: 26, h: 10 };
  const nLog = { x: x + 128, y: y + 86, w: 24, h: 10 };
  const nBD = { x: x + 161, y: y + 66, w: 22, h: 13 };

  // Links & numbered messages
  drawSolidLine(doc, nEditor.x + nEditor.w / 2, nEditor.y, nUI.x - nUI.w / 2, nUI.y);
  drawSolidLine(doc, nUI.x + 8, nUI.y - 5, nAuth.x - 10, nAuth.y + 5);
  drawSolidLine(doc, nUI.x + 8, nUI.y + 5, nProjCtrl.x - 12, nProjCtrl.y - 5);
  drawSolidLine(doc, nAuth.x + nAuth.w / 2, nAuth.y, nBD.x, nAuth.y);
  drawSolidLine(doc, nBD.x, nAuth.y, nBD.x, nBD.y - nBD.h / 2);
  drawSolidLine(doc, nProjCtrl.x + 12, nProjCtrl.y - 5, nPNF.x - nPNF.w / 2, nPNF.y);
  drawSolidLine(doc, nProjCtrl.x + nProjCtrl.w / 2, nProjCtrl.y, nProjMod.x - nProjMod.w / 2, nProjMod.y);
  drawSolidLine(doc, nProjCtrl.x + 10, nProjCtrl.y + 5, nLog.x - nLog.w / 2, nLog.y);
  drawSolidLine(doc, nProjMod.x + nProjMod.w / 2, nProjMod.y, nBD.x - nBD.w / 2, nBD.y);
  drawSolidLine(doc, nLog.x + nLog.w / 2, nLog.y, nBD.x - 3, nBD.y + nBD.h / 2);

  // Message labels
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('1: enviarCredenciales ->', x + 36, y + 37, { align: 'center' });
  doc.text('4: enviarDatosProyecto ->', x + 36, y + 44, { align: 'center' });
  doc.text('<- 3: mostrarPanel()', x + 36, y + 53, { align: 'center' });
  doc.text('<- 6: notificarRegistro()', x + 36, y + 57, { align: 'center' });

  doc.text('1.1: autenticar() ->', x + 68, y + 34, { align: 'center' });
  doc.text('<- 2: sesionValida()', x + 76, y + 39, { align: 'center' });
  doc.text('1.2: consultarUsuario(user, pass) ->', x + 131, y + 24.5, { align: 'center' });
  doc.text('4.1: registrarProyecto ->', x + 74, y + 55, { align: 'center' });
  doc.text('<- 5: mostrarExito()', x + 69, y + 61, { align: 'center' });

  doc.text('4.2: validarPNF() ->', x + 106, y + 54, { align: 'center' });
  doc.text('4.3: guardarProyecto ->', x + 109, y + 64.5, { align: 'center' });
  doc.text('4.3.1: insertProyecto() ->', x + 145, y + 64.5, { align: 'center' });
  doc.text('4.4: registrarLog() ->', x + 104, y + 79, { align: 'center' });
  doc.text('4.4.1: insertLog() ->', x + 152, y + 81, { align: 'center' });

  // Draw objects on top
  drawObj(nEditor.x, nEditor.y, nEditor.w, nEditor.h, ':Editor', '[Actor]');
  drawObj(nUI.x, nUI.y, nUI.w, nUI.h, ':UI_Repositorio');
  drawObj(nAuth.x, nAuth.y, nAuth.w, nAuth.h, ':AuthController');
  drawObj(nProjCtrl.x, nProjCtrl.y, nProjCtrl.w, nProjCtrl.h, ':ProyectoController');
  drawObj(nPNF.x, nPNF.y, nPNF.w, nPNF.h, ':PNF_Model');
  drawObj(nProjMod.x, nProjMod.y, nProjMod.w, nProjMod.h, ':Proyecto_Model');
  drawObj(nLog.x, nLog.y, nLog.w, nLog.h, ':LogService');
  drawObj(nBD.x, nBD.y, nBD.w, nBD.h, ':BaseDatos', '[BD]');

  // Legend
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.roundedRect(x + 4, y + h - 13, 46, 9.5, 1.2, 1.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(...NAVY);
  doc.text('Leyenda:', x + 6.5, y + h - 9.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.6);
  doc.setTextColor(...SLATE_TEXT);
  doc.text('-> Mensaje Sincrónico (orden secuencial)', x + 6.5, y + h - 5.5);

  return y + h + 5;
}

function drawCodeBlock(doc: jsPDF, lines: string[], startY: number): number {
  let y = startY;
  const lineH = 3.75;
  const padY = 4;
  const maxY = PAGE_H - 22;

  let idx = 0;
  while (idx < lines.length) {
    const availH = maxY - y - padY * 2;
    const fitCount = Math.max(1, Math.floor(availH / lineH));
    const slice = lines.slice(idx, idx + fitCount);
    const boxH = slice.length * lineH + padY * 2;

    doc.setFillColor(...CODE_BG);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(MARGIN, y, CONTENT_W, boxH, 'FD');
    doc.setFillColor(...NAVY);
    doc.rect(MARGIN, y, 1.2, boxH, 'F');

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(30, 41, 59);
    slice.forEach((line, li) => {
      doc.text(line, MARGIN + 4, y + padY + 2.5 + li * lineH);
    });

    idx += slice.length;
    y += boxH + 4;

    if (idx < lines.length) {
      doc.addPage();
      addHeaderFooter(doc);
      y = 22;
    }
  }
  return y;
}

export function buildUmlTechnicalReportPdf(): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });

  // ==================== PAGE 1: COVER ====================
  doc.setFillColor(...NAVY);
  doc.rect(MARGIN, 22, CONTENT_W, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text('UNIVERSIDAD POLITÉCNICA TERRITORIAL DEL ESTADO MÉRIDA', PAGE_W / 2, 32, { align: 'center' });
  doc.text('"KLÉBER RAMÍREZ" (UPTMKR)', PAGE_W / 2, 39, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...NAVY);
  doc.text('INFORME TÉCNICO DE ANÁLISIS', PAGE_W / 2, 78, { align: 'center' });
  doc.text('Y MODELADO UML', PAGE_W / 2, 89, { align: 'center' });

  doc.setFontSize(13);
  doc.setTextColor(...BLUE);
  doc.text('Sistema: REPOSITORIO DIGITAL UPTMKR', PAGE_W / 2, 104, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(...SLATE_TEXT);
  const coverSub = doc.splitTextToSize(
    'Especificación de Casos de Uso (CU-01 a CU-08), Diagrama General y Desglose Individual por Caso de Uso, Diagrama de Actividades con Carriles (Swimlanes), Diagrama de Colaboración / Comunicación y Código Fuente PlantUML',
    CONTENT_W - 14
  );
  doc.text(coverSub, PAGE_W / 2, 118, { align: 'center' });

  autoTable(doc, {
    startY: 160,
    margin: { left: MARGIN + 4, right: MARGIN + 4 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      cellPadding: 4.5,
      textColor: SLATE_TEXT,
      lineColor: [203, 213, 225],
      lineWidth: 0.3,
    },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: NAVY, fillColor: [241, 245, 249], cellWidth: 50 },
      1: { fillColor: [255, 255, 255] },
    },
    body: [
      ['Proyecto:', 'Repositorio Digital UPTMKR'],
      ['Estándar de Modelado:', 'UML (Unified Modeling Language) / Visual Paradigm AI & PlantUML'],
      ['Actores del Sistema:', 'Administrador, Editor, Viewer'],
      ['Fecha de Emisión:', 'Diciembre de 2026'],
    ],
  });

  // ==================== PAGE 2-3: SUMMARY & USE CASE TABLE ====================
  doc.addPage();
  addHeaderFooter(doc);

  let y = drawSectionHeading(doc, '1. Resumen Ejecutivo y Contenido del Informe', 26);
  y = drawParagraph(
    doc,
    'El presente informe compila el análisis y modelado formal bajo el estándar UML (Unified Modeling Language) para el sistema Repositorio Digital UPTMKR de la Universidad Politécnica Territorial del Estado Mérida "Kléber Ramírez". El documento integra la especificación estructurada de los ocho (8) casos de uso principales (CU-01 a CU-08), los diagramas visuales generados en formato de arquitectura digital (estilo Visual Paradigm), el desglose individual de cada caso de uso con sus actores y relaciones, el flujo operativo mediante un diagrama de actividades con carriles (swimlanes), el diagrama de colaboración/comunicación con mensajes numerados en orden secuencial y el código fuente PlantUML listo para importación o edición.',
    y
  );

  const tocItems = [
    '1. Resumen Ejecutivo y Contenido del Informe',
    '2. Especificación General de Casos de Uso (CU-01 a CU-08)',
    '3. Diagrama General de Casos de Uso y Explicación',
    '4. Desglose Individual por Caso de Uso (Modelos Visuales y Análisis)',
    '5. Diagrama de Actividades con Carriles (Swimlanes)',
    '6. Diagrama de Colaboración / Comunicación y Secuencia de Mensajes',
    '7. Anexo Técnico: Código Fuente PlantUML',
  ];
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_TEXT);
  y += 2;
  tocItems.forEach((item) => {
    doc.setFillColor(...NAVY);
    doc.circle(MARGIN + 5.5, y - 1.1, 0.7, 'F');
    doc.text(item, MARGIN + 9, y);
    y += 5.2;
  });

  y += 6;
  y = drawSectionHeading(doc, '2. Especificación General de Casos de Uso (CU-01 a CU-08)', y);
  y = drawParagraph(
    doc,
    'A continuación se detallan los 8 casos de uso solicitados, alineados con los tres niveles de acceso definidos para la plataforma (Administrador, Editor y Viewer).',
    y
  );

  autoTable(doc, {
    startY: y + 1,
    margin: { left: MARGIN, right: MARGIN, top: 22, bottom: 20 },
    theme: 'striped',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 3.5,
    },
    styles: {
      font: 'helvetica',
      fontSize: 8.3,
      cellPadding: 3.2,
      textColor: SLATE_TEXT,
      valign: 'top',
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: NAVY, cellWidth: 15 },
      1: { fontStyle: 'bold', textColor: NAVY, cellWidth: 32 },
      2: { cellWidth: 27 },
      3: { cellWidth: 62 },
      4: { cellWidth: 39.8 },
    },
    head: [['ID', 'Caso de Uso', 'Actor(es)', 'Descripción', 'Relaciones UML']],
    body: [
      [
        'CU-01',
        'Autenticación de usuarios',
        'Administrador, Editor, Viewer',
        'Permite validar credenciales (usuario/correo y contraseña) para iniciar sesión y cargar el panel según el rol.',
        '<<include>> Validar Credenciales / Verificar Rol',
      ],
      [
        'CU-02',
        'Registro de nuevos Usuarios',
        'Administrador',
        'Permite crear cuentas nuevas, asignar roles (Editor/Viewer) y definir datos institucionales.',
        '<<include>> Autenticación de usuarios',
      ],
      [
        'CU-03',
        'Registro y control de proyectos',
        'Editor, Administrador',
        'Permite cargar, editar, catalogar (metadatos, autores, año, resumen, PDF) y cambiar el estado de los proyectos sociotecnológicos o tesis.',
        '<<include>> Autenticación de usuarios\n<<extend>> Registro y control de PNF',
      ],
      [
        'CU-04',
        'Registro y control de PNF',
        'Administrador',
        'Gestiona el catálogo de Programas Nacionales de Formación (código, nombre, trayectos, menciones) para clasificar los proyectos.',
        '<<include>> Autenticación de usuarios',
      ],
      [
        'CU-05',
        'Bases de Datos',
        'Administrador',
        'Permite supervisar el estado, integridad, tablas y parámetros de conexión de la base de datos del repositorio.',
        '<<include>> Autenticación de usuarios',
      ],
      [
        'CU-06',
        'Logs de usuarios',
        'Administrador',
        'Registra y permite auditar la trazabilidad de acciones (inicios de sesión, descargas, subidas, ediciones, eliminaciones) con fecha, hora e IP.',
        '<<extend>> desde CU-01, CU-02, CU-03, CU-04, CU-07',
      ],
      [
        'CU-07',
        'Respaldo y restauración de Bases de Datos',
        'Administrador',
        'Genera copias de seguridad (dumps SQL/comprimidos) y permite restaurar el sistema a un punto previo ante fallos.',
        '<<include>> Bases de Datos',
      ],
      [
        'CU-08',
        'Generación de Reportes',
        'Administrador, Editor, Viewer',
        'Exporta listados estadísticos y fichas de proyectos en PDF/Excel (por PNF, año, estado o autor).',
        '<<include>> Autenticación de usuarios',
      ],
    ],
    didDrawPage: () => {
      addHeaderFooter(doc);
    },
  });

  const afterTableY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100) + 6;
  drawParagraph(
    doc,
    'Nota: El actor Viewer tiene acceso principalmente a la autenticación, consulta/visualización de proyectos y generación/descarga de reportes o fichas básicas.',
    afterTableY,
    9.2,
    true
  );

  // ==================== PAGE 4: GENERAL USE CASE DIAGRAM ====================
  doc.addPage();
  addHeaderFooter(doc);
  y = drawSectionHeading(doc, '3. Diagrama General de Casos de Uso', 26);
  y = drawGeneralUseCaseDiagram(doc, y);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.8);
  doc.setTextColor(...MUTED);
  doc.text(
    'Figura 1. Diagrama de Casos de Uso del Repositorio Digital UPTMKR (actores: Administrador, Editor y Viewer).',
    PAGE_W / 2,
    y,
    { align: 'center' }
  );
  y += 7;

  y = drawParagraph(
    doc,
    'Este diagrama define el alcance funcional del sistema Repositorio Digital UPTMKR (representado por el rectángulo o límite del sistema) y quién interactúa con cada módulo:',
    y,
    9.6
  );

  y = drawBulletLabeled(
    doc,
    'Actores - Administrador:',
    'Tiene acceso total a la gestión (usuarios, PNF, proyectos, bases de datos, respaldos, logs y reportes).',
    y + 1
  );
  y = drawBulletLabeled(
    doc,
    'Actores - Editor:',
    'Se encarga de autenticarse, registrar y controlar proyectos, consultar el repositorio y generar reportes.',
    y
  );
  y = drawBulletLabeled(
    doc,
    'Actores - Viewer:',
    'Solo puede autenticarse, consultar proyectos y generar/descargar reportes básicos.',
    y
  );
  y = drawBulletLabeled(
    doc,
    'Relaciones <<include>> (Obligatorias):',
    'La mayoría de las operaciones administrativas y de edición (CU-02, CU-03, CU-04, CU-05 y CU-08) requieren pasar previamente por CU-01 Autenticación de usuarios.',
    y
  );
  drawBulletLabeled(
    doc,
    'Relaciones <<extend>> (Opcionales o de extensión):',
    'CU-06 Logs de usuarios extiende el comportamiento de acciones críticas para registrar trazabilidad/auditoría; CU-07 Respaldo y restauración extiende la gestión de Bases de Datos; y el registro de proyectos puede vincularse con la gestión de PNF.',
    y
  );

  // ==================== PAGES 5-12: INDIVIDUAL USE CASES ====================
  const individuals: IndividualDiagramSpec[] = [
    {
      codeTitle: 'CU-01: Autenticación de usuarios',
      subtitle: 'Módulo de Acceso y Seguridad - Repositorio Digital UPTMKR',
      actors: ['Administrador', 'Editor', 'Viewer'],
      mainLines: ['CU-01:', 'Autenticación', 'de usuarios'],
      targets: [
        { lines: ['Validar', 'Credenciales'], relLabel: '<<include>>' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>\nRegistrar acceso' },
      ],
      figureCaption: 'Figura 2. Modelo visual individual de CU-01: Autenticación de usuarios.',
      actorsText: 'Administrador, Editor, Viewer.',
      includeText: 'Validar Credenciales (obligatorio para comprobar identidad y roles en la base de datos).',
      extendText: 'CU-06: Logs de usuarios (extiende opcionalmente el flujo para registrar la bitácora de inicio de sesión con marca de tiempo e IP).',
      explanationText:
        'Es la puerta de acceso al repositorio. El sistema valida las credenciales institucionales de los tres actores. Dependiendo de los permisos obtenidos tras la validación, el sistema redirige al usuario a su panel de control correspondiente: el Administrador accede a herramientas globales de sistema y bases de datos, el Editor a la gestión documental de proyectos, y el Viewer a la consulta y descarga de reportes.',
    },
    {
      codeTitle: 'CU-02: Registro de nuevos Usuarios',
      subtitle: 'Módulo de Gestión de Usuarios - Repositorio Digital UPTMKR',
      actors: ['Administrador'],
      mainLines: ['CU-02:', 'Registro de nuevos', 'Usuarios'],
      targets: [
        { lines: ['CU-01:', 'Autenticación de', 'usuarios'], relLabel: '<<include>>' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>\nAuditoría de registro' },
      ],
      figureCaption: 'Figura 3. Modelo visual individual de CU-02: Registro de nuevos Usuarios.',
      actorsText: 'Administrador.',
      includeText: 'CU-01: Autenticación de usuarios (el Administrador debe estar debidamente autenticado para poder crear cuentas).',
      extendText: 'CU-06: Logs de usuarios (registra de forma auditable quién creó la cuenta, cuándo y con qué rol).',
      explanationText:
        'Permite la creación y asignación de cuentas institucionales en el repositorio. El Administrador introduce los datos del nuevo usuario, le asigna su rol específico (Editor o Viewer) y asocia su dependencia o Programa Nacional de Formación (PNF). Al guardar, se genera el registro en la base de datos y se dispara el log de auditoría.',
    },
    {
      codeTitle: 'CU-03: Registro y control de proyectos',
      subtitle: 'Módulo de Gestión Documental y Tesis - Repositorio Digital UPTMKR',
      actors: ['Editor', 'Administrador'],
      mainLines: ['CU-03:', 'Registro y control', 'de proyectos'],
      targets: [
        { lines: ['CU-01:', 'Autenticación', 'de usuarios'], relLabel: '<<include>>' },
        { lines: ['CU-04:', 'Registro y control', 'de PNF'], relLabel: '<<extend>>\nVincular PNF' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>\nAuditoría' },
      ],
      figureCaption: 'Figura 4. Modelo visual individual de CU-03: Registro y control de proyectos.',
      actorsText: 'Editor, Administrador.',
      includeText: 'CU-01: Autenticación de usuarios (para ingresar la documentación y metadata).',
      extendText:
        'CU-04: Registro y control de PNF (vincular el proyecto a un PNF existente en el catálogo académico) y CU-06: Logs de usuarios (registrar la auditoría de creación, edición, aprobación o modificación del proyecto).',
      explanationText:
        'Es el caso de uso medular del repositorio. Permite cargar, catalogar y gestionar los proyectos sociotecnológicos, trabajos de grado y tesis de la UPTMKR. Se registran metadatos clave (título, autores, tutor, resumen, palabras clave, año, trayecto) y se adjunta el documento digital en formato PDF.',
    },
    {
      codeTitle: 'CU-04: Registro y control de PNF',
      subtitle: 'Módulo de Programas Nacionales de Formación - Repositorio Digital UPTMKR',
      actors: ['Administrador'],
      mainLines: ['CU-04:', 'Registro y control', 'de PNF'],
      targets: [
        { lines: ['CU-01:', 'Autenticación', 'de usuarios'], relLabel: '<<include>>' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>\nAuditoría de PNF' },
      ],
      figureCaption: 'Figura 5. Modelo visual individual de CU-04: Registro y control de PNF.',
      actorsText: 'Administrador.',
      includeText: 'CU-01: Autenticación de usuarios.',
      extendText: 'CU-06: Logs de usuarios (auditoría de creación o alteración de programas).',
      explanationText:
        'Permite gestionar el catálogo de los Programas Nacionales de Formación (PNF) de la UPTMKR (ej. PNF en Informática, PNF en Administración, PNF en Turismo, etc.). El Administrador registra códigos, nombres, trayectos académicos y menciones, asegurando que los proyectos cargados en CU-03 siempre estén correctamente clasificados.',
    },
    {
      codeTitle: 'CU-05: Bases de Datos',
      subtitle: 'Módulo de Administración y Control de Datos - Repositorio Digital UPTMKR',
      actors: ['Administrador'],
      mainLines: ['CU-05:', 'Bases de Datos'],
      targets: [
        { lines: ['CU-01:', 'Autenticación de', 'usuarios'], relLabel: '<<include>>' },
        { lines: ['CU-07:', 'Respaldo y', 'restauración BD'], relLabel: '<<include>>' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>' },
      ],
      figureCaption: 'Figura 6. Modelo visual individual de CU-05: Bases de Datos.',
      actorsText: 'Administrador.',
      includeText:
        'CU-01: Autenticación de usuarios (acceso exclusivo a administración) y CU-07: Respaldo y restauración de Bases de Datos (la gestión integral de la BD incluye o se enlaza con sus rutinas de respaldo).',
      extendText: 'CU-06: Logs de usuarios (para auditar alteraciones, consultas o mantenimiento a nivel de datos).',
      explanationText:
        'Este caso de uso permite al Administrador monitorear el estado, conexión, almacenamiento y consistencia de las colecciones y estructuras del repositorio (usuarios, proyectos, PNF, logs, etc.). Es la interfaz de supervisión de infraestructura de datos.',
    },
    {
      codeTitle: 'CU-06: Logs de usuarios',
      subtitle: 'Módulo de Auditoría y Trazabilidad - Repositorio Digital UPTMKR',
      actors: ['Administrador'],
      mainLines: ['CU-06:', 'Logs de usuarios'],
      targets: [
        { lines: ['CU-01:', 'Autenticación de', 'usuarios'], relLabel: '<<extend>>' },
        { lines: ['CU-03:', 'Registro y control', 'de proyectos'], relLabel: '<<extend>>' },
        { lines: ['CU-05:', 'Bases de Datos'], relLabel: '<<extend>>' },
      ],
      figureCaption: 'Figura 7. Modelo visual individual de CU-06: Logs de usuarios.',
      actorsText: 'Administrador.',
      includeText: 'N/A (funciona como extensión transversal hacia otros casos de uso).',
      extendText: 'Extiende a CU-01, CU-03, CU-05 y demás módulos operacionales.',
      explanationText:
        'Se encarga de capturar la trazabilidad completa del sistema. El Administrador consulta la bitácora de auditoría en la que se registran de forma automática eventos tales como: inicio de sesión, inserción de nuevos proyectos, modificación de usuarios, cambios en PNF y tareas de bases de datos. Cada log contiene usuario, acción, IP, fecha y hora.',
    },
    {
      codeTitle: 'CU-07: Respaldo y restauración de Bases de Datos',
      subtitle: 'Módulo de Seguridad y Recuperación de Datos - Repositorio Digital UPTMKR',
      actors: ['Administrador'],
      mainLines: ['CU-07: Respaldo y', 'restauración de', 'Bases de Datos'],
      targets: [
        { lines: ['CU-05:', 'Bases de Datos'], relLabel: '<<include>>' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>\nRegistrar backup' },
      ],
      figureCaption: 'Figura 8. Modelo visual individual de CU-07: Respaldo y restauración de Bases de Datos.',
      actorsText: 'Administrador.',
      includeText: 'CU-05: Bases de Datos (requiere el módulo de acceso a BD para generar respaldos o restaurar colecciones).',
      extendText: 'CU-06: Logs de usuarios (registrar backup ejecutado o restauración aplicada).',
      explanationText:
        'Salvaguarda la integridad de la información institucional ante fallas, pérdida de datos o migraciones. Permite al Administrador generar copias de seguridad (.json / comprimidos) del repositorio y, en caso de contingencia, restaurar el sistema a un punto de control previo garantizado.',
    },
    {
      codeTitle: 'CU-08: Generación de Reportes',
      subtitle: 'Módulo de Reportes Estadísticos e Informes - Repositorio Digital UPTMKR',
      actors: ['Administrador', 'Editor', 'Viewer'],
      mainLines: ['CU-08:', 'Generación de', 'Reportes'],
      targets: [
        { lines: ['CU-01:', 'Autenticación', 'de usuarios'], relLabel: '<<include>>' },
        { lines: ['CU-06:', 'Logs de usuarios'], relLabel: '<<extend>>\nRegistrar descarga' },
      ],
      figureCaption: 'Figura 9. Modelo visual individual de CU-08: Generación de Reportes.',
      actorsText: 'Administrador, Editor, Viewer.',
      includeText: 'CU-01: Autenticación de usuarios.',
      extendText: 'CU-06: Logs de usuarios (registrar la generación y descarga de informes).',
      explanationText:
        'Proporciona capacidades de visualización, consolidación y descarga de información. Genera reportes estadísticos y listados de proyectos (por PNF, por autor, por año o por estado) en formatos exportables como PDF y Excel. Los visores e investigadores pueden descargar fichas de consulta, mientras que los editores y administradores extraen reportes de gestión y métricas académicas.',
    },
  ];

  individuals.forEach((spec, idx) => {
    doc.addPage();
    addHeaderFooter(doc);
    let cy = 26;
    if (idx === 0) {
      cy = drawSectionHeading(doc, '4. Desglose Individual de Casos de Uso (CU-01 a CU-08)', cy);
    }
    cy = drawSubHeading(doc, spec.codeTitle, cy);
    cy = drawIndividualUseCaseDiagram(doc, spec, cy);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(...MUTED);
    doc.text(spec.figureCaption, PAGE_W / 2, cy, { align: 'center' });
    cy += 7;

    cy = drawLabeledParagraph(doc, 'Actores participantes:', spec.actorsText, cy);
    cy = drawLabeledParagraph(doc, 'Relación <<include>>:', spec.includeText, cy);
    cy = drawLabeledParagraph(doc, 'Relación <<extend>>:', spec.extendText, cy);
    drawLabeledParagraph(doc, 'Explicación:', spec.explanationText, cy);
  });

  // ==================== PAGE 13: ACTIVITY DIAGRAM ====================
  doc.addPage();
  addHeaderFooter(doc);
  y = drawSectionHeading(doc, '5. Diagrama de Actividades con Carriles (Swimlanes)', 26);
  y = drawActivityDiagram(doc, y);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.8);
  doc.setTextColor(...MUTED);
  doc.text('Figura 10. Diagrama de Actividades con carriles (Swimlanes) para el Repositorio Digital UPTMKR.', PAGE_W / 2, y, {
    align: 'center',
  });
  y += 7;

  y = drawParagraph(
    doc,
    'Este diagrama modela el flujo de trabajo paso a paso para el proceso central de Gestión y Control de Proyectos, separando responsabilidades en cuatro carriles verticales:',
    y,
    9.6
  );
  y = drawLabeledParagraph(
    doc,
    '1. Editor / Admin:',
    'Inicia el proceso ingresando sus credenciales, carga los metadatos del proyecto y el archivo PDF, y al final descarga el reporte o confirmación.',
    y + 1
  );
  y = drawLabeledParagraph(
    doc,
    '2. Sistema Web UPTMKR:',
    'Actúa como controlador lógico; valida las credenciales de acceso, evalúa mediante rombos de decisión (¿Credenciales válidas?, ¿Datos válidos?) si el flujo continúa o solicita correcciones, y compila el reporte final en PDF/Excel.',
    y
  );
  y = drawLabeledParagraph(
    doc,
    '3. Base de Datos:',
    'Ejecuta las consultas de validación de usuarios y almacena de forma persistente los datos del proyecto y la ruta del archivo.',
    y
  );
  drawLabeledParagraph(
    doc,
    '4. Auditoría / Logs:',
    'Registra de forma automática cada evento exitoso para mantener el historial de cambios y seguridad del sistema.',
    y
  );

  // ==================== PAGES 14-15: COMMUNICATION DIAGRAM ====================
  doc.addPage();
  addHeaderFooter(doc);
  y = drawSectionHeading(doc, '6. Diagrama de Colaboración / Comunicación', 26);
  y = drawCommunicationDiagram(doc, y);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.8);
  doc.setTextColor(...MUTED);
  doc.text('Figura 11. Diagrama de Comunicación del Repositorio Digital UPTMKR con mensajes numerados.', PAGE_W / 2, y, {
    align: 'center',
  });
  y += 6;

  y = drawParagraph(
    doc,
    'Este diagrama muestra la interacción estructural y temporal entre los objetos del software durante el escenario de Registro de Proyectos y Auditoría, utilizando mensajes numerados secuencialmente.',
    y,
    9.5
  );

  autoTable(doc, {
    startY: y + 1,
    margin: { left: MARGIN, right: MARGIN, top: 22, bottom: 20 },
    theme: 'striped',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 3.2,
    },
    styles: {
      font: 'helvetica',
      fontSize: 8.3,
      cellPadding: 3,
      textColor: SLATE_TEXT,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: NAVY, cellWidth: 16 },
      1: { cellWidth: 36 },
      2: { cellWidth: 40 },
      3: { cellWidth: 83.8 },
    },
    head: [['Paso', 'Origen', 'Destino', 'Mensaje / Operación']],
    body: [
      ['1', ':Editor', ':UI_Repositorio', 'enviarCredenciales(user, pass)'],
      ['1.1', ':UI_Repositorio', ':AuthController', 'autenticar(user, pass)'],
      ['1.2', ':AuthController', ':BaseDatos', 'consultarUsuario(user, pass)'],
      ['1.3', ':BaseDatos', ':AuthController', 'retornarRol()'],
      ['2', ':AuthController', ':UI_Repositorio', 'sesionValida(token, rol)'],
      ['3', ':UI_Repositorio', ':Editor', 'mostrarPanelProyectos()'],
      ['4', ':Editor', ':UI_Repositorio', 'enviarDatosProyecto(datos, pdf, idPNF)'],
      ['4.1', ':UI_Repositorio', ':ProyectoController', 'registrarProyecto(datos, pdf, idPNF)'],
      ['4.2', ':ProyectoController', ':PNF_Model', 'validarPNF(idPNF) [-> 4.2.1: existePNF]'],
      ['4.3', ':ProyectoController', ':Proyecto_Model', 'guardarProyecto(datos, rutaPDF) [-> 4.3.1: insertProyecto]'],
      ['4.4', ':ProyectoController', ':LogService', "registrarLog(idUser, 'ALTA_PROYECTO', fecha) [-> 4.4.1: insertLog]"],
      ['5 / 6', ':ProyectoController', ':UI_Repositorio / :Editor', 'mostrarExito(idProyecto) / notificarRegistroExitoso()'],
    ],
    didDrawPage: () => {
      addHeaderFooter(doc);
    },
  });

  // ==================== PAGES 16-18: PLANTUML APPENDIX ====================
  doc.addPage();
  addHeaderFooter(doc);
  y = drawSectionHeading(doc, '7. Anexo Técnico: Código Fuente PlantUML', 26);
  y = drawParagraph(
    doc,
    'A continuación se incluye el código fuente en formato PlantUML correspondiente a los tres diagramas principales, listo para ser importado en Visual Paradigm, Lucidchart o renderizadores compatibles.',
    y,
    9.5
  );

  y = drawSubHeading(doc, '7.1. Código PlantUML - Diagrama de Casos de Uso', y + 2);
  y = drawCodeBlock(
    doc,
    [
      '@startuml',
      'left to right direction',
      'skinparam packageStyle rectangle',
      '',
      'actor "Administrador" as Admin',
      'actor "Editor" as Editor',
      'actor "Viewer" as Viewer',
      '',
      'rectangle "REPOSITORIO DIGITAL UPTMKR" {',
      '  usecase "CU-01: Autenticación\\nde usuarios" as CU01',
      '  usecase "CU-02: Registro de\\nnuevos Usuarios" as CU02',
      '  usecase "CU-03: Registro y control\\nde proyectos" as CU03',
      '  usecase "CU-04: Registro y control\\nde PNF" as CU04',
      '  usecase "CU-05: Bases de Datos" as CU05',
      '  usecase "CU-06: Logs de usuarios" as CU06',
      '  usecase "CU-07: Respaldo y restauración\\nde Bases de Datos" as CU07',
      '  usecase "CU-08: Generación de Reportes" as CU08',
      '  usecase "Consultar / Descargar\\nProyectos" as CU_Ver',
      '}',
      '',
      'Admin --> CU01',
      'Admin --> CU02',
      'Admin --> CU03',
      'Admin --> CU04',
      'Admin --> CU05',
      'Admin --> CU06',
      'Admin --> CU07',
      'Admin --> CU08',
      '',
      'Editor --> CU01',
      'Editor --> CU03',
      'Editor --> CU08',
      'Editor --> CU_Ver',
      '',
      'Viewer --> CU01',
      'Viewer --> CU08',
      'Viewer --> CU_Ver',
      '',
      'CU02 ..> CU01 : <<include>>',
      'CU03 ..> CU01 : <<include>>',
      'CU04 ..> CU01 : <<include>>',
      'CU05 ..> CU01 : <<include>>',
      'CU07 ..> CU05 : <<include>>',
      'CU08 ..> CU01 : <<include>>',
      '',
      'CU06 ..> CU01 : <<extend>>\\n(Registrar acceso)',
      'CU06 ..> CU03 : <<extend>>\\n(Registrar cambio)',
      'CU06 ..> CU07 : <<extend>>\\n(Registrar respaldo)',
      'CU04 <.. CU03 : <<extend>>\\n(Vincular PNF existente)',
      '@enduml',
    ],
    y
  );

  if (y > PAGE_H - 40) {
    doc.addPage();
    addHeaderFooter(doc);
    y = 24;
  }
  y = drawSubHeading(doc, '7.2. Código PlantUML - Diagrama de Actividades con Carriles', y + 2);
  y = drawCodeBlock(
    doc,
    [
      '@startuml',
      'title Diagrama de Actividades: Gestión de Proyectos - Repositorio Digital UPTMKR',
      '',
      '|Editor / Administrador|',
      'start',
      ':Ingresar credenciales\\n(Usuario y Contraseña);',
      '',
      '|Sistema (Repositorio UPTMKR)|',
      ':Validar credenciales;',
      '',
      '|Base de Datos|',
      ':Consultar tabla Usuarios;',
      '',
      '|Sistema (Repositorio UPTMKR)|',
      'if (¿Credenciales válidas?) then (Sí)',
      '  :Iniciar sesión y cargar\\npermisos según Rol;',
      'else (No)',
      '  :Mostrar mensaje de error;',
      '  |Editor / Administrador|',
      '  stop',
      'endif',
      '',
      '|Auditoría / Logs|',
      ':Registrar evento en\\nLogs de usuarios (Inicio);',
      '',
      '|Editor / Administrador|',
      ':Seleccionar "Registro y\\ncontrol de proyectos";',
      ':Cargar datos, metadatos,\\nPNF y archivo PDF;',
      '',
      '|Sistema (Repositorio UPTMKR)|',
      ':Validar formato y campos\\nobligatorios del proyecto;',
      '',
      'if (¿Datos y PNF válidos?) then (Sí)',
      '  |Base de Datos|',
      '  :Guardar registro del proyecto\\ny ruta del archivo;',
      '  |Auditoría / Logs|',
      '  :Registrar acción en Logs\\n(Creación/Modificación);',
      '  |Sistema (Repositorio UPTMKR)|',
      '  :Notificar éxito y habilitar\\nopción de Reporte;',
      'else (No)',
      '  |Sistema (Repositorio UPTMKR)|',
      '  :Notificar error de validación;',
      '  |Editor / Administrador|',
      '  :Corregir formulario;',
      '  detach',
      'endif',
      '',
      '|Editor / Administrador|',
      'if (¿Solicita reporte?) then (Sí)',
      '  |Sistema (Repositorio UPTMKR)|',
      '  :Compilar datos y generar\\nReporte (PDF/Excel);',
      '  |Editor / Administrador|',
      '  :Descargar Reporte;',
      'endif',
      'stop',
      '@enduml',
    ],
    y
  );

  if (y > PAGE_H - 45) {
    doc.addPage();
    addHeaderFooter(doc);
    y = 24;
  }
  y = drawSubHeading(doc, '7.3. Código PlantUML - Diagrama de Comunicación', y + 2);
  drawCodeBlock(
    doc,
    [
      '@startuml',
      'title Diagrama de Comunicación: Registro y Control de Proyectos (UPTMKR)',
      '',
      'object ":Editor" as E',
      'object ":UI_Repositorio" as UI',
      'object ":AuthController" as AC',
      'object ":ProyectoController" as PC',
      'object ":PNF_Model" as PNF',
      'object ":Proyecto_Model" as PM',
      'object ":LogService" as LS',
      'object ":BaseDatos" as BD',
      '',
      'E -- UI : 1: enviarCredenciales(user, pass)\\n4: enviarDatosProyecto(datos, pdf, idPNF)',
      'UI -- AC : 1.1: autenticar(user, pass)',
      'AC -- BD : 1.2: consultarUsuario(user, pass)\\n1.3: retornarRol()',
      'AC -- UI : 2: sesionValida(token, rol)',
      'UI -- E : 3: mostrarPanelProyectos()',
      '',
      'UI -- PC : 4.1: registrarProyecto(datos, pdf, idPNF)',
      'PC -- PNF : 4.2: validarPNF(idPNF)',
      'PNF -- BD : 4.2.1: existePNF(idPNF)',
      'PC -- PM : 4.3: guardarProyecto(datos, rutaPDF)',
      'PM -- BD : 4.3.1: insertProyecto()',
      'BD -- PM : 4.3.2: confirmacionID',
      '',
      'PC -- LS : 4.4: registrarLog(idUser, "ALTA_PROYECTO", fecha)',
      'LS -- BD : 4.4.1: insertLog()',
      '',
      'PC -- UI : 5: mostrarExito(idProyecto)',
      'UI -- E : 6: notificarRegistroExitoso()',
      '@enduml',
    ],
    y
  );

  return doc;
}

export async function downloadUmlTechnicalReportPdf(): Promise<void> {
  const filename = 'Informe_Tecnico_Analisis_y_Modelado_UML_UPTMKR.pdf';
  try {
    const response = await fetch('/informe_analisis_y_modelado_uml_UPTMKR.pdf');
    if (response.ok) {
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return;
    }
  } catch {
    // Fallback to client-side generation if static file is unavailable
  }

  const doc = buildUmlTechnicalReportPdf();
  doc.save(filename);
}
