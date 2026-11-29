import JSZip from 'jszip';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import {
  DetectedFeature,
  NominalDimensions,
  TitleBlockData,
  VectorTelemetry,
} from '../types';

function asciiSafe(text: string): string {
  return text
    .replace(/Ø/g, 'DIA ')
    .replace(/±/g, '+/-')
    .replace(/°/g, ' deg')
    .replace(/µ/g, 'u')
    .replace(/—/g, '-')
    .replace(/×/g, 'x')
    .replace(/[^\x20-\x7E]/g, '');
}

export async function generateBrowserMachinistPdf(params: {
  orthographicPngBytes: Uint8Array;
  referencePngBytes: Uint8Array;
  titleBlock: TitleBlockData;
  dimensions: NominalDimensions;
  manufacturingNotes: string[];
  detectedFeatures: DetectedFeature[];
  telemetry: VectorTelemetry;
  safetyStatus: string;
}): Promise<Uint8Array> {
  const {
    orthographicPngBytes,
    referencePngBytes,
    titleBlock,
    dimensions,
    manufacturingNotes,
    detectedFeatures,
    telemetry,
    safetyStatus,
  } = params;

  const pdfDoc = await PDFDocument.create();
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);
  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageW = 1190.55; // A3 Landscape width (pt)
  const pageH = 841.89; // A3 Landscape height (pt)
  const margin = 28;
  const innerPad = 14;
  const frameX = margin + innerPad;
  const frameY = margin + innerPad;
  const frameW = pageW - 2 * (margin + innerPad);
  const frameH = pageH - 2 * (margin + innerPad);

  const black = rgb(0.067, 0.094, 0.153);
  const gray = rgb(0.42, 0.45, 0.5);
  const lightBg = rgb(0.968, 0.968, 0.973);

  const drawEngineeringFrame = (page: ReturnType<typeof pdfDoc.addPage>, sheetLabel: string) => {
    page.drawRectangle({
      x: margin,
      y: margin,
      width: pageW - 2 * margin,
      height: pageH - 2 * margin,
      borderColor: black,
      borderWidth: 0.8,
    });
    page.drawRectangle({
      x: frameX,
      y: frameY,
      width: frameW,
      height: frameH,
      borderColor: black,
      borderWidth: 1.5,
    });
    const cols = ['1', '2', '3', '4', '5', '6'];
    cols.forEach((lbl, i) => {
      const zx = frameX + ((i + 0.5) * frameW) / cols.length - 3;
      page.drawText(lbl, { x: zx, y: pageH - margin - 10, size: 7, font: fontMono, color: gray });
      page.drawText(lbl, { x: zx, y: margin + 4, size: 7, font: fontMono, color: gray });
    });
    page.drawText(asciiSafe(sheetLabel), {
      x: frameX + 8,
      y: pageH - margin - 10,
      size: 7.5,
      font: fontMonoBold,
      color: black,
    });
  };

  // ---------------- SHEET 1: ORTHOGRAPHIC DRAWING + ISO/ANSI TITLE BLOCK ----------------
  const p1 = pdfDoc.addPage([pageW, pageH]);
  drawEngineeringFrame(p1, 'SHEET 1 OF 2  |  3RD-ANGLE ORTHOGRAPHIC CNC DRAWING');

  // Safety Banner
  p1.drawRectangle({
    x: frameX + 12,
    y: frameY + frameH - 32,
    width: 470,
    height: 20,
    color: lightBg,
    borderColor: black,
    borderWidth: 0.7,
  });
  p1.drawText(asciiSafe(`SAFETY STATUS: ${safetyStatus}`), {
    x: frameX + 20,
    y: frameY + frameH - 25,
    size: 7.5,
    font: fontMonoBold,
    color: black,
  });

  const orthoImg = await pdfDoc.embedPng(orthographicPngBytes);
  const drawAreaW = frameW - 360;
  const drawAreaH = frameH - 64;
  const scale = Math.min(drawAreaW / orthoImg.width, drawAreaH / orthoImg.height);
  const iw = orthoImg.width * scale;
  const ih = orthoImg.height * scale;
  p1.drawImage(orthoImg, {
    x: frameX + 14 + (drawAreaW - iw) / 2,
    y: frameY + 18 + (drawAreaH - ih) / 2,
    width: iw,
    height: ih,
  });

  // Right-side Notes Block
  const tbW = 330;
  const tbH = 176;
  const tbX = frameX + frameW - tbW;
  const tbY = frameY;

  let noteY = frameY + frameH - 30;
  p1.drawText('GENERAL MANUFACTURING NOTES:', {
    x: tbX + 6,
    y: noteY,
    size: 8.5,
    font: fontSansBold,
    color: black,
  });
  noteY -= 14;
  const noteItems = [
    `1. INTERPRET DRAWING PER ASME Y14.5 / ISO 128 (${titleBlock.projection.toUpperCase()}).`,
    `2. MATERIAL: ${titleBlock.material}`,
    `3. STOCK THICKNESS: ${titleBlock.thickness}`,
    `4. TOLERANCES: ${titleBlock.tolerances}`,
    `5. FINISH: ${titleBlock.finish}`,
    ...manufacturingNotes.slice(0, 5).map((n, idx) => `${idx + 6}. ${n}`),
  ];
  for (const rawLine of noteItems) {
    const clean = asciiSafe(rawLine).slice(0, 58);
    p1.drawText(clean, { x: tbX + 6, y: noteY, size: 7.2, font: fontMono, color: black });
    noteY -= 12;
  }

  // Bottom-Right ISO/ANSI Title Block
  p1.drawRectangle({
    x: tbX,
    y: tbY,
    width: tbW,
    height: tbH,
    color: rgb(1, 1, 1),
    borderColor: black,
    borderWidth: 1.4,
  });
  const rows = [34, 34, 34, 36, 38];
  const rY = [tbY];
  for (const h of rows) rY.push(rY[rY.length - 1] + h);
  for (let i = 1; i < rY.length - 1; i++) {
    p1.drawLine({
      start: { x: tbX, y: rY[i] },
      end: { x: tbX + tbW, y: rY[i] },
      thickness: 0.8,
      color: black,
    });
  }

  const drawCell = (
    x0: number,
    y0: number,
    w: number,
    h: number,
    label: string,
    val: string,
    bold = false,
  ) => {
    p1.drawText(asciiSafe(label), {
      x: x0 + 5,
      y: y0 + h - 10,
      size: 6.2,
      font: fontSans,
      color: gray,
    });
    p1.drawText(asciiSafe(val).slice(0, Math.max(8, Math.floor(w / 5.4))), {
      x: x0 + 5,
      y: y0 + 8,
      size: bold ? 9.5 : 8,
      font: bold ? fontMonoBold : fontMono,
      color: black,
    });
  };

  drawCell(tbX, rY[4], tbW * 0.68, rows[4], 'TITLE / PART DESCRIPTION', titleBlock.title, true);
  p1.drawLine({
    start: { x: tbX + tbW * 0.68, y: rY[4] },
    end: { x: tbX + tbW * 0.68, y: rY[5] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.68, rY[4], tbW * 0.32, rows[4], 'DWG NO', titleBlock.drawing_number, true);

  drawCell(tbX, rY[3], tbW * 0.56, rows[3], 'MATERIAL', titleBlock.material);
  p1.drawLine({
    start: { x: tbX + tbW * 0.56, y: rY[3] },
    end: { x: tbX + tbW * 0.56, y: rY[4] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.56, rY[3], tbW * 0.26, rows[3], 'THICKNESS', titleBlock.thickness);
  p1.drawLine({
    start: { x: tbX + tbW * 0.82, y: rY[3] },
    end: { x: tbX + tbW * 0.82, y: rY[4] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.82, rY[3], tbW * 0.18, rows[3], 'REV', titleBlock.revision, true);

  drawCell(tbX, rY[2], tbW * 0.62, rows[2], 'FINISH', titleBlock.finish);
  p1.drawLine({
    start: { x: tbX + tbW * 0.62, y: rY[2] },
    end: { x: tbX + tbW * 0.62, y: rY[3] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.62, rY[2], tbW * 0.18, rows[2], 'UNITS', titleBlock.units.toUpperCase());
  p1.drawLine({
    start: { x: tbX + tbW * 0.8, y: rY[2] },
    end: { x: tbX + tbW * 0.8, y: rY[3] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.8, rY[2], tbW * 0.2, rows[2], 'SIZE', titleBlock.size);

  drawCell(tbX, rY[1], tbW * 0.62, rows[1], 'TOLERANCES', titleBlock.tolerances);
  p1.drawLine({
    start: { x: tbX + tbW * 0.62, y: rY[1] },
    end: { x: tbX + tbW * 0.62, y: rY[2] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.62, rY[1], tbW * 0.38, rows[1], 'PROJ', '3RD ANGLE');

  drawCell(tbX, rY[0], tbW * 0.36, rows[0], 'SCALE', titleBlock.scale);
  p1.drawLine({
    start: { x: tbX + tbW * 0.36, y: rY[0] },
    end: { x: tbX + tbW * 0.36, y: rY[1] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.36, rY[0], tbW * 0.34, rows[0], 'DRAWN BY', titleBlock.drawn_by);
  p1.drawLine({
    start: { x: tbX + tbW * 0.7, y: rY[0] },
    end: { x: tbX + tbW * 0.7, y: rY[1] },
    thickness: 0.8,
    color: black,
  });
  drawCell(tbX + tbW * 0.7, rY[0], tbW * 0.3, rows[0], 'DATE', titleBlock.date);

  // ---------------- SHEET 2: CNC MACHINIST HANDOFF SPECIFICATION SCHEDULE ----------------
  const p2 = pdfDoc.addPage([pageW, pageH]);
  drawEngineeringFrame(p2, 'SHEET 2 OF 2  |  CNC MACHINIST HANDOFF SPECIFICATION SCHEDULE');

  let y = frameY + frameH - 36;
  p2.drawText(asciiSafe(`${titleBlock.drawing_number} - ${titleBlock.title} (REV ${titleBlock.revision})`), {
    x: frameX + 20,
    y,
    size: 14,
    font: fontSansBold,
    color: black,
  });
  y -= 18;
  p2.drawText(asciiSafe(`Dimension Verification Status: ${safetyStatus}`), {
    x: frameX + 20,
    y,
    size: 9,
    font: fontMono,
    color: gray,
  });

  y -= 30;
  const specLines = [
    `OVERALL ENVELOPE : ${dimensions.overall_width.toFixed(2)} x ${dimensions.overall_height.toFixed(2)} ${titleBlock.units}`,
    `STOCK THICKNESS  : ${dimensions.thickness.toFixed(2)} ${titleBlock.units} (${titleBlock.thickness})`,
    `MATERIAL         : ${titleBlock.material}`,
    `SURFACE FINISH   : ${titleBlock.finish}`,
    `TOLERANCES       : ${titleBlock.tolerances}`,
    `VECTOR ENGINE    : ${telemetry.engine_name} (${telemetry.resolved_mode})`,
    `VECTOR TELEMETRY : ${telemetry.outer_count} Outer | ${telemetry.hole_count} Holes | ${telemetry.line_count} Lines | ${telemetry.arc_count} Arcs`,
  ];
  for (const line of specLines) {
    p2.drawText(asciiSafe(line), { x: frameX + 20, y, size: 9.5, font: fontMono, color: black });
    y -= 16;
  }

  y -= 16;
  p2.drawText('DETECTED GEOMETRIC FEATURES:', {
    x: frameX + 20,
    y,
    size: 10.5,
    font: fontSansBold,
    color: black,
  });
  y -= 16;
  for (const feat of detectedFeatures.slice(0, 10)) {
    p2.drawText(
      asciiSafe(`- [${feat.kind.toUpperCase()}] ${feat.label} (QTY ${feat.quantity}): ${feat.nominal_spec}`),
      { x: frameX + 24, y, size: 8.8, font: fontMono, color: black },
    );
    y -= 14;
  }

  try {
    const refImg = await pdfDoc.embedPng(referencePngBytes);
    const maxRefW = 280;
    const maxRefH = 220;
    const rs = Math.min(maxRefW / refImg.width, maxRefH / refImg.height);
    p2.drawImage(refImg, {
      x: frameX + frameW - 310,
      y: frameY + frameH - 280,
      width: refImg.width * rs,
      height: refImg.height * rs,
    });
  } catch {
    // JPEG uploads fallback if not PNG
    try {
      const refJpg = await pdfDoc.embedJpg(referencePngBytes);
      const rs = Math.min(280 / refJpg.width, 220 / refJpg.height);
      p2.drawImage(refJpg, {
        x: frameX + frameW - 310,
        y: frameY + frameH - 280,
        width: refJpg.width * rs,
        height: refJpg.height * rs,
      });
    } catch {
      // ignore thumbnail embed error
    }
  }

  return pdfDoc.save();
}

export function buildBrowserMachinistReadme(params: {
  partSlug: string;
  titleBlock: TitleBlockData;
  dimensions: NominalDimensions;
  manufacturingNotes: string[];
  detectedFeatures: DetectedFeature[];
  telemetry: VectorTelemetry;
  safetyStatus: string;
}): string {
  const {
    partSlug,
    titleBlock,
    dimensions,
    manufacturingNotes,
    detectedFeatures,
    telemetry,
    safetyStatus,
  } = params;

  return [
    '========================================================================',
    'CNC TECHNICAL DRAWING & MACHINIST HANDOFF PACKAGE',
    '========================================================================',
    `Part Title      : ${titleBlock.title}`,
    `Drawing Number  : ${titleBlock.drawing_number} (Rev ${titleBlock.revision})`,
    `Date            : ${titleBlock.date}`,
    `Projection      : ${titleBlock.projection} (ISO 128 / ASME Y14.3)`,
    `Units           : ${titleBlock.units}`,
    '',
    '------------------------------------------------------------------------',
    'IMPORTANT ENGINEERING SAFETY NOTICE',
    '------------------------------------------------------------------------',
    `Status: ${safetyStatus}`,
    'Unconfirmed AI/raster-derived dimensions are nominal estimates ONLY.',
    'Always verify critical mating datums, hole/thread specs, stock thickness,',
    'and 1:1 physical DXF/SVG bounding scale prior to releasing G-code.',
    '',
    '------------------------------------------------------------------------',
    '1. CONFIRMED / NOMINAL CNC PARAMETERS',
    '------------------------------------------------------------------------',
    `- Material          : ${titleBlock.material}`,
    `- Stock Thickness   : ${titleBlock.thickness}`,
    `- Overall Envelope  : ${dimensions.overall_width.toFixed(2)} x ${dimensions.overall_height.toFixed(2)} ${titleBlock.units}`,
    `- Surface Finish    : ${titleBlock.finish}`,
    `- General Tolerance : ${titleBlock.tolerances}`,
    '',
    '------------------------------------------------------------------------',
    '2. DETECTED GEOMETRIC FEATURES',
    '------------------------------------------------------------------------',
    ...detectedFeatures.map(
      (f, i) => `  ${i + 1}. [${f.kind.toUpperCase()}] ${f.label} (Qty: ${f.quantity}) - ${f.nominal_spec}`,
    ),
    '',
    '------------------------------------------------------------------------',
    '3. SHOP-FLOOR MANUFACTURING NOTES',
    '------------------------------------------------------------------------',
    ...manufacturingNotes.map((n, i) => `  ${i + 1}. ${n}`),
    '',
    '------------------------------------------------------------------------',
    '4. VECTORIZATION TELEMETRY (ExistingVectorEngineAdapter -> rauf-cnc)',
    '------------------------------------------------------------------------',
    `- Engine            : ${telemetry.engine_name} (${telemetry.resolved_mode})`,
    `- Resolved Mode     : ${telemetry.resolved_mode}`,
    `- Outer Contours    : ${telemetry.outer_count}`,
    `- Circular Holes    : ${telemetry.hole_count}`,
    `- Line / Arc Count  : ${telemetry.line_count} lines / ${telemetry.arc_count} arcs`,
    '',
    '------------------------------------------------------------------------',
    '5. INCLUDED BUNDLE ARTIFACTS',
    '------------------------------------------------------------------------',
    `- ${partSlug}-drawing.svg        : Clean CAM-ready vector geometry from rauf-cnc`,
    `- ${partSlug}-documentation.pdf  : 2-Sheet A3 engineering drawing & title block`,
    `- ${partSlug}-specs.json         : Structured machine-readable CNC parameters`,
    '- README-MACHINIST.txt           : This shop-floor summary',
    '',
  ].join('\n');
}

export async function buildBrowserMachinistZip(params: {
  partSlug: string;
  svgContent: string;
  pdfBytes: Uint8Array;
  specsPayload: Record<string, unknown>;
  readmeTxt: string;
}): Promise<{ zipBlob: Blob; bundleFiles: string[] }> {
  const { partSlug, svgContent, pdfBytes, specsPayload, readmeTxt } = params;
  const zip = new JSZip();

  const svgName = `${partSlug}-drawing.svg`;
  const pdfName = `${partSlug}-documentation.pdf`;
  const specsName = `${partSlug}-specs.json`;
  const readmeName = 'README-MACHINIST.txt';

  zip.file(svgName, svgContent);
  zip.file(pdfName, pdfBytes);
  zip.file(specsName, JSON.stringify(specsPayload, null, 2));
  zip.file(readmeName, readmeTxt);

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  return {
    zipBlob,
    bundleFiles: [svgName, pdfName, specsName, readmeName],
  };
}
