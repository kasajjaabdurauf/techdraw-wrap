import { CheckCircle2, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { updateEngineSettings } from '../api';
import { EngineRuntimeSettings, VectorEngineSettings } from '../types';

interface EngineSettingsModalProps {
  open: boolean;
  runtimeSettings: EngineRuntimeSettings | null;
  vectorSettings: VectorEngineSettings;
  onClose: () => void;
  onUpdatedRuntimeSettings: (next: EngineRuntimeSettings) => void;
  onChangeVectorSettings: (next: VectorEngineSettings) => void;
}

const PRESET_SPECS: Record<'laser' | 'plasma' | 'router', { kerf: number; bridge: number; hole: number }> = {
  laser: { kerf: 0.2, bridge: 1.0, hole: 0.8 },
  plasma: { kerf: 1.5, bridge: 2.5, hole: 3.0 },
  router: { kerf: 3.175, bridge: 3.2, hole: 3.2 },
};

export function EngineSettingsModal({
  open,
  runtimeSettings,
  vectorSettings,
  onClose,
  onUpdatedRuntimeSettings,
  onChangeVectorSettings,
}: EngineSettingsModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [geminiModel, setGeminiModel] = useState(runtimeSettings?.gemini_model || 'gemini-2.5-flash');
  const [orthoProvider, setOrthoProvider] = useState<'deterministic' | 'gemini_image' | 'auto'>(
    runtimeSettings?.ortho_provider || 'deterministic',
  );
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  if (!open) return null;

  const handleSave = async () => {
    setSaving(true);
    setSavedToast(null);
    try {
      const updated = await updateEngineSettings({
        gemini_api_key: apiKeyInput.trim() ? apiKeyInput.trim() : undefined,
        gemini_model: geminiModel.trim() || 'gemini-2.5-flash',
        ortho_provider: orthoProvider,
      });
      onUpdatedRuntimeSettings(updated);
      setApiKeyInput('');
      setSavedToast('Runtime configuration saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    setSaving(true);
    try {
      const updated = await updateEngineSettings({ clear_gemini_api_key: true });
      onUpdatedRuntimeSettings(updated);
      setSavedToast('Cleared runtime Gemini API key (reverted to local CV mode).');
    } finally {
      setSaving(false);
    }
  };

  const ve = runtimeSettings?.vector_engine;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-[#F7F7F8] border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-[#6B7280]">
              ADAPTERS &amp; FREE-TIER CONFIGURATION
            </div>
            <h2 className="text-[15px] font-semibold text-[#111827]">
              Engine / Settings — ExistingVectorEngineAdapter &amp; AI Backends
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Untouched raufabdaal/rauf-cnc Verification Card */}
          {ve && (
            <div className="p-3.5 rounded-lg bg-[#F7F7F8] border border-[#E5E7EB]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#111827]">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>ExistingVectorEngineAdapter (`{ve.repository}` v{ve.version})</span>
                </span>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded bg-white border border-[#E5E7EB] text-emerald-800">
                  {ve.untouched_clean_worktree ? 'UNTOUCHED CLEAN WORKTREE' : 'ACTIVE'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-[#4B5563]">
                <div>Commit: {ve.git_commit}</div>
                <div>vectorizer.py SHA: {ve.vectorizer_sha256_prefix}</div>
                <div>Entry: {ve.entry_point}</div>
                <div>
                  CAM Validator: {ve.has_shapely ? 'Shapely OK' : 'Fallback'} · DXF:{' '}
                  {ve.has_ezdxf ? 'ezdxf R2010 OK' : 'ASCII'}
                </div>
              </div>
            </div>
          )}

          {/* Vector Engine Parameters */}
          <div className="space-y-3">
            <div className="text-[12.5px] font-semibold text-[#111827]">
              1. `raufabdaal/rauf-cnc` Vectorization &amp; CAM Preset
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  Vector Reconstruction Mode
                </label>
                <select
                  value={vectorSettings.mode}
                  onChange={(e) =>
                    onChangeVectorSettings({
                      ...vectorSettings,
                      mode: e.target.value as VectorEngineSettings['mode'],
                    })
                  }
                  className="w-full h-8.5 px-2.5 rounded bg-white border border-[#D1D5DB] text-[12px] text-[#111827]"
                >
                  <option value="cad_centerline">cad_centerline (Single-Stroke CAD + Arcs)</option>
                  <option value="polygonal_fretwork">polygonal_fretwork (Closed Outer/Pocket Loops)</option>
                  <option value="auto">auto (Engine Automatic Detection)</option>
                  <option value="organic_curve">organic_curve (G1 Cubic Curves)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  CNC Machine Validation Preset
                </label>
                <select
                  value={vectorSettings.cnc_preset}
                  onChange={(e) => {
                    const p = e.target.value as 'laser' | 'plasma' | 'router';
                    const spec = PRESET_SPECS[p];
                    onChangeVectorSettings({
                      ...vectorSettings,
                      cnc_preset: p,
                      kerf_mm: spec.kerf,
                      min_bridge_mm: spec.bridge,
                      min_hole_mm: spec.hole,
                    });
                  }}
                  className="w-full h-8.5 px-2.5 rounded bg-white border border-[#D1D5DB] text-[12px] text-[#111827]"
                >
                  <option value="laser">CO2 / Fiber Laser (0.2 mm kerf / 1.0 mm bridge)</option>
                  <option value="plasma">Plasma Cutter (1.5 mm kerf / 2.5 mm bridge)</option>
                  <option value="router">CNC Router (3.175 mm bit / 3.2 mm bridge)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-[12px] text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={vectorSettings.include_annotations_in_vector}
                onChange={(e) =>
                  onChangeVectorSettings({
                    ...vectorSettings,
                    include_annotations_in_vector: e.target.checked,
                  })
                }
                className="accent-[#111827]"
              />
              <span>
                Include dimension arrows &amp; text callouts inside traced SVG (off by default so CAM SVG contains pure part geometry)
              </span>
            </label>
          </div>

          {/* Modular OrthographicGenerator & Google AI Studio Free Tier */}
          <div className="space-y-3 pt-3 border-t border-[#E5E7EB]">
            <div className="text-[12.5px] font-semibold text-[#111827]">
              2. Modular `OrthographicGenerator` &amp; Google AI Studio Free Tier
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  OrthographicGenerator Backend
                </label>
                <select
                  value={orthoProvider}
                  onChange={(e) =>
                    setOrthoProvider(e.target.value as 'deterministic' | 'gemini_image' | 'auto')
                  }
                  className="w-full h-8.5 px-2.5 rounded bg-white border border-[#D1D5DB] text-[12px] text-[#111827]"
                >
                  <option value="deterministic">
                    DeterministicCadOrthographicGenerator (Exact 3rd-Angle B&amp;W)
                  </option>
                  <option value="gemini_image">
                    GeminiImageOrthographicGenerator (w/ Auto B&amp;W + Fallback)
                  </option>
                  <option value="auto">Auto (Gemini Image when Key Set, else Deterministic)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#4B5563] mb-1">
                  GEMINI_MODEL (Free-Tier Flash Default)
                </label>
                <input
                  type="text"
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  placeholder="gemini-2.5-flash"
                  className="w-full h-8.5 px-2.5 rounded bg-white border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4B5563]">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>GEMINI_API_KEY (Optional — Google AI Studio Free Tier)</span>
                </label>
                {runtimeSettings?.has_gemini_key && (
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-emerald-700">
                      Active: {runtimeSettings.masked_gemini_key}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="text-[11px] underline text-[#6B7280] hover:text-[#111827] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  runtimeSettings?.has_gemini_key
                    ? 'Enter new key to replace active runtime key...'
                    : 'Paste AIza... free-tier key (or leave blank for zero-key OpenCV mode)'
                }
                className="w-full h-8.5 px-2.5 rounded bg-white border border-[#D1D5DB] font-mono text-[12px] text-[#111827]"
              />
            </div>

            {savedToast && (
              <div className="inline-flex items-center gap-1.5 text-[12px] text-emerald-800">
                <CheckCircle2 className="w-4 h-4" />
                <span>{savedToast}</span>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#F7F7F8] border-t border-[#E5E7EB] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8.5 px-4 rounded-full bg-white border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="h-8.5 px-4 rounded-full bg-[#111827] text-white text-[12.5px] font-medium hover:bg-[#1F2937] disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
