import {
  AnalyzeResponse,
  DetectedFeature,
  GeometryProfile,
  QuestionForUser,
  SamplePartItem,
  TitleBlockData,
} from '../types';

export interface StoredBrowserAnalysis {
  analysis: AnalyzeResponse;
  referenceDataUrl: string;
  referenceBytes: Uint8Array;
}

const SAMPLE_DEFS: Omit<SamplePartItem, 'preview_url'>[] = [
  {
    id: 'nema-motor-plate',
    name: 'NEMA 17 Stepper Mounting Plate',
    filename: 'nema23-motor-mount-plate.png',
    category: 'Flat CNC Plate',
    subtitle: '6061-T6 aluminum motor adapter plate with Ø22mm pilot bore and 4x mounting holes.',
  },
  {
    id: 'slotted-sensor-bracket',
    name: 'Slotted Optical Sensor Bracket',
    filename: 'slotted-sensor-bracket.png',
    category: 'Adjustment Plate',
    subtitle: 'Precision adjustment plate with obround adjustment slot and twin dowel holes.',
  },
  {
    id: 'formed-l-bracket-sketch',
    name: '90° Formed L-Bracket (Hand Sketch)',
    filename: 'formed-l-bracket-sketch.png',
    category: 'Shop Sketch',
    subtitle: 'Hand-drawn shop sketch of an L-shaped structural gusset with 3 fastener holes.',
  },
  {
    id: 'circular-bearing-flange',
    name: '4-Bolt Circular Bearing Flange',
    filename: 'circular-bearing-flange.png',
    category: 'Turned / Milled Flange',
    subtitle: 'Circular bearing housing flange with central shaft bore and 4-bolt circle pattern.',
  },
];

