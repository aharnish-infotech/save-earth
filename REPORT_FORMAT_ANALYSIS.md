# Report Format Analysis — Six Bank Sample Reports

Page-by-page study of the handmade sample reports, used to build the section catalogue, page-layout defaults and per-bank formats in `app/(main)/report-template/_shared/` (`model.ts`, `formats.ts`).

Legend — **FULL** = section alone on its page(s) · **NEW** = starts a new page, others may follow · **FLOW** = continues on the same page · ⟷ = landscape

---

## 1. Page-by-page breakdown

### SBI — Other LHO format (CCG RO Gujarat · 10 pages)
| Page | Content | Layout |
|---|---|---|
| 1 | Cover — SBI logo, title, FY 2025-26, branch / code / address, auditor block | FULL |
| 2 | Branch Declaration / Attendance letter (work order, signatures, seal) | FULL |
| 3–5 | Annexure-I "Format for Electrical Safety Audit" → checklist Q1–25 (YES/NO + Remarks) | NEW → FLOW |
| 5 | Details of UPS & Batteries, UPS parameters | FLOW |
| 6 | Meter details, electrical parameters, DG set | NEW → FLOW |
| 7 | Branch load sheet | NEW |
| 8–9 | Overview of observations in photographic form (Low / Medium / High risk + photos), signatures | NEW, 2 images/row |
| 10 | SLD layout with legend | FULL ⟷ |

### SBI — Mumbai Metro format (10 pages)
| Page | Content | Layout |
|---|---|---|
| 1 | "Electrical Safety Audit Report" risk summary sheet (risk category, UPS, wiring, AC, DG, earthing, load, PF, irregularity, attachments) | FULL |
| 2–4 | Annexure-I Proforma → checklist Q1–22 | NEW → FLOW |
| 5 | Summary of Observations + list of attachments (SLD, layout, photos, 3-month bills, age of AC / works) | NEW |
| 6 | Connected electrical load sheet | NEW |
| 7 | UPS / AC / DG / LED asset & AMC tables | NEW |
| 8 | Measured values at EB meter / main panel / AC panel + certificate & signatures | NEW → FLOW |
| 9–10 | Annexure-II — HT connection / substation (only buildings with own HT) | NEW, conditional |
| attach. | SLD, branch layout, irregular photos, three months' bills | FULL each |

### Canara Bank (Itarsi · 14 pages)
| Page | Content | Layout |
|---|---|---|
| 1 | Cover — Canara logo, branch, risk level, region, circle | FULL |
| 2 | Branch Declaration letter | FULL |
| 3–9 | Branch/office overview → load analysis → particulars (Proper/Not, Rectification) → meter, AC, DG, technical score chart, earthing, UPS → lux, risk rating, load details → thermal images (2) | NEW → one long FLOW |
| 10 | Photographs of main panels, UPS room, wiring | NEW, ~6 photos |
| 11–12 | Special observations & tentative estimated cost of compliance work | NEW |
| 13 | SLD image | FULL (portrait) |
| 14 | Branch layout | FULL |

### Bank of Maharashtra (Indirapuram · 12 pages)
| Page | Content | Layout |
|---|---|---|
| 1 | Cover | FULL |
| 2 | Branch Declaration letter | FULL |
| 3–7 | Numbered sections 1–12: general info, last audit, supply, earthing, protective devices, lighting, performance, heating, power factor, other risks, summary, equipment details | NEW → FLOW, numbered |
| 8 | Photographs of panels, UPS room, wiring | NEW, 4 photos |
| 9 | Thermography report — one thermal image with details | NEW, 1 image/page |
| 10 | General suggestions to be followed | FULL |
| 11 | Summary (observations / recommendations) | NEW |
| 12 | SLD | FULL ⟷ |

### Punjab & Sind Bank (Zonal Office · 16 pages)
| Page | Content | Layout |
|---|---|---|
| 1 | Cover | FULL |
| 2 | Branch Declaration letter | FULL |
| 3–7 | Annexure-A general information → supply → equipment → other equipment → DG / UPS → other electrical risk | NEW → FLOW |
| 8–9 | Photographs of panels, UPS room, wiring, branch picture | NEW, 4 per page |
| 10 | Electricity bill — proof of sanctioned load | FULL, 1 image |
| 11–14 | Thermography report — **one image per page** | NEW, 1 image/page |
| 15 | General suggestions + special observations & tentative BOQ | NEW → FLOW |
| 16 | Macro SLD layout | FULL ⟷ |

