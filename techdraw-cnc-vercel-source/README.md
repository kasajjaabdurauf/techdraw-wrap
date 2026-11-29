# TechDraw CNC — Orthographic Technical Drawing & Machinist Handoff Studio

An end-to-end **CNC Technical Drawing & Machinist Handoff Web Application** built around the existing [`raufabdaal/rauf-cnc`](https://github.com/raufabdaal/rauf-cnc) (**VectorForge v4.1.0**) raster-to-vector engine.

Upload any rough part design, sketch, or photo (`PNG`, `JPG`, `WEBP`) and generate a complete, shop-floor-ready CNC handoff bundle:
1. **3rd-Angle Orthographic Sheet (`orthographic.png`)** — Pure `#FFFFFF` background, crisp `#000000` linework (`FRONT VIEW`, `TOP VIEW`, `LEFT SIDE VIEW`), line-weight hierarchy, centerlines, and dashed hidden lines with zero gradients, drop shadows, or watermarks.
2. **CAM-Ready Vector Geometry (`<part-slug>-drawing.svg` + `.dxf`)** — Traced downstream through the **untouched** `raufabdaal/rauf-cnc` vector engine (`ExistingVectorEngineAdapter`).
3. **Engineering Documentation Sheet (`<part-slug>-documentation.pdf`)** — Multi-page A3 landscape engineering drawing PDF (ReportLab) with ISO/ANSI bottom-right title block, orthographic views, confirmed CNC parameters, feature schedule, and manufacturing notes.
4. **Machinist Handoff Bundle (`<part-slug>-cnc-package.zip`)** — Contains `<part-slug>-drawing.svg`, `<part-slug>-documentation.pdf`, `<part-slug>-specs.json`, and `README-MACHINIST.txt`.

---

## Architecture & How `raufabdaal/rauf-cnc` Is Connected

```text
Uploaded Part Photo / Sketch (PNG, JPG, WEBP)
        │
        ▼
[1] POST /api/analyze  ──► backend/adapters/gemini_analyzer.py
    • OpenCV contour, hole, slot & aspect-ratio extraction (always runs locally)
    • Optional Google AI Studio Free-Tier multimodal inspection (GEMINI_API_KEY)
      with exponential backoff on HTTP 429 + seamless local CV fallback
    • Emits structured CNC specs + targeted follow-up questions with smart defaults
        │
        ▼
[2] Quick Smart Review Drawer + Inline Sheet Title Block / Datum Editing (React UI)
    • Operator confirms/edits material, thickness, nominal envelope, holes, and notes
    • Unconfirmed dimensions are strictly labeled:
      "Suggested / Nominal — Verify before CNC cutting"
        │
        ▼
[3] POST /api/generate-package
    ├── Step A: OrthographicGenerator (backend/adapters/orthographic_generator.py)
    │     ├── DeterministicCadOrthographicGenerator (exact 3rd-angle #FFFFFF/#000000 CAD views)
    │     └── GeminiImageOrthographicGenerator (optional AI image generation + strict B&W threshold)
    │
    ├── Step B: ExistingVectorEngineAdapter (backend/adapters/vector_engine_adapter.py)
    │     └── Wraps UNTOUCHED /home/user/rauf-cnc/{vectorizer.py, preprocessor.py}
    │         Calls vectorizer.vectorize_cnc(...) + vectorizer.export_dxf(...)
    │         Emits <part-slug>-drawing.svg (+ <part-slug>-drawing.dxf)
    │
    ├── Step C: Engineering PDF Generator (backend/services/pdf_generator.py)
    │     └── ReportLab A3 Landscape Sheet 1 (Drawing + ISO/ANSI Title Block) & Sheet 2 (Specs)
    │
    └── Step D: Machinist Handoff Packager (backend/services/bundle_packager.py)
          └── Packages <part-slug>-cnc-package.zip:
                • <part-slug>-drawing.svg
                • <part-slug>-documentation.pdf
                • <part-slug>-specs.json
                • README-MACHINIST.txt
```

### `ExistingVectorEngineAdapter` Details
- Located at `backend/adapters/vector_engine_adapter.py`.
- Clones/loads `/home/user/rauf-cnc` **without modifying a single file** in `rauf-cnc` (verified via `git -C rauf-cnc status --porcelain -uno` and exposed live on `GET /api/health` and the UI's **Engine / Settings** modal).
- Exposes `preprocess_raster()`, `vectorize_image()`, `export_dxf()`, and `get_engine_status()` over `rauf-cnc`'s `vectorizer.vectorize_cnc()` and `preprocessor.preprocess_image()`.
- Passes single-stroke orthographic geometry with `mode="cad_centerline"`, `hollow_stroke_detection=False`, `snap_hole_diameters=True`, and CNC machine kerf/bridge validation (`laser`, `plasma`, or `router`).

---

## Zero-Paid-Subscription / Free-Tier Setup

No paid API subscription is required:
- **Zero-Key Mode (Immediate Out-of-the-Box):** Works 100% locally with OpenCV part feature inspection + `DeterministicCadOrthographicGenerator` + `raufabdaal/rauf-cnc` vectorization + ReportLab PDF + `zipfile`.
- **Google AI Studio Free Tier (Optional):** Copy `.env.example` to `.env` and add a free-tier `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) (or paste it directly at runtime in the UI under **Engine / Settings**).
  - Defaults to `GEMINI_MODEL=gemini-2.5-flash`.
  - Automatically handles free-tier HTTP `429` rate limits with exponential backoff and falls back cleanly to local OpenCV analysis without blocking your workflow.

---

## Local Quickstart

### 1. Install Dependencies

```bash
# Python backend + rauf-cnc dependencies
pip install -r requirements.txt

# Frontend dependencies
npm install
```

### 2. Configure Environment (Optional)

```bash
cp .env.example .env
# Optionally set GEMINI_API_KEY=AIza... and GEMINI_MODEL=gemini-2.5-flash
```

### 3. Start Backend & Frontend

```bash
# Terminal 1 — FastAPI Backend (port 8000)
uvicorn backend.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — Vite CAD Drafting Studio UI (port 3000, proxies /api -> 127.0.0.1:8000)
npm run dev
```

Open `http://localhost:3000` in your browser.

### 4. Run Automated End-to-End Tests

```bash
PYTHONPATH=. python3 -m unittest discover -s tests -v
```
