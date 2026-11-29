import { ArrowUpRight, FileImage, Sparkles, Upload } from 'lucide-react';
import { DragEvent, useRef, useState } from 'react';
import { SamplePartItem } from '../types';

interface UploadDropzoneCardProps {
  samples: SamplePartItem[];
  isBusy: boolean;
  statusMessage: string | null;
  errorMessage: string | null;
  onSelectFile: (file: File) => void;
  onSelectSample: (sampleId: string) => void;
}

export function UploadDropzoneCard({
  samples,
  isBusy,
  statusMessage,
  errorMessage,
  onSelectFile,
  onSelectSample,
}: UploadDropzoneCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (isBusy) return;
    const f = e.dataTransfer.files?.[0];
    if (f) onSelectFile(f);
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-6 px-4">
      {/* Main White Upload Sheet Card */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-8 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F7F7F8] border border-[#E5E7EB] text-[11px] font-mono text-[#4B5563] mb-2">
              <span>CAD DRAFTING &amp; MACHINIST HANDOFF</span>
              <span>·</span>
              <span>raufabdaal/rauf-cnc</span>
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight text-[#111827]">
              Convert a Part Photo or Sketch into a CNC Machinist Package
            </h2>
            <p className="text-[13.5px] text-[#4B5563] mt-1">
              Upload any rough sketch, benchtop photo, or part silhouette. Review nominal CNC specs, inspect
              3rd-angle orthographic projections, and export exact millimeter SVG, ISO/ANSI PDF, and operator ZIP.
            </p>
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !isBusy && inputRef.current?.click()}
          className={`border border-dashed rounded-lg p-10 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-[#111827] bg-[#F3F4F6]'
              : 'border-[#D1D5DB] bg-[#F7F7F8]/60 hover:bg-[#F3F4F6]/80 hover:border-[#9CA3AF]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onSelectFile(f);
              e.target.value = '';
            }}
          />

          <div className="w-11 h-11 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] mx-auto flex items-center justify-center mb-3">
            <Upload className="w-5 h-5 text-[#111827]" strokeWidth={1.75} />
          </div>

          <div className="text-[14px] font-medium text-[#111827]">
            {isBusy ? statusMessage || 'Processing part geometry...' : 'Drop a part photo, CAD raster, or hand sketch here'}
          </div>
          <div className="text-[12px] font-mono text-[#6B7280] mt-1">
            PNG, JPG, WEBP · Max 25 MB · Automatic 3rd-angle orthographic + VectorForge v4.1.0 trace
          </div>

          <div className="mt-4">
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111827] text-white text-[12.5px] font-medium">
              <FileImage className="w-3.5 h-3.5" />
              <span>Select Raster File</span>
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="mt-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-[12.5px] text-red-800">
            {errorMessage}
          </div>
        )}

        {/* Pipeline Summary Strip */}
        <div className="mt-6 pt-5 border-t border-[#E5E7EB] grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11.5px]">
          {[
            ['01', 'Multimodal Analyze', 'Material, thickness & nominal datums'],
            ['02', 'Smart Spec Review', 'Targeted questions w/ CNC defaults'],
            ['03', '3rd-Angle Ortho', 'Pure #FFFFFF / #000000 CAD views'],
            ['04', 'rauf-cnc Bundle', 'Sharp mm SVG + A3 PDF + ZIP'],
          ].map(([step, title, desc]) => (
            <div key={step} className="px-3 py-2 rounded-md bg-[#F7F7F8] border border-[#E5E7EB]/80">
              <div className="font-mono text-[10px] text-[#6B7280]">STAGE {step}</div>
              <div className="font-semibold text-[#111827] mt-0.5">{title}</div>
              <div className="text-[#6B7280] text-[11px] leading-snug mt-0.5">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Built-In Realistic Sample Parts for Instant 1-Click Testing */}
      {samples.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#4B5563]">
              <Sparkles className="w-3.5 h-3.5 text-[#111827]" />
              <span>Or load a shop-floor reference sample to test the full pipeline immediately:</span>
            </div>
            <span className="text-[11px] font-mono text-[#6B7280]">1-CLICK DEMO FIXTURES</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={isBusy}
                onClick={() => onSelectSample(sample.id)}
                className="group text-left bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#111827] rounded-lg p-3 transition-all cursor-pointer disabled:opacity-50 flex flex-col justify-between"
              >
                <div>
                  <div className="h-28 rounded bg-[#F7F7F8] border border-[#E5E7EB] overflow-hidden flex items-center justify-center p-2 mb-2.5">
                    <img
                      src={sample.preview_url}
                      alt={sample.name}
                      className="max-h-full max-w-full object-contain group-hover:scale-[1.03] transition-transform"
                    />
                  </div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280]">
                    {sample.category}
                  </div>
                  <div className="text-[12.5px] font-semibold text-[#111827] mt-0.5 leading-snug">
                    {sample.name}
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-1 line-clamp-2">
                    {sample.subtitle}
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#F3F4F6] flex items-center justify-between text-[11px] font-medium text-[#111827]">
                  <span>Analyze &amp; Draft</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
