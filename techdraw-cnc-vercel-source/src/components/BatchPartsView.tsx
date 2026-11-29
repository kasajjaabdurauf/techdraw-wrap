import { CheckCircle2, Download, Eye, Loader2, Play, Plus, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  analyzeSamplePart,
  analyzeUploadedFile,
  generateCncPackage,
  toDownloadHref,
} from '../api';
import { PackageResponse, SamplePartItem, VectorEngineSettings } from '../types';

interface BatchQueueItem {
  id: string;
  label: string;
  file?: File;
  sampleId?: string;
  status: 'queued' | 'analyzing' | 'vectorizing' | 'done' | 'error';
  error?: string;
  pkg?: PackageResponse;
}

interface BatchPartsViewProps {
  samples: SamplePartItem[];
  vectorSettings: VectorEngineSettings;
  onOpenPackageInStudio: (pkg: PackageResponse) => void;
  onPackagesGenerated: () => void;
}

export function BatchPartsView({
  samples,
  vectorSettings,
  onOpenPackageInStudio,
  onPackagesGenerated,
}: BatchPartsViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [queue, setQueue] = useState<BatchQueueItem[]>([]);
  const [running, setRunning] = useState(false);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const added: BatchQueueItem[] = Array.from(files).map((f) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: f.name,
      file: f,
      status: 'queued',
    }));
    setQueue((prev) => [...prev, ...added]);
  };

  const addAllSamples = () => {
    const added: BatchQueueItem[] = samples.map((s) => ({
      id: `sample-${s.id}-${Date.now()}`,
      label: s.name,
      sampleId: s.id,
      status: 'queued',
    }));
    setQueue((prev) => [...prev, ...added]);
  };

  const runBatch = async () => {
    setRunning(true);
    for (const item of queue) {
      if (item.status === 'done') continue;
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'analyzing', error: undefined } : q)),
      );
      try {
        const analysis = item.file
          ? await analyzeUploadedFile(item.file)
          : await analyzeSamplePart(item.sampleId!);

        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'vectorizing' } : q)),
        );

        const pkg = await generateCncPackage({
          analysis_id: analysis.analysis_id,
          part_name: analysis.part_name_suggestion,
          drawing_number: analysis.drawing_number,
          units: analysis.units,
          material: analysis.suggested_material,
          thickness: analysis.suggested_thickness,
          tolerances: analysis.suggested_tolerances,
          finish: analysis.suggested_finish,
          manufacturing_notes: analysis.manufacturing_notes,
          nominal_dimensions: analysis.nominal_dimensions,
          title_block: analysis.title_block,
          detected_features: analysis.detected_features,
          question_answers: {},
          orthographic_prompt: analysis.orthographic_prompt,
          geometry_profile: analysis.geometry_profile,
          vector_settings: vectorSettings,
        });

        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'done', pkg } : q)),
        );
      } catch (err) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? { ...q, status: 'error', error: err instanceof Error ? err.message : 'Batch failed' }
              : q,
          ),
        );
      }
    }
    setRunning(false);
    onPackagesGenerated();
  };

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-5xl mx-auto bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B7280]">
              MULTI-PART SHOP HANDOFF
            </div>
            <h2 className="text-[17px] font-semibold text-[#111827]">
              Batch CNC Orthographic &amp; Vector Package Queue
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={running}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add Part Images</span>
            </button>

            <button
              type="button"
              disabled={running}
              onClick={addAllSamples}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Queue 4 Demo Parts</span>
            </button>

            <button
              type="button"
              disabled={running || queue.length === 0 || queue.every((q) => q.status === 'done')}
              onClick={runBatch}
              className="inline-flex items-center gap-1.5 h-8 px-4 rounded-full bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] disabled:opacity-45 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{running ? 'Running Batch...' : 'Run Batch Pipeline'}</span>
            </button>
          </div>
        </div>

        {queue.length === 0 ? (
          <div className="py-16 text-center text-[#6B7280] text-[13px]">
            No parts in queue yet. Click <strong className="text-[#111827]">Add Part Images</strong> or{' '}
            <strong className="text-[#111827]">Queue 4 Demo Parts</strong> to batch-generate SVG + PDF + ZIP bundles.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#E5E7EB]">
            {queue.map((item, idx) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[11px] text-[#6B7280] w-6">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#111827] truncate">
                      {item.pkg?.title_block.title || item.label}
                    </div>
                    <div className="text-[11px] font-mono text-[#6B7280] truncate">
                      {item.pkg
                        ? `${item.pkg.drawing_number} · ${item.pkg.title_block.material} · ${item.pkg.title_block.thickness} · ${item.pkg.vector_telemetry.outer_count} outer / ${item.pkg.vector_telemetry.hole_count} holes`
                        : item.error || `Status: ${item.status}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {(item.status === 'analyzing' || item.status === 'vectorizing') && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4B5563]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{item.status === 'analyzing' ? 'Analyzing...' : 'rauf-cnc SVG + PDF...'}</span>
                    </span>
                  )}

                  {item.status === 'done' && item.pkg && (
                    <>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 mr-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Ready</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenPackageInStudio(item.pkg!)}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[11.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Open Sheet</span>
                      </button>
                      <a
                        href={toDownloadHref(item.pkg.zip_url)}
                        download={`${item.pkg.part_slug}-cnc-package.zip`}
                        className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[#111827] text-white text-[11.5px] font-medium hover:bg-[#1F2937]"
                      >
                        <Download className="w-3 h-3" />
                        <span>ZIP</span>
                      </a>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
