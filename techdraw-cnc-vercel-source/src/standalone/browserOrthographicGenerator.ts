import { RasterBuffer } from '../../rauf-cnc/src/engine/types';
import { GeometryProfile, NominalDimensions, UnitsType } from '../types';

export interface BrowserOrthographicOutput {
  annotatedDataUrl: string;
  lineworkDataUrl: string;
  annotatedPngBytes: Uint8Array;
  vectorizableRaster: RasterBuffer;
  layoutMeta: Record<string, number[]>;
}

function dataUrlToUint8(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
) {
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = width;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

function drawArrowDim(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  label: string,
  vertical: boolean,
) {
  ctx.save();
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  const drawHead = (tipX: number, tipY: number, fromX: number, fromY: number) => {
    const ang = Math.atan2(tipY - fromY, tipX - fromX);
    const len = 12;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - len * Math.cos(ang - 0.35), tipY - len * Math.sin(ang - 0.35));
    ctx.lineTo(tipX - len * Math.cos(ang + 0.35), tipY - len * Math.sin(ang + 0.35));
    ctx.closePath();
    ctx.fill();
  };
  drawHead(x0, y0, x1, y1);
  drawHead(x1, y1, x0, y0);

  ctx.font = '600 20px "JetBrains Mono", monospace';
  const tw = ctx.measureText(label).width;
  const th = 22;
  const mx = (x0 + x1) * 0.5;
  const my = (y0 + y1) * 0.5;

  if (!vertical) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(mx - tw / 2 - 8, my - th - 6, tw + 16, th + 6);
    ctx.fillStyle = '#000000';
    ctx.fillText(label, mx - tw / 2, my - 9);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(mx + 10, my - th / 2 - 4, tw + 14, th + 8);
    ctx.fillStyle = '#000000';
    ctx.fillText(label, mx + 16, my + 6);
  }
  ctx.restore();
}

