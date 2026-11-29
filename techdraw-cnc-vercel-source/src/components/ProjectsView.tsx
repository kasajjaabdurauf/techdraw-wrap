import { ArrowUpRight, Download, FileSpreadsheet, FileText, FolderOpen } from 'lucide-react';
import { toDownloadHref } from '../api';
import { ProjectSummaryItem } from '../types';

interface ProjectsViewProps {
  projects: ProjectSummaryItem[];
  onOpenProject: (packageId: string) => void;
  onStartNew: () => void;
}

export function ProjectsView({ projects, onOpenProject, onStartNew }: ProjectsViewProps) {
  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#6B7280]">
              GENERATED DRAWINGS &amp; HANDOFF BUNDLES
            </div>
            <h2 className="text-[18px] font-semibold text-[#111827]">
              Saved CNC Drawing Packages ({projects.length})
            </h2>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-14 text-center">
            <FolderOpen className="w-8 h-8 text-[#6B7280] mx-auto mb-3" strokeWidth={1.6} />
            <div className="text-[14px] font-medium text-[#111827]">No generated packages yet</div>
            <p className="text-[12.5px] text-[#6B7280] mt-1">
              Upload a part photo or select a sample fixture in Photo to Drawing mode to create your first bundle.
            </p>
            <button
              type="button"
              onClick={onStartNew}
              className="mt-4 inline-flex items-center gap-1.5 h-8.5 px-4 rounded-full bg-[#111827] text-white text-[12.5px] font-medium cursor-pointer"
            >
              <span>Go to Photo to Drawing</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((proj) => (
              <div
                key={proj.package_id}
                className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#9CA3AF] transition-colors"
              >
                <div>
                  <div
                    onClick={() => onOpenProject(proj.package_id)}
                    className="h-44 bg-[#FFFFFF] border-b border-[#E5E7EB] p-3 flex items-center justify-center cursor-pointer relative group"
                  >
                    <img
                      src={proj.orthographic_image_url}
                      alt={proj.part_name}
                      className="max-h-full max-w-full object-contain group-hover:scale-[1.02] transition-transform"
                    />
                    <span className="absolute top-2.5 left-2.5 font-mono text-[10.5px] px-2 py-0.5 rounded bg-[#F7F7F8] border border-[#E5E7EB] text-[#111827]">
                      {proj.drawing_number}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="text-[14px] font-semibold text-[#111827] truncate">
                      {proj.part_name}
                    </div>
                    <div className="text-[11.5px] font-mono text-[#6B7280] mt-0.5 truncate">
                      {proj.material} · {proj.thickness}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-2.5 bg-[#F7F7F8] border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj.package_id)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#111827] hover:underline cursor-pointer"
                  >
                    <span>Open Sheet</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={toDownloadHref(proj.svg_url)}
                      download={`${proj.part_slug}-drawing.svg`}
                      className="p-1.5 rounded bg-white border border-[#E5E7EB] text-[#374151] hover:text-[#111827]"
                      title="Download SVG"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={toDownloadHref(proj.pdf_url)}
                      download={`${proj.part_slug}-documentation.pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded bg-white border border-[#E5E7EB] text-[#374151] hover:text-[#111827]"
                      title="Open PDF"
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={toDownloadHref(proj.zip_url)}
                      download={`${proj.part_slug}-cnc-package.zip`}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#111827] text-white text-[11px] font-medium"
                    >
                      <Download className="w-3 h-3" />
                      <span>ZIP</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