### Union Bank of India (7 pages)
| Page | Content | Layout |
|---|---|---|
| 1–3 | Header table (region, branch, address…) + checklist Q1–40 (Yes / No + Remarks/Defects/Observations) | FLOW |
| 4 | Meter & distribution panel readings, UPS details | NEW → FLOW |
| 5 | Load sheet | NEW |
| 6 | Macro SLD layout | FULL (portrait) |
| 7 | Observations summary + consultant & branch signatures | NEW |
| all | UBI logo top-right on every page, "Classification: Public", "Page x of 7" | header/footer |

---

## 2. Cross-bank section matrix

| Section | SBI LHO | SBI Mumbai | Canara | BoM | PSB | UBI | **Default** |
|---|---|---|---|---|---|---|---|
| Cover | FULL | — | FULL | FULL | FULL | — | **FULL** |
| Declaration / attendance letter | FULL | — | FULL | FULL | FULL | — | **FULL** |
| Risk summary sheet | — | FULL | — | — | — | — | **FULL** (off) |
| General information / overview | — | — | NEW | NEW | NEW | FLOW | **NEW**, keep together |
| Supply details / load analysis | — | — | FLOW | FLOW | FLOW | — | FLOW, keep together |
| Proforma (Annexure I / A) | NEW | NEW | — | — | NEW | — | **NEW** |
| Checklist | FLOW | FLOW | FLOW | — | — | FLOW | FLOW, may split |
| HT / substation annexure | — | NEW, HT only | — | — | — | — | **NEW**, HT only |
| Protective devices, performance, PF, other risks | — | — | — | FLOW | FLOW | — | FLOW, keep together |
| UPS, meter, earthing, AC, DG, lux, score | FLOW | NEW | FLOW | FLOW | FLOW | FLOW | FLOW, keep together |
| Asset & AMC register | — | NEW | — | — | — | — | NEW (off) |
| Load sheet | NEW | NEW | FLOW | FLOW | FLOW | NEW | **NEW**, may split |
| Photographic observations (risk-wise) | NEW, 2/row | NEW | — | — | — | — | NEW, 2 per page |
| Site photographs | — | attach. | NEW, 6 | NEW, 4 | NEW, 4 | — | NEW, 4 per page |
| Thermography | — | — | FLOW, 2 | NEW, 1/page | NEW, 1/page | — | **NEW, 1 per page** |
| Observations & recommendations | in photos | NEW | NEW | NEW | FLOW | NEW | **NEW** |
| General suggestions | — | — | — | FULL | NEW | — | FULL (off) |
| Electricity bill | — | FULL | — | — | FULL | — | **FULL, 1 per page, fit** |
| Branch layout | — | FULL | FULL | — | — | — | **FULL** |
| SLD | FULL ⟷ | FULL | FULL | FULL ⟷ | FULL ⟷ | FULL | **FULL, landscape** |
| Certificate & signatures | in photos | FLOW | — | — | — | FLOW | FLOW, keep together |

---

## 3. Rules derived

1. **Always full page:** cover, declaration letter, risk summary sheet, electricity bills, branch layout, SLD. Nothing else may share these pages.
2. **Always start a new page:** load sheet(s) and the observations table (client feedback W66). Everything else continues on the same page (W51) — the samples' extra breaks are kept only in the bank-specific formats.
3. **Flow:** checklist after proforma; technical tables (UPS, meter, earthing, AC, DG, lux, score) one after another.
4. **Keep together:** short tables must not split across pages — they move to the next page instead. Long sections (checklist, load sheet, recommendations) may split; table headers repeat on the next page.
5. **Images:** bills, layout and SLD are 1 per page and *fit* (whole document visible). Thermal images are 1 per page with location / temperature details (BoM, PSB) or 2 per page (Canara). Site photos 4–6 per page, *fill*.
6. **Landscape** only for SLD (SBI LHO, BoM, PSB). Canara and UBI print it portrait — the setting is per template.
7. **Numbering differs:** Annexure I/II (SBI), Annexure-A (PSB), numbered sections 1–12 (BoM), none (Canara, UBI).
8. **Conditional sections:** HT annexure (HT branches only), ATM checklist, DG, thermography, recommendations — skipped before pagination so they never leave a blank page.