export function generateBrowserOrthographic(
  units: UnitsType,
  dimensions: NominalDimensions,
  geometry: GeometryProfile,
  includeAnnotationsInVector: boolean,
): BrowserOrthographicOutput {
  const W = 2200;
  const H = 1540;

  const geomCanvas = document.createElement('canvas');
  geomCanvas.width = W;
  geomCanvas.height = H;
  const g = geomCanvas.getContext('2d')!;
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#000000';
  g.lineJoin = 'miter';
  g.lineCap = 'square';

  const nomW = Math.max(1, dimensions.overall_width);
  const nomH = Math.max(1, dimensions.overall_height);
  const nomT = Math.max(0.5, dimensions.thickness);
  const nomDepth =
    dimensions.flange_depth && dimensions.flange_depth > nomT ? dimensions.flange_depth : nomT;

  const pxPerUnit = Math.min(920 / nomW, 640 / nomH);
  const frontW = Math.max(220, Math.round(nomW * pxPerUnit));
  const frontH = Math.max(160, Math.round(nomH * pxPerUnit));
  const depthPx = Math.max(46, Math.min(240, Math.round(nomDepth * pxPerUnit)));

  const gapLeft = 175;
  const gapTop = 165;
  const totalW = depthPx + gapLeft + frontW;
  const totalH = depthPx + gapTop + frontH;

  const originX = Math.max(150, Math.round((W - totalW) / 2) + 20);
  const originY = Math.max(120, Math.round((H - totalH) / 2) - 20);

  const leftX0 = originX;
  const leftX1 = leftX0 + depthPx;
  const frontX0 = leftX1 + gapLeft;
  const frontX1 = frontX0 + frontW;

  const topY0 = originY;
  const topY1 = topY0 + depthPx;
  const frontY0 = topY1 + gapTop;
  const frontY1 = frontY0 + frontH;

  // 1. FRONT VIEW outer contour
  g.lineWidth = 4;
  if (!geometry.is_rectangular_outer && !geometry.has_bend && geometry.outer_contour_norm.length >= 24) {
    const cx = (frontX0 + frontX1) * 0.5;
    const cy = (frontY0 + frontY1) * 0.5;
    const rad = Math.min(frontW, frontH) * 0.5;
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.stroke();
  } else if (geometry.outer_contour_norm.length >= 3 && !geometry.is_rectangular_outer) {
    g.beginPath();
    geometry.outer_contour_norm.forEach(([nx, ny], idx) => {
      const px = frontX0 + nx * frontW;
      const py = frontY0 + ny * frontH;
      if (idx === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.closePath();
    g.stroke();
  } else {
    g.strokeRect(frontX0, frontY0, frontW, frontH);
  }

  // Holes & Slots in FRONT VIEW
  const holeCentersPx: Array<[number, number, number]> = [];
  for (const shape of geometry.internal_shapes) {
    if (shape.kind === 'circle') {
      const hcx = Math.round(frontX0 + Number(shape.cx || 0.5) * frontW);
      const hcy = Math.round(frontY0 + Number(shape.cy || 0.5) * frontH);
      const hr = Math.max(7, Math.round(Number(shape.r_norm || 0.04) * Math.max(frontW, frontH)));
      g.beginPath();
      g.arc(hcx, hcy, hr, 0, Math.PI * 2);
      g.stroke();
      holeCentersPx.push([hcx, hcy, hr]);
    } else if (shape.kind === 'slot') {
      const scx = frontX0 + Number(shape.cx || 0.5) * frontW;
      const scy = frontY0 + Number(shape.cy || 0.5) * frontH;
      const sw = Math.max(18, Number(shape.w_norm || 0.2) * frontW);
      const sh = Math.max(10, Number(shape.h_norm || 0.08) * frontH);
      const rad = Math.min(sw, sh) * 0.5;
      g.beginPath();
      g.roundRect(scx - sw / 2, scy - sh / 2, sw, sh, rad);
      g.stroke();
    }
  }

  // 2. TOP VIEW + hidden hole projections
  g.strokeRect(frontX0, topY0, frontW, depthPx);
  const seenTopX: number[] = [];
  for (const [hcx, , hr] of holeCentersPx) {
    if (seenTopX.some((sx) => Math.abs(sx - hcx) < 6)) continue;
    seenTopX.push(hcx);
    for (const xEdge of [hcx - hr, hcx + hr]) {
      if (xEdge > frontX0 + 4 && xEdge < frontX1 - 4) {
        drawDashedLine(g, xEdge, topY0 + 6, xEdge, topY1 - 6, 2);
      }
    }
  }

  // 3. LEFT SIDE VIEW + hidden hole projections
  g.strokeRect(leftX0, frontY0, depthPx, frontH);
  const seenLeftY: number[] = [];
  for (const [, hcy, hr] of holeCentersPx) {
    if (seenLeftY.some((sy) => Math.abs(sy - hcy) < 6)) continue;
    seenLeftY.push(hcy);
    for (const yEdge of [hcy - hr, hcy + hr]) {
      if (yEdge > frontY0 + 4 && yEdge < frontY1 - 4) {
        drawDashedLine(g, leftX0 + 6, yEdge, leftX1 - 6, yEdge, 2);
      }
    }
  }

  const extractBinaryRaster = (canvas: HTMLCanvasElement): RasterBuffer => {
    const raw = canvas.getContext('2d')!.getImageData(0, 0, W, H);
    const bin = new Uint8ClampedArray(raw.data.length);
    for (let i = 0; i < raw.data.length; i += 4) {
      const lum = 0.299 * raw.data[i] + 0.587 * raw.data[i + 1] + 0.114 * raw.data[i + 2];
      const v = lum < 180 ? 0 : 255;
      bin[i] = v;
      bin[i + 1] = v;
      bin[i + 2] = v;
      bin[i + 3] = 255;
    }
    return { width: W, height: H, data: bin };
  };

  const lineworkDataUrl = geomCanvas.toDataURL('image/png');
  let vectorizableRaster = extractBinaryRaster(geomCanvas);

  // 4. Annotated sheet (`orthographic.png`)
  const annCanvas = document.createElement('canvas');
  annCanvas.width = W;
  annCanvas.height = H;
  const a = annCanvas.getContext('2d')!;
  a.drawImage(geomCanvas, 0, 0);

  a.strokeStyle = '#000000';
  a.lineWidth = 1.4;
  for (const [hcx, hcy, hr] of holeCentersPx.slice(0, 16)) {
    const ext = Math.min(hr + 8, 18);
    a.beginPath();
    a.moveTo(hcx - ext, hcy);
    a.lineTo(hcx + ext, hcy);
    a.moveTo(hcx, hcy - ext);
    a.lineTo(hcx, hcy + ext);
    a.stroke();
  }

  const nomTag = dimensions.dimensions_confirmed_by_user ? '' : ' NOM';
  const dimY = frontY1 + 68;
  a.lineWidth = 2;
  a.beginPath();
  a.moveTo(frontX0, frontY1 + 12);
  a.lineTo(frontX0, dimY + 14);
  a.moveTo(frontX1, frontY1 + 12);
  a.lineTo(frontX1, dimY + 14);
  a.stroke();
  drawArrowDim(a, frontX0, dimY, frontX1, dimY, `${nomW.toFixed(1)} ${units}${nomTag}`, false);

  const dimX = frontX1 + 118;
  a.beginPath();
  a.moveTo(frontX1 + 12, frontY0);
  a.lineTo(dimX + 14, frontY0);
  a.moveTo(frontX1 + 12, frontY1);
  a.lineTo(dimX + 14, frontY1);
  a.stroke();
  drawArrowDim(a, dimX, frontY0, dimX, frontY1, `${nomH.toFixed(1)} ${units}${nomTag}`, true);

  const thkY = frontY0 - 46;
  a.beginPath();
  a.moveTo(leftX0, frontY0 - 10);
  a.lineTo(leftX0, thkY - 12);
  a.moveTo(leftX1, frontY0 - 10);
  a.lineTo(leftX1, thkY - 12);
  a.moveTo(leftX0 - 24, thkY);
  a.lineTo(leftX1 + 24, thkY);
  a.stroke();
  a.font = '600 18px "JetBrains Mono", monospace';
  a.fillStyle = '#000000';
  a.fillText(`THK ${nomDepth.toFixed(1)} ${units}${nomTag}`, leftX0 - 10, thkY - 14);

  if (holeCentersPx.length > 0) {
    const groups: Array<Array<[number, number, number]>> = [];
    for (const h of holeCentersPx) {
      const match = groups.find((grp) => Math.abs(grp[0][2] - h[2]) <= 4);
      if (match) match.push(h);
      else groups.push([h]);
    }
    groups.sort((x, y) => y.length - x.length || y[0][2] - x[0][2]);
    groups.slice(0, 2).forEach((grp, idx) => {
      const [hx, hy, hr] = grp[0];
      let dVal = (hr * 2) / pxPerUnit;
      if (idx === 0 && dimensions.primary_hole_diameter && groups.length === 1) {
        dVal = dimensions.primary_hole_diameter;
      }
      const qtyPrefix = grp.length > 1 ? `${grp.length}X ` : '';
      const angRad = idx === 0 ? (-38 * Math.PI) / 180 : (-142 * Math.PI) / 180;
      const edgeX = hx + hr * Math.cos(angRad);
      const edgeY = hy + hr * Math.sin(angRad);
      const dirSign = Math.cos(angRad) >= 0 ? 1 : -1;
      const kneeX = Math.max(frontX0 + 24, Math.min(frontX1 - 175, edgeX + dirSign * 34));
      const kneeY = Math.max(frontY0 + 30, edgeY - 36);
      a.lineWidth = 2;
      a.beginPath();
      a.moveTo(edgeX, edgeY);
      a.lineTo(kneeX, kneeY);
      a.lineTo(kneeX + 142, kneeY);
      a.stroke();
      a.font = '600 17px "JetBrains Mono", monospace';
      a.fillText(`${qtyPrefix}Ø${dVal.toFixed(1)} THRU`, kneeX + 4, kneeY - 8);
    });
  }

  a.font = '700 22px "JetBrains Mono", monospace';
  a.fillStyle = '#000000';
  a.fillText('TOP VIEW', (frontX0 + frontX1) / 2 - 58, topY1 + 38);
  a.fillText('LEFT SIDE VIEW', (leftX0 + leftX1) / 2 - 88, frontY1 + 44);
  a.fillText('FRONT VIEW', (frontX0 + frontX1) / 2 - 72, dimY + 52);

  if (includeAnnotationsInVector) {
    vectorizableRaster = extractBinaryRaster(annCanvas);
  }

  const annotatedDataUrl = annCanvas.toDataURL('image/png');
  return {
    annotatedDataUrl,
    lineworkDataUrl,
    annotatedPngBytes: dataUrlToUint8(annotatedDataUrl),
    vectorizableRaster,
    layoutMeta: {
      front_view_norm: [frontX0 / W, frontY0 / H, frontW / W, frontH / H],
      top_view_norm: [frontX0 / W, topY0 / H, frontW / W, depthPx / H],
      left_side_view_norm: [leftX0 / W, frontY0 / H, depthPx / W, frontH / H],
    },
  };
}