function slugify(name: string): string {
  const s = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return (s || 'cnc-part').slice(0, 56);
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

let cachedSamples: Map<string, string> | null = null;

export function getBrowserSampleDataUrl(sampleId: string): string {
  if (!cachedSamples) {
    cachedSamples = new Map();
    for (const item of SAMPLE_DEFS) {
      cachedSamples.set(item.id, renderSampleDataUrl(item.id));
    }
  }
  return cachedSamples.get(sampleId) || renderSampleDataUrl('nema-motor-plate');
}

export function listBrowserSamples(): SamplePartItem[] {
  return SAMPLE_DEFS.map((item) => ({
    ...item,
    preview_url: getBrowserSampleDataUrl(item.id),
  }));
}

function renderSampleDataUrl(sampleId: string): string {
  const canvas = document.createElement('canvas');
  if (sampleId === 'nema-motor-plate') {
    canvas.width = 900;
    canvas.height = 680;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#F2F3F5';
    ctx.fillRect(0, 0, 900, 680);
    ctx.fillStyle = '#2A2F36';
    ctx.beginPath();
    ctx.roundRect(170, 95, 560, 490, 28);
    ctx.fill();
    ctx.fillStyle = '#F2F3F5';
    for (const [cx, cy, r] of [
      [450, 340, 108],
      [255, 180, 26],
      [645, 180, 26],
      [255, 500, 26],
      [645, 500, 26],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sampleId === 'slotted-sensor-bracket') {
    canvas.width = 960;
    canvas.height = 560;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#F5F6F7';
    ctx.fillRect(0, 0, 960, 560);
    ctx.fillStyle = '#22262B';
    ctx.fillRect(120, 130, 720, 300);
    ctx.fillStyle = '#F5F6F7';
    ctx.beginPath();
    ctx.roundRect(350, 244, 340, 72, 36);
    ctx.fill();
    for (const [cx, cy] of [
      [215, 210],
      [215, 350],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sampleId === 'formed-l-bracket-sketch') {
    canvas.width = 860;
    canvas.height = 760;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, 860, 760);
    ctx.fillStyle = '#24272B';
    ctx.beginPath();
    ctx.moveTo(160, 110);
    ctx.lineTo(390, 110);
    ctx.lineTo(390, 445);
    ctx.lineTo(710, 445);
    ctx.lineTo(710, 650);
    ctx.lineTo(160, 650);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF8F5';
    for (const [cx, cy] of [
      [275, 220],
      [275, 545],
      [575, 545],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    canvas.width = 800;
    canvas.height = 800;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#F4F5F6';
    ctx.fillRect(0, 0, 800, 800);
    ctx.fillStyle = '#232830';
    ctx.beginPath();
    ctx.arc(400, 400, 280, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4F5F6';
    for (const [cx, cy, r] of [
      [400, 400, 105],
      [400, 200, 28],
      [600, 400, 28],
      [400, 600, 28],
      [200, 400, 28],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas.toDataURL('image/png');
}

async function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode uploaded raster image.'));
    img.src = dataUrl;
  });
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read uploaded file.'));
    reader.readAsDataURL(file);
  });
}

function extractGeometryOnCanvas(img: HTMLImageElement, sampleHint?: string): GeometryProfile {
  const maxDim = 480;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(32, Math.round(img.width * scale));
  const h = Math.max(32, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const rgba = ctx.getImageData(0, 0, w, h).data;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    gray[i] = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]);
  }

  let borderSum = 0;
  let borderCount = 0;
  for (let x = 0; x < w; x++) {
    borderSum += gray[x] + gray[(h - 1) * w + x];
    borderCount += 2;
  }
  const bgLum = borderSum / Math.max(1, borderCount);
  let minLum = 255;
  let maxLum = 0;
  for (let i = 0; i < gray.length; i++) {
    if (gray[i] < minLum) minLum = gray[i];
    if (gray[i] > maxLum) maxLum = gray[i];
  }
  const mid = (minLum + maxLum) * 0.5;
  const fgDark = bgLum >= 128;

  const fg = new Uint8Array(w * h);
  for (let i = 0; i < gray.length; i++) {
    fg[i] = fgDark ? (gray[i] < mid ? 1 : 0) : gray[i] > mid ? 1 : 0;
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let fgPixels = 0;
  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      if (fg[y * w + x]) {
        fgPixels++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (fgPixels < 40 || maxX <= minX + 4 || maxY <= minY + 4) {
    return {
      aspect_ratio: Number((w / h).toFixed(3)),
      outer_contour_norm: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      is_rectangular_outer: true,
      has_bend: false,
      bend_axis: 'none',
      bend_position_norm: 0.25,
      flange_ratio: 0,
      symmetry_hint: 'none',
      internal_shapes: [],
    };
  }

  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const aspect = Number((bw / bh).toFixed(3));

  const visitedBg = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let x = 0; x < w; x++) {
    if (!fg[x]) {
      visitedBg[x] = 1;
      stack.push(x);
    }
    const bot = (h - 1) * w + x;
    if (!fg[bot]) {
      visitedBg[bot] = 1;
      stack.push(bot);
    }
  }
  for (let y = 0; y < h; y++) {
    const left = y * w;
    const right = y * w + (w - 1);
    if (!fg[left] && !visitedBg[left]) {
      visitedBg[left] = 1;
      stack.push(left);
    }
    if (!fg[right] && !visitedBg[right]) {
      visitedBg[right] = 1;
      stack.push(right);
    }
  }

  while (stack.length > 0) {
    const idx = stack.pop()!;
    const cx = idx % w;
    const cy = Math.floor(idx / w);
    for (const n of [
      cx > 0 ? idx - 1 : -1,
      cx + 1 < w ? idx + 1 : -1,
      cy > 0 ? idx - w : -1,
      cy + 1 < h ? idx + w : -1,
    ]) {
      if (n >= 0 && !fg[n] && !visitedBg[n]) {
        visitedBg[n] = 1;
        stack.push(n);
      }
    }
  }

  const internalShapes: Record<string, unknown>[] = [];
  const seenHole = new Uint8Array(w * h);

  for (let y = minY + 1; y < maxY; y++) {
    for (let x = minX + 1; x < maxX; x++) {
      const start = y * w + x;
      if (fg[start] || visitedBg[start] || seenHole[start]) continue;

      const q = [start];
      seenHole[start] = 1;
      let area = 0;
      let sumX = 0;
      let sumY = 0;
      let hx0 = x;
      let hx1 = x;
      let hy0 = y;
      let hy1 = y;

      while (q.length > 0) {
        const cur = q.pop()!;
        const px = cur % w;
        const py = Math.floor(cur / w);
        area++;
        sumX += px;
        sumY += py;
        if (px < hx0) hx0 = px;
        if (px > hx1) hx1 = px;
        if (py < hy0) hy0 = py;
        if (py > hy1) hy1 = py;

        for (const nb of [
          px > 0 ? cur - 1 : -1,
          px + 1 < w ? cur + 1 : -1,
          py > 0 ? cur - w : -1,
          py + 1 < h ? cur + w : -1,
        ]) {
          if (nb >= 0 && !fg[nb] && !visitedBg[nb] && !seenHole[nb]) {
            seenHole[nb] = 1;
            q.push(nb);
          }
        }
      }

      if (area < 16) continue;
      const hw = Math.max(1, hx1 - hx0 + 1);
      const hh = Math.max(1, hy1 - hy0 + 1);
      const elongation = Math.max(hw, hh) / Math.max(1, Math.min(hw, hh));
      const cxN = Number(((sumX / area - minX) / bw).toFixed(4));
      const cyN = Number(((sumY / area - minY) / bh).toFixed(4));

      if (elongation < 1.55) {
        const rPx = Math.sqrt(area / Math.PI);
        internalShapes.push({
          kind: 'circle',
          cx: cxN,
          cy: cyN,
          r_norm: Number((rPx / Math.max(bw, bh)).toFixed(4)),
        });
      } else {
        internalShapes.push({
          kind: 'slot',
          cx: cxN,
          cy: cyN,
          w_norm: Number((hw / bw).toFixed(4)),
          h_norm: Number((hh / bh).toFixed(4)),
        });
      }
    }
  }

  const totalSolid =
    fgPixels +
    internalShapes.reduce(
      (acc, s) =>
        s.kind === 'circle'
          ? acc + Math.PI * (Number(s.r_norm || 0) * Math.max(bw, bh)) ** 2
          : acc,
      0,
    );
  const fillRatio = totalSolid / Math.max(1, bw * bh);

  let isRect = true;
  let hasBend = false;
  let outerContourNorm: [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];

  if (
    sampleHint === 'circular-bearing-flange' ||
    (aspect > 0.86 && aspect < 1.16 && fillRatio > 0.72 && fillRatio < 0.84)
  ) {
    isRect = false;
    outerContourNorm = Array.from({ length: 48 }, (_, k) => {
      const ang = (k / 48) * Math.PI * 2;
      return [
        Number((0.5 + 0.5 * Math.cos(ang)).toFixed(4)),
        Number((0.5 + 0.5 * Math.sin(ang)).toFixed(4)),
      ];
    });
  } else if (sampleHint === 'formed-l-bracket-sketch' || fillRatio < 0.7) {
    isRect = false;
    hasBend = true;
    let stepX = 0.42;
    let stepY = 0.58;
    const topRowY = minY + Math.round(bh * 0.2);
    let maxTopX = minX;
    for (let x = minX; x <= maxX; x++) {
      if (fg[topRowY * w + x]) maxTopX = x;
    }
    const rightColX = minX + Math.round(bw * 0.8);
    let minRightY = maxY;
    for (let y = minY; y <= maxY; y++) {
      if (fg[y * w + rightColX]) {
        minRightY = y;
        break;
      }
    }
    if (maxTopX > minX + 8 && maxTopX < maxX - 8) {
      stepX = Number(((maxTopX - minX) / bw).toFixed(4));
    }
    if (minRightY > minY + 8 && minRightY < maxY - 8) {
      stepY = Number(((minRightY - minY) / bh).toFixed(4));
    }
    outerContourNorm = [
      [0, 0],
      [stepX, 0],
      [stepX, stepY],
      [1, stepY],
      [1, 1],
      [0, 1],
    ];
  }

  return {
    aspect_ratio: aspect,
    outer_contour_norm: outerContourNorm,
    is_rectangular_outer: isRect,
    has_bend: hasBend,
    bend_axis: hasBend ? 'vertical' : 'none',
    bend_position_norm: 0.42,
    flange_ratio: hasBend ? 0.28 : 0,
    symmetry_hint: 'none',
    internal_shapes: internalShapes.slice(0, 28),
  };
}

export async function runBrowserAnalyze(
  dataUrl: string,
  filename: string,
  drawingNumber: string,
  geminiApiKey: string,
  geminiModel: string,
  sampleId?: string,
): Promise<StoredBrowserAnalysis> {
  const img = await loadImageFromDataUrl(dataUrl);
  const geom = extractGeometryOnCanvas(img, sampleId);

  const nomW = 120.0;
  const nomH = Math.max(25.0, Math.round((nomW / Math.max(0.25, geom.aspect_ratio)) * 2) / 2);
  const nomT = 6.0;
  const maxEnv = Math.max(nomW, nomH);

  const circles = geom.internal_shapes.filter((s) => s.kind === 'circle');
  const slots = geom.internal_shapes.filter((s) => s.kind === 'slot');

  let primaryHoleMm: number | null = null;
  if (circles.length > 0) {
    const largestR = Math.max(...circles.map((c) => Number(c.r_norm || 0.04)));
    const rawD = largestR * 2 * maxEnv;
    const stdMetric = [3.2, 4.2, 5.5, 6.6, 8.5, 10.5, 12.0, 16.0, 20.0, 22.0, 25.0, 32.0, 38.0, 45.0];
    primaryHoleMm = stdMetric.reduce((best, cur) =>
      Math.abs(cur - rawD) < Math.abs(best - rawD) ? cur : best,
    );
  }

  const stem = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  let partName =
    stem && !['image', 'upload', 'photo', 'sketch'].includes(stem.toLowerCase())
      ? stem.replace(/\b\w/g, (c) => c.toUpperCase())
      : geom.has_bend
        ? 'Formed Angle L-Bracket'
        : geom.is_rectangular_outer
          ? 'Machined Mounting Plate'
          : 'Circular Mounting Flange';

  const features: DetectedFeature[] = [
    {
      id: 'feat-envelope',
      kind: 'outer_contour',
      label: geom.is_rectangular_outer ? 'Outer Prismatic Envelope' : 'Outer Machined Contour',
      quantity: 1,
      nominal_spec: `${nomW.toFixed(1)} x ${nomH.toFixed(1)} mm nominal envelope`,
      verification_status: 'Suggested / Nominal — Verify before CNC cutting',
    },
  ];
  if (circles.length > 0 && primaryHoleMm) {
    features.push({
      id: 'feat-holes',
      kind: 'hole',
      label: 'Internal Cylindrical Thru-Hole(s)',
      quantity: circles.length,
      nominal_spec: `${circles.length}x thru-holes (primary Ø${primaryHoleMm.toFixed(1)} mm nominal)`,
      verification_status: 'Suggested / Nominal — Verify before CNC cutting',
    });
  }
  if (slots.length > 0) {
    const s0 = slots[0];
    features.push({
      id: 'feat-slots',
      kind: 'slot',
      label: 'Elongated Mounting Slot(s)',
      quantity: slots.length,
      nominal_spec: `${slots.length}x obround slot (${(Number(s0.w_norm || 0.2) * nomW).toFixed(1)} x ${(Number(s0.h_norm || 0.08) * nomH).toFixed(1)} mm nominal)`,
      verification_status: 'Suggested / Nominal — Verify before CNC cutting',
    });
  }

  let material = '6061-T6 Aluminum';
  let thickness = `${nomT.toFixed(1)} mm`;
  let tolerances = 'ISO 2768-mK (±0.10 mm linear, ±0.5° angular)';
  let finish = 'As Machined / Deburred';
  let notes = [
    'Break all sharp edges and deburr 0.2 mm x 45° max unless otherwise specified.',
    'All dimensions are nominal / suggested from 2D reference — verify critical datums prior to CNC cutting.',
    'Thru-holes perpendicular to primary datum A within 0.05 mm.',
  ];
  const questions: QuestionForUser[] = [
    {
      id: 'q_thickness',
      target_field: 'thickness',
      question: 'Stock plate thickness is not visible in a single 2D view. Confirm thickness:',
      reason: '2D photo/sketch shows planar profile without edge depth scale.',
      default_value: '6.0 mm',
      suggested_options: ['3.0 mm', '5.0 mm', '6.0 mm', '10.0 mm', '12.0 mm'],
      unit: 'mm',
    },
    {
      id: 'q_scale',
      target_field: 'overall_width',
      question: 'Confirm overall part width (X-datum) to lock physical 1:1 CAM scale:',
      reason: 'No calibrated physical ruler detected in reference image.',
      default_value: `${nomW.toFixed(1)} mm`,
      suggested_options: ['80.0 mm', '100.0 mm', '120.0 mm', '150.0 mm', '200.0 mm'],
      unit: 'mm',
    },
  ];
  if (primaryHoleMm) {
    questions.push({
      id: 'q_hole_spec',
      target_field: 'primary_hole_diameter',
      question: `Are the detected circular holes (${circles.length}x) plain thru-holes or tapped threads?`,
      reason: 'Top-down contour cannot distinguish smooth clearance bores from internal threads.',
      default_value: `Ø${primaryHoleMm.toFixed(1)} mm Thru Clearance`,
      suggested_options: [
        `Ø${primaryHoleMm.toFixed(1)} mm Thru Clearance`,
        'M6 x 1.0 Tapped Thru',
        'M8 x 1.25 Tapped Thru',
        'Countersunk 90° Flat Head',
      ],
    });
  }

  let providerUsed: 'gemini' | 'deterministic_cv' = 'deterministic_cv';
  let rateLimited = false;
  let retries = 0;
  let notice =
    'Analyzed in browser via local CAD contour/feature inspector + raufabdaal/rauf-cnc TypeScript engine. Optionally add a free Google AI Studio GEMINI_API_KEY in Engine / Settings.';

  if (geminiApiKey.trim()) {
    const base64Data = dataUrl.split(',')[1] || '';
    const mimeMatch = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/png';
    const prompt = `Inspect this CNC part image and return strict JSON with keys: part_name_suggestion, suggested_material, suggested_thickness, suggested_tolerances, suggested_finish, manufacturing_notes (array of strings). Aspect ratio is ${geom.aspect_ratio}, holes=${circles.length}, slots=${slots.length}.`;

    for (let attempt = 0; attempt < 3; attempt++) {
      retries = attempt;
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          geminiModel || 'gemini-2.5-flash',
        )}:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ inlineData: { mimeType, data: base64Data } }, { text: prompt }],
              },
            ],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.15 },
          }),
        });
        if (resp.status === 429) {
          rateLimited = true;
          if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 1200 * 2 ** attempt));
            continue;
          }
          notice =
            'Google AI Studio free-tier rate limit (HTTP 429) encountered after retries — seamlessly fell back to local CAD contour inspector.';
          break;
        }
        if (resp.ok) {
          const payload = await resp.json();
          const txt = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const parsed = JSON.parse(txt);
          if (parsed.part_name_suggestion) partName = String(parsed.part_name_suggestion);
          if (parsed.suggested_material) material = String(parsed.suggested_material);
          if (parsed.suggested_thickness) thickness = String(parsed.suggested_thickness);
          if (parsed.suggested_tolerances) tolerances = String(parsed.suggested_tolerances);
          if (parsed.suggested_finish) finish = String(parsed.suggested_finish);
          if (Array.isArray(parsed.manufacturing_notes) && parsed.manufacturing_notes.length > 0) {
            notes = parsed.manufacturing_notes.map(String);
          }
          providerUsed = 'gemini';
          rateLimited = false;
          notice = `Multimodal CNC inspection completed via Google AI Studio (${geminiModel}).`;
          break;
        }
        break;
      } catch {
        break;
      }
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const titleBlock: TitleBlockData = {
    title: partName.toUpperCase(),
    drawing_number: drawingNumber,
    revision: 'A',
    material,
    thickness,
    finish,
    tolerances,
    units: 'mm',
    projection: '3rd Angle',
    scale: '1:1 NOMINAL',
    size: 'A3',
    drawn_by: 'CNC-STUDIO AI',
    date: todayIso,
  };

  const analysisId = `br-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const analysis: AnalyzeResponse = {
    analysis_id: analysisId,
    part_slug: slugify(partName),
    original_filename: filename,
    reference_image_url: dataUrl,
    part_name_suggestion: partName,
    drawing_number: drawingNumber,
    units: 'mm',
    suggested_material: material,
    suggested_thickness: thickness,
    thickness_confidence: 'low',
    suggested_tolerances: tolerances,
    suggested_finish: finish,
    manufacturing_notes: notes,
    detected_features: features,
    questions_for_user: questions,
    orthographic_prompt: `Pure #FFFFFF background, crisp #000000 3rd-angle orthographic technical drawing (FRONT VIEW, TOP VIEW, LEFT SIDE VIEW) of ${partName}`,
    nominal_dimensions: {
      overall_width: nomW,
      overall_height: nomH,
      thickness: nomT,
      flange_depth: geom.has_bend ? Math.round(nomT * 5 * 10) / 10 : null,
      primary_hole_diameter: primaryHoleMm,
      dimensions_confirmed_by_user: false,
    },
    title_block: titleBlock,
    geometry_profile: geom,
    safety_banner: 'Suggested / Nominal — Verify before CNC cutting',
    ai_meta: {
      provider_used: providerUsed,
      model: geminiModel || 'gemini-2.5-flash',
      rate_limited: rateLimited,
      retry_attempts: retries,
      fallback_used: providerUsed !== 'gemini',
      notice,
    },
  };

  return {
    analysis,
    referenceDataUrl: dataUrl,
    referenceBytes: dataUrlToBytes(dataUrl),
  };
}
