export type UnitsType = 'mm' | 'in';
export type ConfidenceLevel = 'high' | 'medium' | 'low';
export type FeatureKind = 'outer_contour' | 'hole' | 'slot' | 'pocket' | 'bend' | 'cutout';
export type WorkspaceMode = 'drafting' | 'batch' | 'projects';

export interface DetectedFeature {
  id: string;
  kind: FeatureKind;
  label: string;
  quantity: number;
  nominal_spec: string;
  verification_status: string;
  cx_norm?: number | null;
  cy_norm?: number | null;
  width_norm?: number | null;
  height_norm?: number | null;
  diameter_norm?: number | null;
  angle_deg?: number;
  points_norm?: [number, number][] | null;
}

export interface QuestionForUser {
  id: string;
  question: string;
  reason: string;
  target_field: string;
  default_value: string;
  suggested_options: string[];
  unit?: string | null;
}

export interface GeometryProfile {
  aspect_ratio: number;
  outer_contour_norm: [number, number][];
  is_rectangular_outer: boolean;
  has_bend: boolean;
  bend_axis: 'none' | 'vertical' | 'horizontal';
  bend_position_norm: number;
  flange_ratio: number;
  symmetry_hint: 'none' | 'mirror_x' | 'mirror_y' | 'quad_mirror';
  internal_shapes: Record<string, unknown>[];
}

export interface TitleBlockData {
  title: string;
  drawing_number: string;
  revision: string;
  material: string;
  thickness: string;
  finish: string;
  size: string;
  scale: string;
  drawn_by: string;
  date: string;
  units: UnitsType;
  projection: string;
  tolerances: string;
}

export interface NominalDimensions {
  overall_width: number;
  overall_height: number;
  thickness: number;
  flange_depth?: number | null;
  primary_hole_diameter?: number | null;
  dimensions_confirmed_by_user: boolean;
}

export interface AiExecutionMeta {
  provider_used: 'gemini' | 'deterministic_cv';
  model: string;
  rate_limited: boolean;
  retry_attempts: number;
  fallback_used: boolean;
  notice: string;
}

export interface AnalyzeResponse {
  analysis_id: string;
  part_slug: string;
  original_filename: string;
  reference_image_url: string;
  part_name_suggestion: string;
  drawing_number: string;
  units: UnitsType;
  suggested_material: string;
  suggested_thickness: string;
  thickness_confidence: ConfidenceLevel;
  suggested_tolerances: string;
  suggested_finish: string;
  manufacturing_notes: string[];
  detected_features: DetectedFeature[];
  questions_for_user: QuestionForUser[];
  orthographic_prompt: string;
  nominal_dimensions: NominalDimensions;
  title_block: TitleBlockData;
  geometry_profile: GeometryProfile;
  safety_banner: string;
  ai_meta: AiExecutionMeta;
}

export interface VectorEngineSettings {
  mode: 'auto' | 'cad_centerline' | 'polygonal_fretwork' | 'organic_curve' | 'contour_logo';
  cnc_preset: 'laser' | 'plasma' | 'router' | 'custom';
  kerf_mm: number;
  min_bridge_mm: number;
  min_hole_mm: number;
  angle_snap: boolean;
  snap_hole_diameters: boolean;
  include_annotations_in_vector: boolean;
}

export interface GeneratePackageRequest {
  analysis_id: string;
  part_name: string;
  drawing_number: string;
  units: UnitsType;
  material: string;
  thickness: string;
  tolerances: string;
  finish: string;
  manufacturing_notes: string[];
  nominal_dimensions: NominalDimensions;
  title_block: TitleBlockData;
  detected_features: DetectedFeature[];
  question_answers: Record<string, string>;
  orthographic_prompt: string;
  geometry_profile?: GeometryProfile | null;
  ortho_provider?: 'deterministic' | 'gemini_image' | 'auto';
  vector_settings: VectorEngineSettings;
}

export interface VectorTelemetry {
  engine_name: string;
  resolved_mode: string;
  width_mm: number;
  height_mm: number;
  outer_count: number;
  hole_count: number;
  feature_count: number;
  line_count: number;
  circle_count: number;
  arc_count: number;
  bezier_count: number;
  elapsed_ms: number;
  svg_bytes: number;
  dxf_bytes: number;
  warnings: Array<{
    id: string;
    kind: string;
    severity: string;
    title: string;
    detail: string;
  }>;
}

export interface PackageResponse {
  package_id: string;
  analysis_id: string;
  part_slug: string;
  created_at: string;
  part_name: string;
  drawing_number: string;
  units: UnitsType;
  safety_status: string;
  orthographic_image_url: string;
  vectorizable_linework_url: string;
  reference_image_url: string;
  svg_url: string;
  dxf_url: string;
  pdf_url: string;
  specs_url: string;
  readme_url: string;
  zip_url: string;
  svg_content: string;
  title_block: TitleBlockData;
  nominal_dimensions: NominalDimensions;
  manufacturing_notes: string[];
  detected_features: DetectedFeature[];
  vector_telemetry: VectorTelemetry;
  ortho_meta: {
    provider_used?: string;
    rate_limited?: boolean;
    fallback_used?: boolean;
    notice?: string;
    layout_meta?: Record<string, number[]>;
  };
  bundle_files: string[];
}

export interface SamplePartItem {
  id: string;
  name: string;
  filename: string;
  subtitle: string;
  category: string;
  preview_url: string;
}

export interface ProjectSummaryItem {
  package_id: string;
  analysis_id: string;
  part_slug: string;
  part_name: string;
  drawing_number: string;
  created_at: string;
  material: string;
  thickness: string;
  units: UnitsType;
  orthographic_image_url: string;
  reference_image_url: string;
  zip_url: string;
  pdf_url: string;
  svg_url: string;
}

export interface EngineRuntimeSettings {
  has_gemini_key: boolean;
  masked_gemini_key: string;
  gemini_model: string;
  gemini_image_model: string;
  ortho_provider: 'deterministic' | 'gemini_image' | 'auto';
  default_cnc_preset: 'laser' | 'plasma' | 'router';
  vector_engine: {
    repository: string;
    version: string;
    repo_path: string;
    entry_point: string;
    dxf_entry_point: string;
    vectorizer_sha256_prefix: string;
    preprocessor_sha256_prefix: string;
    git_commit: string;
    untouched_clean_worktree: boolean;
    has_shapely: boolean;
    has_ezdxf: boolean;
    supported_modes: string[];
  };
}
