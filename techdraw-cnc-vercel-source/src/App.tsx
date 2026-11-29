import { Loader2, Play, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  analyzeSamplePart,
  analyzeUploadedFile,
  fetchEngineSettings,
  fetchPackageById,
  fetchProjects,
  fetchSamples,
  generateCncPackage,
} from './api';
import { BatchPartsView } from './components/BatchPartsView';
import { EngineSettingsModal } from './components/EngineSettingsModal';
import { ProjectsView } from './components/ProjectsView';
import { ReviewSpecsDrawer } from './components/ReviewSpecsDrawer';
import { Sidebar } from './components/Sidebar';
import { TechnicalSheetCanvas } from './components/TechnicalSheetCanvas';
import { TopActionBar } from './components/TopActionBar';
import { UploadDropzoneCard } from './components/UploadDropzoneCard';
import {
  AnalyzeResponse,
  EngineRuntimeSettings,
  NominalDimensions,
  PackageResponse,
  ProjectSummaryItem,
  SamplePartItem,
  TitleBlockData,
  UnitsType,
  VectorEngineSettings,
  WorkspaceMode,
} from './types';

const DEFAULT_VECTOR_SETTINGS: VectorEngineSettings = {
  mode: 'cad_centerline',
  cnc_preset: 'laser',
  kerf_mm: 0.2,
  min_bridge_mm: 1.0,
  min_hole_mm: 0.8,
  angle_snap: true,
  snap_hole_diameters: true,
  include_annotations_in_vector: false,
};

