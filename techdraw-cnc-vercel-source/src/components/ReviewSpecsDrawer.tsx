import { AlertTriangle, CheckCircle2, Cpu, HelpCircle, Play, X } from 'lucide-react';
import {
  AnalyzeResponse,
  NominalDimensions,
  TitleBlockData,
  UnitsType,
} from '../types';

const STANDARD_MATERIALS = [
  '6061-T6 Aluminum',
  '5052-H32 Sheet Aluminum',
  'Mild Steel / A36',
  '304 Stainless Steel',
  'Birch Plywood / HDPE',
];

const STANDARD_FINISHES = [
  'As Machined / Deburred',
  'Type II Black Anodized',
  'Type II Clear Anodized',
  'Powder Coat Matte Black',
  'Brushed & Passivated',
];

interface ReviewSpecsDrawerProps {
  open: boolean;
  analysis: AnalyzeResponse;
  partName: string;
  units: UnitsType;
  titleBlock: TitleBlockData;
  dimensions: NominalDimensions;
  manufacturingNotes: string[];
  questionAnswers: Record<string, string>;
  isGenerating: boolean;
  onClose: () => void;
  onChangePartName: (name: string) => void;
  onChangeUnits: (units: UnitsType) => void;
  onChangeTitleBlock: (patch: Partial<TitleBlockData>) => void;
  onChangeDimensions: (patch: Partial<NominalDimensions>) => void;
  onChangeNotes: (notes: string[]) => void;
  onAnswerQuestion: (qId: string, targetField: string, value: string) => void;
  onGeneratePackage: () => void;
}