---

## 4. What the system now provides

| Capability | Where |
|---|---|
| 33-section catalogue covering every section in all six samples (+ ATM load sheet, W66) | `DEFAULT_BLOCKS` in `model.ts` |
| Page defaults from section 2 above | `PAGE_DEFAULTS` in `model.ts` |
| 7 starting formats — Standard, SBI LHO, SBI Mumbai, Canara, BoM, PSB, UBI — with each bank's order, headings, numbering, page layout and settings | `REPORT_FORMATS` in `formats.ts` |
| ~~"Start from report format" picker~~ — **removed** (product decision): new templates start from the standard defaults; the formats remain only as a configuration guide | — |
| Per-section: Continue / New page / Full page, orientation, images per page, fit, captions, **keep together** | Report Blocks step → expand a section |
| Annexure numbering + **section numbering (1, 2, 3…)** | Branding & Format → Checklist Presentation |
| Page Map preview of the resulting pages | Report Blocks step |

New sections added from this analysis: Branch Risk Summary Sheet, Electricity Supply Details, Protective & Switching Devices, Performance Assessment, Power Factor & Harmonics, Other Electrical Risks, Air Conditioner Details, Asset & AMC Register.

---

## Client report feedback applied (Web App Issues W47–W73)

These override the sample-report defaults wherever they conflict.

| Issue | Change | Where in the code |
|---|---|---|
| W47 | Finalised PDF file name `BANK_CODE_BRNAME.pdf` (bank short name, last 6 of IFSC, branch name) | `generateReportFileName()` in `lib/constants/report.ts`; report page `<title>` |
| W48 | Long IFSC addresses wrap on the cover (`overflow-wrap:anywhere`) | report cover CSS |
| W49 / W64 | Company phone `0755 - 4206768` (no mobile), email `esa@savearthenergy.com`; audited-by block anchored to cover bottom; Save Earth logo 40% larger | `COMPANY_INFO`; report cover |
| W50 | Normal ranges: phase-phase **360–480 V**, phase-neutral **200–260 V** (remarks use the same thresholds) | `DEFAULT_PARAMETER_RANGES`; report tables |
| W51 | No forced page breaks between sections — default placement is *Continue* | `PAGE_DEFAULTS` |
| W52 | "Captured Equipment & Maintenance Details" and "RCCB I/P O/P Ratings" pages never printed | `EXCLUDED_FROM_PDF` (shown in block builder) |
| W53 | Handwritten remark photo never printed (Step 15 reference only) | `EXCLUDED_FROM_PDF`; Step 15 panel note |
| W54 / W63 | Observations table filled from recommendations grouped LOW / MEDIUM / HIGH, using **recommendation text**, not question text | `recommendations` block; report page |
| W55 | Electricity bills: full page, one per page, full width, no crop | `ebill` page defaults |
| W56 | One combined seal + signature image on attendance page and certificate | block items; report certificate (asset to be supplied) |
| W57 | "NA" in empty photo slots of Other Sample Images | `naWhenMissing` page option (default on for `samplepics`) |
| W58 | Risk label colours LOW black / MEDIUM orange / HIGH red | `RISK_COLOURS` |
| W59 / W61 | Observations table: `BRANCH STATUS` (no "TICKMARK", no checkboxes), observation text black, **TENTATIVE COST** column replaces PHOTOGRAPHS | report page; `photos` block off by default |
| W60 | **Certified Auditor** always the last section | `certificate` block `pinned: "LAST"`, `enforcePinned()`; lock icon in builder |
| W62 / W65 | Auto-recommendations evaluated at print time and merged into the observations table | renderer rule (backend) |
| W66 | Branch load sheet and ATM load sheet start on a new page; observations table starts on a fresh page | `loadsheet`, `atmLoadsheet`, `recommendations` = New page |
| W70 | Only LOW / MEDIUM / HIGH — no CRITICAL | Step 15 dropdown, `RISK_LEVELS`, STEP_15 brief |
| W72 | Step 14: rotate left / right for attendance sheet, handwritten note, branch layout | `/audit-form-edit` Step 14 |
| W73 | Step 15 right panel shows **both** Handwritten Remark and Branch Layout / SLD | `/audit-form-edit` Step 15 |