export default function App() {
  const hiddenUploadRef = useRef<HTMLInputElement | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('drafting');
  const [samples, setSamples] = useState<SamplePartItem[]>([]);
  const [projects, setProjects] = useState<ProjectSummaryItem[]>([]);
  const [runtimeSettings, setRuntimeSettings] = useState<EngineRuntimeSettings | null>(null);
  const [vectorSettings, setVectorSettings] = useState<VectorEngineSettings>(DEFAULT_VECTOR_SETTINGS);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Active part workflow state
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [pkg, setPkg] = useState<PackageResponse | null>(null);
  const [reviewDrawerOpen, setReviewDrawerOpen] = useState(false);

  // Editable specs state
  const [partName, setPartName] = useState('');
  const [units, setUnits] = useState<UnitsType>('mm');
  const [titleBlock, setTitleBlock] = useState<TitleBlockData | null>(null);
  const [dimensions, setDimensions] = useState<NominalDimensions | null>(null);
  const [manufacturingNotes, setManufacturingNotes] = useState<string[]>([]);
  const [questionAnswers, setQuestionAnswers] = useState<Record<string, string>>({});
  const [hasUnsyncedEdits, setHasUnsyncedEdits] = useState(false);

  // Status / loading state
  const [busyStage, setBusyStage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshProjects = useCallback(async () => {
    try {
      const list = await fetchProjects();
      setProjects(list);
    } catch {
      // ignore initial project load error
    }
  }, []);

  useEffect(() => {
    fetchSamples()
      .then(setSamples)
      .catch(() => {});
    refreshProjects();
    fetchEngineSettings()
      .then(setRuntimeSettings)
      .catch(() => {});
  }, [refreshProjects]);

  const hydrateFromAnalysis = (res: AnalyzeResponse) => {
    setAnalysis(res);
    setPkg(null);
    setPartName(res.part_name_suggestion);
    setUnits(res.units);
    setTitleBlock(res.title_block);
    setDimensions(res.nominal_dimensions);
    setManufacturingNotes(res.manufacturing_notes);

    const defaults: Record<string, string> = {};
    for (const q of res.questions_for_user) {
      defaults[q.id] = q.default_value;
    }
    setQuestionAnswers(defaults);
    setHasUnsyncedEdits(false);
    setActiveMode('drafting');
    setReviewDrawerOpen(true);
  };

  const handleUploadFile = async (file: File) => {
    setErrorMessage(null);
    setBusyStage('Analyzing uploaded part contour, features & nominal CNC parameters...');
    try {
      const res = await analyzeUploadedFile(file);
      hydrateFromAnalysis(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to analyze uploaded image.');
    } finally {
      setBusyStage(null);
    }
  };

  const handleSelectSample = async (sampleId: string) => {
    setErrorMessage(null);
    setBusyStage('Analyzing sample part raster & extracting geometric features...');
    try {
      const res = await analyzeSamplePart(sampleId);
      hydrateFromAnalysis(res);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to analyze sample part.');
    } finally {
      setBusyStage(null);
    }
  };

  const handleAnswerQuestion = (qId: string, targetField: string, value: string) => {
    setQuestionAnswers((prev) => ({ ...prev, [qId]: value }));
    const numMatch = value.match(/(\d+(?:\.\d+)?)/);
    const numVal = numMatch ? parseFloat(numMatch[1]) : null;

    if (targetField === 'thickness') {
      setTitleBlock((prev) => (prev ? { ...prev, thickness: value } : prev));
      if (numVal && numVal > 0) {
        setDimensions((prev) =>
          prev ? { ...prev, thickness: numVal, dimensions_confirmed_by_user: true } : prev,
        );
      }
    } else if (targetField === 'overall_width' && numVal && numVal > 0 && analysis) {
      const ratio = analysis.geometry_profile.aspect_ratio || 1.5;
      setDimensions((prev) =>
        prev
          ? {
              ...prev,
              overall_width: numVal,
              overall_height: Math.round((numVal / ratio) * 10) / 10,
              dimensions_confirmed_by_user: true,
            }
          : prev,
      );
    } else if (targetField === 'primary_hole_diameter' && numVal && numVal > 0) {
      setDimensions((prev) =>
        prev
          ? { ...prev, primary_hole_diameter: numVal, dimensions_confirmed_by_user: true }
          : prev,
      );
    } else if (targetField === 'flange_depth' && numVal && numVal > 0) {
      setDimensions((prev) =>
        prev ? { ...prev, flange_depth: numVal, dimensions_confirmed_by_user: true } : prev,
      );
    }
  };

  const handleGeneratePackage = async () => {
    const activeAnalysisId = analysis?.analysis_id || pkg?.analysis_id;
    if (!activeAnalysisId || !titleBlock || !dimensions) return;

    setErrorMessage(null);
    setBusyStage(
      'Rendering 3rd-angle orthographic sheet -> Tracing sharp SVG in raufabdaal/rauf-cnc -> Packaging PDF & ZIP...',
    );
    try {
      const generated = await generateCncPackage({
        analysis_id: activeAnalysisId,
        part_name: partName || titleBlock.title,
        drawing_number: titleBlock.drawing_number,
        units,
        material: titleBlock.material,
        thickness: titleBlock.thickness,
        tolerances: titleBlock.tolerances,
        finish: titleBlock.finish,
        manufacturing_notes: manufacturingNotes,
        nominal_dimensions: dimensions,
        title_block: titleBlock,
        detected_features: analysis?.detected_features || pkg?.detected_features || [],
        question_answers: questionAnswers,
        orthographic_prompt: analysis?.orthographic_prompt || '',
        geometry_profile: analysis?.geometry_profile || null,
        ortho_provider: runtimeSettings?.ortho_provider,
        vector_settings: vectorSettings,
      });

      setPkg(generated);
      setTitleBlock(generated.title_block);
      setDimensions(generated.nominal_dimensions);
      setManufacturingNotes(generated.manufacturing_notes);
      setHasUnsyncedEdits(false);
      setReviewDrawerOpen(false);
      await refreshProjects();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Package generation failed.');
    } finally {
      setBusyStage(null);
    }
  };

  const handleLoadSavedProject = async (packageId: string) => {
    setErrorMessage(null);
    setBusyStage('Loading saved technical drawing & machinist bundle...');
    try {
      const loaded = await fetchPackageById(packageId);
      setPkg(loaded);
      setAnalysis(null);
      setPartName(loaded.part_name);
      setUnits(loaded.units);
      setTitleBlock(loaded.title_block);
      setDimensions(loaded.nominal_dimensions);
      setManufacturingNotes(loaded.manufacturing_notes);
      setHasUnsyncedEdits(false);
      setActiveMode('drafting');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load saved project.');
    } finally {
      setBusyStage(null);
    }
  };

  const handleResetToNewUpload = () => {
    setAnalysis(null);
    setPkg(null);
    setReviewDrawerOpen(false);
    setHasUnsyncedEdits(false);
    setErrorMessage(null);
    setActiveMode('drafting');
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F7F7F8] text-[#111827]">
      {/* Hidden global file input for + New upload button when already viewing a sheet */}
      <input
        ref={hiddenUploadRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f);
          e.target.value = '';
        }}
      />

      {/* Left Collapsible Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        activeMode={activeMode}
        projects={projects}
        activePackageId={pkg?.package_id || null}
        engineSettings={runtimeSettings}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSelectMode={setActiveMode}
        onSelectProject={handleLoadSavedProject}
        onOpenEngineSettings={() => setSettingsModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <TopActionBar
          activeMode={activeMode}
          analysis={analysis}
          pkg={pkg}
          isBusy={Boolean(busyStage)}
          onNewUpload={() => {
            if (analysis || pkg) {
              handleResetToNewUpload();
            } else {
              hiddenUploadRef.current?.click();
            }
          }}
          onOpenReviewDrawer={() => setReviewDrawerOpen(true)}
        />

        {/* Non-blocking Busy Progress Strip */}
        {busyStage && (
          <div className="px-5 py-2 bg-[#111827] text-white text-[12px] font-mono flex items-center gap-2.5 shrink-0">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span className="truncate">{busyStage}</span>
          </div>
        )}

        {errorMessage && (analysis || pkg) && (
          <div className="px-5 py-2 bg-red-50 border-b border-red-200 text-red-800 text-[12.5px] flex items-center justify-between shrink-0">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-[11px] font-mono underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Workspace Views */}
        {activeMode === 'batch' && (
          <BatchPartsView
            samples={samples}
            vectorSettings={vectorSettings}
            onOpenPackageInStudio={(generatedPkg) => {
              setPkg(generatedPkg);
              setPartName(generatedPkg.part_name);
              setUnits(generatedPkg.units);
              setTitleBlock(generatedPkg.title_block);
              setDimensions(generatedPkg.nominal_dimensions);
              setManufacturingNotes(generatedPkg.manufacturing_notes);
              setHasUnsyncedEdits(false);
              setActiveMode('drafting');
            }}
            onPackagesGenerated={refreshProjects}
          />
        )}

        {activeMode === 'projects' && (
          <ProjectsView
            projects={projects}
            onOpenProject={handleLoadSavedProject}
            onStartNew={handleResetToNewUpload}
          />
        )}

        {activeMode === 'drafting' && (
          <>
            {/* Empty / Upload State */}
            {!analysis && !pkg && (
              <div className="flex-1 overflow-auto cad-stage-grid flex items-start sm:items-center justify-center">
                <UploadDropzoneCard
                  samples={samples}
                  isBusy={Boolean(busyStage)}
                  statusMessage={busyStage}
                  errorMessage={errorMessage}
                  onSelectFile={handleUploadFile}
                  onSelectSample={handleSelectSample}
                />
              </div>
            )}

            {/* Analyzed Staging Card (before first Generate Package click if user closes Review Drawer) */}
            {analysis && !pkg && titleBlock && dimensions && (
              <div className="flex-1 overflow-auto cad-stage-grid p-6 flex items-center justify-center">
                <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-6 shadow-xs">
                  <div className="flex items-start gap-5">
                    <div className="w-36 h-28 rounded-lg bg-[#F7F7F8] border border-[#E5E7EB] p-2 flex items-center justify-center shrink-0">
                      <img
                        src={analysis.reference_image_url}
                        alt={analysis.part_name_suggestion}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-[11px] text-[#6B7280]">
                        {titleBlock.drawing_number} · STEP 2 READY
                      </div>
                      <h2 className="text-[18px] font-semibold text-[#111827] mt-0.5">
                        {partName}
                      </h2>
                      <p className="text-[12.5px] text-[#4B5563] mt-1">
                        {titleBlock.material} · Stock {titleBlock.thickness} · Envelope{' '}
                        <span className="font-mono">
                          {dimensions.overall_width.toFixed(1)} × {dimensions.overall_height.toFixed(1)}{' '}
                          {units}
                        </span>
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReviewDrawerOpen(true)}
                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#FFFFFF] border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Review &amp; Edit Specs</span>
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyStage)}
                          onClick={handleGeneratePackage}
                          className="inline-flex items-center gap-2 h-9 px-5 rounded-full bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] disabled:opacity-50 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Generate Package</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Hero Technical Drawing Sheet Canvas */}
            {pkg && titleBlock && dimensions && (
              <TechnicalSheetCanvas
                pkg={pkg}
                titleBlock={titleBlock}
                dimensions={dimensions}
                manufacturingNotes={manufacturingNotes}
                hasUnsyncedEdits={hasUnsyncedEdits}
                isRegenerating={Boolean(busyStage)}
                onChangeTitleBlock={(patch) => {
                  setTitleBlock((prev) => (prev ? { ...prev, ...patch } : prev));
                  if (patch.units) setUnits(patch.units);
                  setHasUnsyncedEdits(true);
                }}
                onChangeDimensions={(patch) => {
                  setDimensions((prev) => (prev ? { ...prev, ...patch } : prev));
                  setHasUnsyncedEdits(true);
                }}
                onChangeNotes={(notes) => {
                  setManufacturingNotes(notes);
                  setHasUnsyncedEdits(true);
                }}
                onRegenerateBundle={handleGeneratePackage}
              />
            )}
          </>
        )}
      </div>

      {/* Step 2: Quick Smart Review & Inline Editing Drawer */}
      {analysis && titleBlock && dimensions && (
        <ReviewSpecsDrawer
          open={reviewDrawerOpen}
          analysis={analysis}
          partName={partName}
          units={units}
          titleBlock={titleBlock}
          dimensions={dimensions}
          manufacturingNotes={manufacturingNotes}
          questionAnswers={questionAnswers}
          isGenerating={Boolean(busyStage)}
          onClose={() => setReviewDrawerOpen(false)}
          onChangePartName={(n) => {
            setPartName(n);
            setHasUnsyncedEdits(true);
          }}
          onChangeUnits={(u) => {
            setUnits(u);
            setHasUnsyncedEdits(true);
          }}
          onChangeTitleBlock={(patch) => {
            setTitleBlock((prev) => (prev ? { ...prev, ...patch } : prev));
            setHasUnsyncedEdits(true);
          }}
          onChangeDimensions={(patch) => {
            setDimensions((prev) => (prev ? { ...prev, ...patch } : prev));
            setHasUnsyncedEdits(true);
          }}
          onChangeNotes={(notes) => {
            setManufacturingNotes(notes);
            setHasUnsyncedEdits(true);
          }}
          onAnswerQuestion={handleAnswerQuestion}
          onGeneratePackage={handleGeneratePackage}
        />
      )}

      {/* Engine / Settings Modal */}
      <EngineSettingsModal
        open={settingsModalOpen}
        runtimeSettings={runtimeSettings}
        vectorSettings={vectorSettings}
        onClose={() => setSettingsModalOpen(false)}
        onUpdatedRuntimeSettings={setRuntimeSettings}
        onChangeVectorSettings={(next) => {
          setVectorSettings(next);
          if (pkg) setHasUnsyncedEdits(true);
        }}
      />
    </div>
  );
}