export function ReviewSpecsDrawer({
  open,
  analysis,
  partName,
  units,
  titleBlock,
  dimensions,
  manufacturingNotes,
  questionAnswers,
  isGenerating,
  onClose,
  onChangePartName,
  onChangeUnits,
  onChangeTitleBlock,
  onChangeDimensions,
  onChangeNotes,
  onAnswerQuestion,
  onGeneratePackage,
}: ReviewSpecsDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/20 backdrop-blur-[1px]">
      <div className="w-full max-w-[480px] h-full bg-[#FFFFFF] border-l border-[#E5E7EB] shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between bg-[#F7F7F8]">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B7280]">
              Step 2 · Quick Smart Review
            </div>
            <h2 className="text-[15px] font-semibold text-[#111827]">
              Review CNC Specs &amp; Confirm Datums
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* AI / Rate-Limit / CV Status Banner */}
          <div
            className={`p-3 rounded-lg border text-[12px] ${
              analysis.ai_meta.rate_limited
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                : 'bg-[#F7F7F8] border-[#E5E7EB] text-[#374151]'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10.5px] uppercase mb-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
                <Cpu className="w-3.5 h-3.5" />
                <span>
                  {analysis.ai_meta.provider_used === 'gemini'
                    ? `Gemini (${analysis.ai_meta.model})`
                    : 'Local OpenCV CAD Inspector'}
                </span>
              </span>
              <span className="text-[#6B7280]">
                Thickness conf: {analysis.thickness_confidence.toUpperCase()}
              </span>
            </div>
            <p className="leading-snug text-[11.5px]">{analysis.ai_meta.notice}</p>
          </div>

          {/* Targeted Questions w/ Pre-Filled Smart Defaults */}
          {analysis.questions_for_user.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#111827]">
                  <HelpCircle className="w-4 h-4 text-[#111827]" />
                  <span>Targeted Ambiguity Checks (Smart Defaults Pre-filled)</span>
                </span>
              </div>
              <div className="space-y-3">
                {analysis.questions_for_user.map((q) => {
                  const val = questionAnswers[q.id] ?? q.default_value;
                  return (
                    <div
                      key={q.id}
                      className="p-3 rounded-lg bg-[#F7F7F8] border border-[#E5E7EB] space-y-2"
                    >
                      <div>
                        <div className="text-[12.5px] font-medium text-[#111827]">{q.question}</div>
                        <div className="text-[11px] text-[#6B7280] mt-0.5">{q.reason}</div>
                      </div>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => onAnswerQuestion(q.id, q.target_field, e.target.value)}
                        className="w-full h-8 px-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12px] text-[#111827] focus:border-[#111827] outline-none"
                      />
                      {q.suggested_options.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {q.suggested_options.map((opt) => {
                            const active = val === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => onAnswerQuestion(q.id, q.target_field, opt)}
                                className={`px-2 py-0.5 rounded font-mono text-[11px] border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#111827] text-white border-[#111827]'
                                    : 'bg-[#FFFFFF] text-[#374151] border-[#E5E7EB] hover:bg-[#F3F4F6]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Core CNC Parameters Form */}
          <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
            <div className="text-[12px] font-semibold text-[#111827]">
              Part &amp; Stock Specifications
            </div>

            <div className="grid grid-cols-[1fr_110px] gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  Part Name / Title
                </label>
                <input
                  type="text"
                  value={partName}
                  onChange={(e) => {
                    onChangePartName(e.target.value);
                    onChangeTitleBlock({ title: e.target.value.toUpperCase() });
                  }}
                  className="w-full h-8.5 px-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] text-[12.5px] text-[#111827] focus:border-[#111827] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  DWG NO
                </label>
                <input
                  type="text"
                  value={titleBlock.drawing_number}
                  onChange={(e) => onChangeTitleBlock({ drawing_number: e.target.value })}
                  className="w-full h-8.5 px-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12.5px] text-[#111827] focus:border-[#111827] outline-none"
                />
              </div>
            </div>

            {/* Nominal Envelope Dimensions */}
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[10.5px] font-mono text-[#4B5563] mb-1">
                  WIDTH ({units})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={dimensions.overall_width}
                  onChange={(e) => {
                    const w = parseFloat(e.target.value);
                    if (Number.isFinite(w) && w > 0) {
                      const ratio = analysis.geometry_profile.aspect_ratio || 1.5;
                      onChangeDimensions({
                        overall_width: w,
                        overall_height: Math.round((w / ratio) * 10) / 10,
                        dimensions_confirmed_by_user: true,
                      });
                    }
                  }}
                  className="w-full h-8.5 px-2 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-mono text-[#4B5563] mb-1">
                  HEIGHT ({units})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  value={dimensions.overall_height}
                  onChange={(e) => {
                    const h = parseFloat(e.target.value);
                    if (Number.isFinite(h) && h > 0) {
                      onChangeDimensions({ overall_height: h, dimensions_confirmed_by_user: true });
                    }
                  }}
                  className="w-full h-8.5 px-2 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-mono text-[#4B5563] mb-1">
                  THK ({units})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.2"
                  value={dimensions.thickness}
                  onChange={(e) => {
                    const t = parseFloat(e.target.value);
                    if (Number.isFinite(t) && t > 0) {
                      onChangeDimensions({ thickness: t, dimensions_confirmed_by_user: true });
                      onChangeTitleBlock({ thickness: `${t.toFixed(1)} ${units}` });
                    }
                  }}
                  className="w-full h-8.5 px-2 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-mono text-[#4B5563] mb-1">
                  UNITS
                </label>
                <select
                  value={units}
                  onChange={(e) => {
                    const u = e.target.value as UnitsType;
                    onChangeUnits(u);
                    onChangeTitleBlock({ units: u, thickness: `${dimensions.thickness.toFixed(1)} ${u}` });
                  }}
                  className="w-full h-8.5 px-2 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
                >
                  <option value="mm">mm</option>
                  <option value="in">in</option>
                </select>
              </div>
            </div>

            {/* Material & Finish */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  Suggested Material
                </label>
                <input
                  list="cnc-materials-list"
                  value={titleBlock.material}
                  onChange={(e) => onChangeTitleBlock({ material: e.target.value })}
                  className="w-full h-8.5 px-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] text-[12px] text-[#111827]"
                />
                <datalist id="cnc-materials-list">
                  {STANDARD_MATERIALS.map((m) => (
                    <option key={m} value={m} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  Surface Finish
                </label>
                <input
                  list="cnc-finishes-list"
                  value={titleBlock.finish}
                  onChange={(e) => onChangeTitleBlock({ finish: e.target.value })}
                  className="w-full h-8.5 px-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] text-[12px] text-[#111827]"
                />
                <datalist id="cnc-finishes-list">
                  {STANDARD_FINISHES.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                General Tolerances
              </label>
              <input
                type="text"
                value={titleBlock.tolerances}
                onChange={(e) => onChangeTitleBlock({ tolerances: e.target.value })}
                className="w-full h-8.5 px-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                Manufacturing Notes (1 per line)
              </label>
              <textarea
                rows={3}
                value={manufacturingNotes.join('\n')}
                onChange={(e) =>
                  onChangeNotes(
                    e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
                className="w-full p-2.5 rounded bg-[#FFFFFF] border border-[#D1D5DB] font-mono text-[11.5px] text-[#111827]"
              />
            </div>
          </div>

          {/* Detected Features Summary */}
          <div className="pt-2 border-t border-[#E5E7EB]">
            <div className="text-[12px] font-semibold text-[#111827] mb-2">
              Detected Part Features ({analysis.detected_features.length})
            </div>
            <div className="space-y-1.5">
              {analysis.detected_features.map((feat) => (
                <div
                  key={feat.id}
                  className="px-2.5 py-2 rounded bg-[#F7F7F8] border border-[#E5E7EB] flex items-center justify-between gap-2 text-[11.5px]"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#111827] truncate">{feat.label}</div>
                    <div className="font-mono text-[10.5px] text-[#6B7280] truncate">
                      {feat.nominal_spec}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] text-[#4B5563] uppercase shrink-0">
                    {feat.kind}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Explicit Confirmation Toggle */}
          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F7F7F8] border border-[#E5E7EB] cursor-pointer">
            <input
              type="checkbox"
              checked={dimensions.dimensions_confirmed_by_user}
              onChange={(e) =>
                onChangeDimensions({ dimensions_confirmed_by_user: e.target.checked })
              }
              className="mt-0.5 accent-[#111827]"
            />
            <div className="text-[11.5px] text-[#374151] leading-snug">
              <span className="font-semibold text-[#111827]">
                Mark nominal CNC envelope &amp; thickness as operator-reviewed.
              </span>{' '}
              Unconfirmed AI/raster values remain flagged as{' '}
              <span className="font-mono text-[10.5px]">
                Suggested / Nominal — Verify before CNC cutting
              </span>
              .
            </div>
          </label>
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-[#E5E7EB] bg-[#F7F7F8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280]">
            {dimensions.dimensions_confirmed_by_user ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            )}
            <span className="truncate">Runs Ortho -&gt; rauf-cnc -&gt; PDF + ZIP</span>
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={onGeneratePackage}
            className="inline-flex items-center gap-2 h-9 px-5 rounded-full bg-[#111827] text-white text-[13px] font-medium hover:bg-[#1F2937] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isGenerating ? 'Generating Bundle...' : 'Generate Package'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
