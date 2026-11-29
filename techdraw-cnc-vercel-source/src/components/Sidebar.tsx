import {
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCode2,
  FolderKanban,
  Layers,
  Settings2,
} from 'lucide-react';
import { EngineRuntimeSettings, ProjectSummaryItem, WorkspaceMode } from '../types';

interface SidebarProps {
  collapsed: boolean;
  activeMode: WorkspaceMode;
  projects: ProjectSummaryItem[];
  activePackageId: string | null;
  engineSettings: EngineRuntimeSettings | null;
  onToggleCollapse: () => void;
  onSelectMode: (mode: WorkspaceMode) => void;
  onSelectProject: (packageId: string) => void;
  onOpenEngineSettings: () => void;
}

export function Sidebar({
  collapsed,
  activeMode,
  projects,
  activePackageId,
  engineSettings,
  onToggleCollapse,
  onSelectMode,
  onSelectProject,
  onOpenEngineSettings,
}: SidebarProps) {
  const navItems: Array<{ id: WorkspaceMode; label: string; icon: typeof Compass; count?: number }> = [
    { id: 'drafting', label: 'Photo to Drawing', icon: Compass },
    { id: 'batch', label: 'Batch / Parts', icon: Layers },
    { id: 'projects', label: 'Projects', icon: FolderKanban, count: projects.length },
  ];

  return (
    <aside
      className={`${
        collapsed ? 'w-[60px]' : 'w-[224px]'
      } shrink-0 bg-[#F7F7F8] border-r border-[#E5E7EB] flex flex-col justify-between transition-all duration-150 select-none`}
    >
      <div className="flex flex-col min-h-0">
        {/* Brand Header */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-7 h-7 rounded-md bg-[#111827] text-white flex items-center justify-center shrink-0">
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="7" height="7" stroke="currentColor" strokeWidth="1.4" />
                <rect x="7" y="7" width="7" height="7" stroke="currentColor" strokeWidth="1.4" />
                <circle cx="5.5" cy="5.5" r="1.3" fill="currentColor" />
              </svg>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-semibold tracking-tight text-[#111827] truncate">
                  TechDraw CNC
                </div>
                <div className="text-[10px] font-mono text-[#6B7280] truncate">
                  rauf-cnc v4.1
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-6 h-6 rounded flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#EAECEF] transition-colors shrink-0"
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Workspace Modes */}
        <nav className="p-2.5 space-y-1">
          {!collapsed && (
            <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6B7280]">
              Workspace
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#FFFFFF] text-[#111827] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                    : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#EFEFF1] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0 text-[#111827]" strokeWidth={1.75} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#F3F4F6] text-[#4B5563]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Recent Drawings Quick-List */}
        {!collapsed && projects.length > 0 && (
          <div className="px-2.5 pt-2 pb-3 flex-1 overflow-y-auto min-h-0">
            <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[#6B7280] flex items-center justify-between">
              <span>Recent Sheets</span>
              <span>{projects.length}</span>
            </div>
            <div className="mt-1 space-y-0.5">
              {projects.slice(0, 8).map((proj) => {
                const isSelected = proj.package_id === activePackageId && activeMode === 'drafting';
                return (
                  <button
                    key={proj.package_id}
                    type="button"
                    onClick={() => onSelectProject(proj.package_id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md transition-colors flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#FFFFFF] border border-[#E5E7EB] text-[#111827]'
                        : 'hover:bg-[#EFEFF1] text-[#4B5563] border border-transparent'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5 shrink-0 text-[#6B7280]" strokeWidth={1.7} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-medium truncate text-[#111827]">
                        {proj.part_name}
                      </div>
                      <div className="text-[10px] font-mono text-[#6B7280] truncate">
                        {proj.drawing_number} · {proj.thickness}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Engine / Settings */}
      <div className="p-2.5 border-t border-[#E5E7EB]">
        <button
          type="button"
          onClick={onOpenEngineSettings}
          title="Engine / Settings"
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-[12.5px] font-medium text-[#374151] bg-[#FFFFFF] border border-[#E5E7EB] hover:bg-[#F3F4F6] transition-colors"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Settings2 className="w-4 h-4 shrink-0 text-[#111827]" strokeWidth={1.75} />
            {!collapsed && <span className="truncate">Engine / Settings</span>}
          </span>
          {!collapsed && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#4B5563]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  engineSettings?.vector_engine?.untouched_clean_worktree !== false
                    ? 'bg-emerald-600'
                    : 'bg-amber-500'
                }`}
              />
              {engineSettings?.has_gemini_key ? 'AI+CV' : 'CV'}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
