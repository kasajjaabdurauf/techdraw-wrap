import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { toDownloadHref } from '../api';
import { AnalyzeResponse, PackageResponse, WorkspaceMode } from '../types';

interface TopActionBarProps {
  activeMode: WorkspaceMode;
  analysis: AnalyzeResponse | null;
  pkg: PackageResponse | null;
  isBusy: boolean;
  onNewUpload: () => void;
  onOpenReviewDrawer: () => void;
}

export function TopActionBar({
  activeMode,
  analysis,
  pkg,
  isBusy,
  onNewUpload,
  onOpenReviewDrawer,
}: TopActionBarProps) {
  const modeTitle =
    activeMode === 'batch'
      ? 'Batch / Parts Queue'
      : activeMode === 'projects'
        ? 'Projects Archive'
        : pkg?.title_block.title || analysis?.part_name_suggestion || 'Photo to Drawing Studio';

  const drawingNumber = pkg?.title_block.drawing_number || analysis?.drawing_number || null;
  const isUserConfirmed = Boolean(pkg?.nominal_dimensions.dimensions_confirmed_by_user);
  const questionCount = analysis?.questions_for_user.length ?? 0;

  return (
    <header className="h-14 px-5 bg-[#F7F7F8] border-b border-[#E5E7EB] flex items-center justify-between gap-4 shrink-0">
      {/* Left: Current Mode / Part Title + DWG NO + Safety Guardrail Pill */}
      <div className="flex items-center gap-2.5 min-w-0">
        <h1 className="text-[14px] font-semibold text-[#111827] truncate">{modeTitle}</h1>

        {drawingNumber && activeMode === 'drafting' && (
          <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#E5E7EB] text-[#111827] shrink-0">
            {drawingNumber}
          </span>
        )}

        {(analysis || pkg) && activeMode === 'drafting' && (
          <span
            title="Engineering Safety Guardrail: Never cut CNC parts without verifying nominal dimensions against physical mating datums."
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
              isUserConfirmed
                ? 'bg-[#FFFFFF] border-[#D1D5DB] text-[#111827]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            }`}
          >
            {isUserConfirmed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            )}
            <span>
              {isUserConfirmed
                ? 'Reviewed Nominal — Verify on Shop Floor'
                : 'Suggested / Nominal — Verify before CNC cutting'}
            </span>
          </span>
        )}
      </div>

      {/* Right: Floating Pill Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onNewUpload}
          disabled={isBusy}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
          <span>New upload</span>
        </button>

        {analysis && activeMode === 'drafting' && (
          <button
            type="button"
            onClick={onOpenReviewDrawer}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>Review &amp; Edit Specs</span>
            {questionCount > 0 && !isUserConfirmed && (
              <span className="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-[#111827] text-white">
                {questionCount}
              </span>
            )}
          </button>
        )}

        {pkg && activeMode === 'drafting' && (
          <>
            <a
              href={toDownloadHref(pkg.svg_url)}
              download={`${pkg.part_slug}-drawing.svg`}
              title="Download millimeter CAM SVG from raufabdaal/rauf-cnc"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12px] font-mono font-medium text-[#111827] hover:bg-[#F3F4F6] transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>SVG</span>
            </a>

            <a
              href={toDownloadHref(pkg.pdf_url)}
              download={`${pkg.part_slug}-documentation.pdf`}
              target="_blank"
              rel="noreferrer"
              title="Open / Download 2-Sheet Machinist Documentation PDF"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12px] font-mono font-medium text-[#111827] hover:bg-[#F3F4F6] transition-colors"
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>PDF</span>
            </a>

            <a
              href={toDownloadHref(pkg.zip_url)}
              download={`${pkg.part_slug}-cnc-package.zip`}
              className="inline-flex items-center gap-2 h-8 px-4 rounded-full bg-[#111827] text-[#FFFFFF] text-[12.5px] font-medium hover:bg-[#1F2937] transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Download Package</span>
            </a>
          </>
        )}
      </div>
    </header>
  );
}
