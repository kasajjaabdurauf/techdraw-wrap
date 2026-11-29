import {
  browserAnalyzeSample,
  browserAnalyzeUpload,
  browserGeneratePackage,
  getBrowserEngineSettings,
  getBrowserPackageById,
  getBrowserSamples,
  listBrowserProjects,
  updateBrowserEngineSettings,
} from './standalone/browserRuntime';
import {
  AnalyzeResponse,
  EngineRuntimeSettings,
  GeneratePackageRequest,
  PackageResponse,
  ProjectSummaryItem,
  SamplePartItem,
} from './types';

let backendModePromise: Promise<'backend' | 'browser'> | null = null;

async function resolveRuntimeMode(): Promise<'backend' | 'browser'> {
  if (!backendModePromise) {
    backendModePromise = (async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 1400);
        const res = await fetch('/api/health', { signal: ctrl.signal });
        clearTimeout(timer);
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (data && data.status === 'ok') return 'backend';
        }
      } catch {
        // Static deployment (e.g. Vercel Drop) — run client-side pipeline automatically
      }
      return 'browser';
    })();
  }
  return backendModePromise;
}

export function toDownloadHref(url: string): string {
  if (!url) return '#';
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;
  return url.includes('?') ? `${url}&download=true` : `${url}?download=true`;
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) detail = String(data.detail);
    } catch {
      // ignore parse error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function fetchSamples(): Promise<SamplePartItem[]> {
  if ((await resolveRuntimeMode()) === 'browser') return getBrowserSamples();
  const res = await fetch('/api/samples');
  const data = await handleJson<{ items: SamplePartItem[] }>(res);
  return data.items;
}

export async function fetchProjects(): Promise<ProjectSummaryItem[]> {
  if ((await resolveRuntimeMode()) === 'browser') return listBrowserProjects();
  const res = await fetch('/api/projects');
  const data = await handleJson<{ items: ProjectSummaryItem[] }>(res);
  return data.items;
}

export async function fetchPackageById(packageId: string): Promise<PackageResponse> {
  if ((await resolveRuntimeMode()) === 'browser') return getBrowserPackageById(packageId);
  const res = await fetch(`/api/packages/${encodeURIComponent(packageId)}`);
  return handleJson<PackageResponse>(res);
}

export async function analyzeUploadedFile(file: File): Promise<AnalyzeResponse> {
  if ((await resolveRuntimeMode()) === 'browser') return browserAnalyzeUpload(file);
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/analyze', { method: 'POST', body: form });
  return handleJson<AnalyzeResponse>(res);
}

export async function analyzeSamplePart(sampleId: string): Promise<AnalyzeResponse> {
  if ((await resolveRuntimeMode()) === 'browser') return browserAnalyzeSample(sampleId);
  const res = await fetch(`/api/analyze-sample/${encodeURIComponent(sampleId)}`, {
    method: 'POST',
  });
  return handleJson<AnalyzeResponse>(res);
}

export async function generateCncPackage(req: GeneratePackageRequest): Promise<PackageResponse> {
  if ((await resolveRuntimeMode()) === 'browser') return browserGeneratePackage(req);
  const res = await fetch('/api/generate-package', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });
  return handleJson<PackageResponse>(res);
}

export async function fetchEngineSettings(): Promise<EngineRuntimeSettings> {
  if ((await resolveRuntimeMode()) === 'browser') return getBrowserEngineSettings();
  const res = await fetch('/api/settings');
  return handleJson<EngineRuntimeSettings>(res);
}

export async function updateEngineSettings(payload: {
  gemini_api_key?: string;
  gemini_model?: string;
  ortho_provider?: 'deterministic' | 'gemini_image' | 'auto';
  clear_gemini_api_key?: boolean;
}): Promise<EngineRuntimeSettings> {
  if ((await resolveRuntimeMode()) === 'browser') return updateBrowserEngineSettings(payload);
  const res = await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<EngineRuntimeSettings>(res);
}
