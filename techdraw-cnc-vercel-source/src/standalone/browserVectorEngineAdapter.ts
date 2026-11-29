/**
 * ExistingVectorEngineBrowserAdapter — Non-destructive browser wrapper around the
 * untouched TypeScript engine inside `/home/user/rauf-cnc/src/engine/`.
 */

import { exportCncSvgToDxf } from '../../rauf-cnc/src/engine/dxfExporter';
import { EngineMode, RasterBuffer } from '../../rauf-cnc/src/engine/types';
import { vectorizeCncRaster } from '../../rauf-cnc/src/engine/vectorizer';
import { VectorEngineSettings, VectorTelemetry } from '../types';

export interface BrowserVectorizeOutput {
  svg: string;
  dxf: string;
  telemetry: VectorTelemetry;
}

export class ExistingVectorEngineBrowserAdapter {
  public vectorizeRasterBuffer(
    raster: RasterBuffer,
    targetWidthMm: number,
    settings: VectorEngineSettings,
  ): BrowserVectorizeOutput {
    const requestedMode: EngineMode = settings.mode;

    const res = vectorizeCncRaster(raster, targetWidthMm, requestedMode, undefined, {
      angleSnap: settings.angle_snap,
      snapHoleDiameters: settings.snap_hole_diameters,
      kerfMm: settings.kerf_mm,
      minBridgeMm: settings.min_bridge_mm,
      minHoleMm: settings.min_hole_mm,
      hollowStrokeDetection: settings.include_annotations_in_vector,
      _skipDualView: true,
    });

    const dxf = exportCncSvgToDxf(res.svg);
    const dxfBytes = new TextEncoder().encode(dxf).byteLength;

    const telemetry: VectorTelemetry = {
      engine_name: 'raufabdaal/rauf-cnc v4.1.0',
      resolved_mode: res.resolvedMode,
      width_mm: Number(res.widthMm.toFixed(2)),
      height_mm: Number(res.heightMm.toFixed(2)),
      outer_count: res.outerCount,
      hole_count: res.holeCount,
      feature_count: res.featureCount,
      line_count: res.lineCount,
      circle_count: res.circleCount,
      arc_count: res.arcCount,
      bezier_count: res.bezierCount,
      elapsed_ms: Number(res.elapsedMs.toFixed(2)),
      svg_bytes: res.svgBytes,
      dxf_bytes: dxfBytes,
      warnings: res.validation.warnings.map((w) => ({
        id: w.id,
        kind: w.kind,
        severity: w.severity,
        title: w.title,
        detail: w.detail,
      })),
    };

    return { svg: res.svg, dxf, telemetry };
  }
}

export const BROWSER_VECTOR_ENGINE = new ExistingVectorEngineBrowserAdapter();
