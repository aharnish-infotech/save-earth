# [Feature] Report Templates — Map to Offices at Any Level, Bank Logo from Bank Master, Branding & Format Settings

**Labels:** `feature`, `backend`, `database`, `api`, `report-engine`
**Priority:** High
**Affects:** Banks master, Report Templates (list / new / edit / view), PDF report generator

---

## Background

We audit branches of many banks (SBI, Canara, BoM, PSB, UBI, …) and every bank — sometimes every circle within a bank — wants the printed report a little differently. The six sample reports (SBI Mumbai, SBI other LHO, Canara Itarsi, BoM, PSB, UBI) differ in:

| Difference | Examples from samples |
|---|---|
| Logo placement | Bank logo on cover (SBI, Canara, BoM); bank logo top-right on **every page** (UBI) |
| Title | "Electrical Audit Report" / "Electrical Safety Audit Report" / "Electrical Safety and Energy Audit Report" |
| Year | 2025-26 (SBI, financial year) vs 2025 (Canara, calendar year) |
| Cover lines | RBO / AO / LHO (SBI), Region + Circle (Canara), Zone (BoM, PSB) |
| Declaration page | Work order no. + date + issuing office (e.g. `COBH:EFRA:556:2024 dated 07-08-2024, P&E Section, Canara Bank Circle Office Bhopal`) |
| Checklist | YES / NO, Yes / No, Complied; remarks heading "Remarks" vs "Rectification Recommended" |
| Annexures | Annexure I/II (SBI), Annexure-A (PSB), numbered sections (BoM), none (Canara) |
| Footer | "Classification: Public" + "Page 1 of 7" (UBI) |
| Normal ranges | SBI Mumbai prints 415–440 V phase-to-phase; other LHO prints 380–420 V |
| Extra sections | Canara: load analysis, earthing, lux levels, risk score, thermal images. SBI Mumbai: HT/substation annexure (HT branches only) |

Goal: **any of these changes is made in the Report Template screen — never in code.**

The UI is built and merged. This issue covers the backend, persistence and the report engine.

---

## What is already done in the UI

1. **Bank Master (`/banks`)** — new fields: Short Name, Brand Colour, **Bank Logo** upload (PNG/JPG/SVG/WEBP, max 512 KB, preview, replace, remove). "Logo Missing" stat and per-row warning. Shared store: `lib/data/banks.ts` (`useBankMaster`) + `components/banks/BankLogo.tsx`.
2. **Report Template wizard (`/report-template/new`)** — 3 steps:
   - **Bank & Offices** — bank picker reads Bank Master (with logos); **Mapped Offices**: one searchable multi-select dropdown listing the bank's offices at **every hierarchy level** (HO, LHO/Zone, AO/Circle, RBO/Region, Branch), grouped by level. "Select all" at the top; every selection shows as a removable capsule (code — name ×) above the search box, plus "Clear all". Offices already used by another Active template are flagged.
   - **Branding & Format** — all settings in the table above, with a live cover preview. Bank logo is read-only here ("Change in Bank Master").
   - **Report Blocks** — drag to reorder, show/hide, **rename heading per bank**, **"Print when" condition** per block, annexure numbering applied automatically.
   - **Page layout per block** — `Continue` / `New page` / `Full page`, Portrait / Landscape, and for image blocks: images per page (1 = full page, 2, 4, 6), fit vs fill, captions on/off. A **Page Map** previews which sections start a page, share a page or take a full page. Defaults follow the samples: cover, declaration letter, electricity bills, branch layout and SLD (landscape) are full pages.
3. **Edit (`/report-template/[id]`)** — same three areas as tabs.
4. **List / View** — show bank logo and mapped offices ("LHO Ahmedabad, LHO Bhopal +1 more").
5. **Printed report (`/report/[id]`)** — cover logo now comes from Bank Master (falls back to a short-name tile).
6. **Report formats** — 7 starting formats (Standard, SBI LHO, SBI Mumbai, Canara, BoM, PSB, UBI) derived page-by-page from the samples (`_shared/formats.ts`, analysis in `REPORT_FORMAT_ANALYSIS.md`). Step 1 has a "Start from report format" picker; the template stores `formatId` it was based on.
7. **Section catalogue** — 32 sections (`DEFAULT_BLOCKS`), incl. risk summary sheet, supply details, protective devices, performance, power factor, other risks, AC details, asset & AMC register.
8. **Keep together** per section (`page.keepTogether` → `break-inside: avoid`) and **section numbering** setting (`numberSections` → "1. General Information").

All domain types live in `app/(main)/report-template/_shared/model.ts` — use them as the API contract.

---

## Business rules

### Mapped offices
- A template is mapped to **one or more org units of its bank, at any level** — HO, LHO/Zone, AO/Circle, RBO/Region or an individual Branch. Levels come from the bank's hierarchy config.
- Mapping an office covers **every branch under it**. Mapping HO = the whole bank, including offices added later.
- **Resolution when generating a report** (`resolveTemplate()` in `model.ts` — port to the service layer): walk up from the branch — Branch → RBO → AO → LHO → HO — and use the first **Active** template mapped to that unit. The most specific mapping wins, e.g. a template mapped to RBO-1 Bhopal overrides one mapped to LHO Bhopal, which overrides one mapped to HO. No match → error "No active report template for {bank} / {branch}".
- **Conflicts** (`findScopeConflicts()`): the same office may be mapped in only one Active template of a bank (409). Parent/child overlap is allowed — that is how overrides work. Drafts may overlap. Check on create, update and on status change to Active.

### Logo
- Single source: `banks.logo_key`. Templates and reports never store their own copy.
- Report generation resolves a presigned URL at render time. If missing, render the short-name tile in brand colour (same as UI fallback) — do not fail the report.

### Versioning
- Editing an Active template creates a new version (`v2.1 → v2.2`). Each generated report stores the `report_template_version_id` it used, so reprints of old audits look exactly as delivered.

---

## Database (PostgreSQL / Prisma)

```prisma
model Bank {
  // existing fields …
  shortName   String   @map("short_name")  @db.VarChar(10)
  brandColor  String   @map("brand_color") @db.Char(7)
  logoKey     String?  @map("logo_key")            // S3 / MinIO object key
}

model ReportTemplate {
  id            String           @id @default(uuid())
  displayId     String           @unique             // "RT-001"
  bankId        String           @map("bank_id")
  name          String           @db.VarChar(120)
  description   String?          @db.VarChar(500)
  status        TemplateStatus   @default(DRAFT)
  currentVersionId String?       @map("current_version_id")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt      @map("updated_at")
  deletedAt     DateTime?                @map("deleted_at")

  bank     Bank                    @relation(fields: [bankId], references: [id])
  units    ReportTemplateUnit[]
  versions ReportTemplateVersion[]

  @@index([bankId, status])
  @@map("report_templates")
}

model ReportTemplateUnit {            // mapped offices — any hierarchy level
  templateId String @map("template_id")
  orgUnitId  String @map("org_unit_id")   // HO / LHO / AO / RBO / Branch row in org_units
  workOrderRefNo   String?   @map("work_order_ref_no")
  workOrderDate    DateTime? @map("work_order_date") @db.Date
  workOrderIssuedBy String?  @map("work_order_issued_by")

  template ReportTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade)
  @@id([templateId, orgUnitId])
  @@index([orgUnitId])
  @@map("report_template_units")
}

model ReportTemplateVersion {
  id         String   @id @default(uuid())
  templateId String   @map("template_id")
  version    String                          // "v2.2"
  settings   Json                            // ReportFormatSettings
  blocks     Json                            // ReportBlock[] (order = array order)
  createdBy  String   @map("created_by")
  createdAt  DateTime @default(now()) @map("created_at")

  template ReportTemplate @relation(fields: [templateId], references: [id])
  @@unique([templateId, version])
  @@map("report_template_versions")
}
```

Why JSON for `settings` / `blocks`: they are always read and written as a whole, versioned as a snapshot, and new bank requirements add keys without migrations. Validate with Zod on write.

**Uniqueness guard:** "one office → one Active template per bank" spans two tables, so enforce it in `ReportTemplateService` inside the same transaction that writes `report_template_units` (lock the bank's Active templates with `SELECT … FOR UPDATE`).

---

## API (v1)

| Method | Endpoint | Notes |
|---|---|---|
| `POST` | `/api/v1/banks/:id/logo` | multipart, validate type + 512 KB, store key, return presigned URL |
| `DELETE` | `/api/v1/banks/:id/logo` | |
| `GET` | `/api/v1/banks` | include `shortName`, `brandColor`, `logoUrl` (presigned) |
| `GET` | `/api/v1/report-templates?bankId=&status=` | paginated; include `scope` and resolved bank |
| `GET` | `/api/v1/report-templates/:id` | current version `settings` + `blocks` |
| `POST` | `/api/v1/report-templates` | body below |
| `PATCH` | `/api/v1/report-templates/:id` | new version when blocks/settings change |
| `GET` | `/api/v1/report-templates/resolve?branchId=` | returns template used for that branch (for preview & generation) |
| `GET` | `/api/v1/report-templates/conflicts?bankId=&unitIds=` | powers the "already mapped" warning |
| `GET` | `/api/v1/banks/:id/org-units?search=` | all levels, grouped by level order — powers the dropdown |

**Create body**

```json
{
  "bankId": "uuid",
  "name": "SBI Standard Branch Report",
  "description": "…",
  "status": "ACTIVE",
  "unitCodes": ["LHO-AHM", "LHO-BHO", "RBO-BHO1"],
  "settings": { "bankLogoOnCover": true, "bankLogoInHeader": false, "reportTitle": "Electrical Audit Report", "yearFormat": "FY", "…": "see ReportFormatSettings" },
  "blocks": [ { "id": "cover", "customTitle": null, "condition": "ALWAYS", "visible": true, "items": [ { "id": "c1", "visible": true } ] } ]
}
```

Errors: `409` office already mapped (return conflicting template ids and unit codes), `422` validation (no office selected, unit not belonging to this bank, title > 80 chars, invalid range numbers).

---

## Page layout rules

Each block carries `page: BlockPageLayout` (saved inside `blocks` JSON):

| Field | Values | Meaning |
|---|---|---|
| `pageBreak` | `FLOW` | Continues on the current page after the previous section |
| | `NEW_PAGE` | Starts on a fresh page; following `FLOW` sections may share its last page |
| | `FULL_PAGE` | Own page(s) only — next section always starts on a fresh page |
| `orientation` | `PORTRAIT` / `LANDSCAPE` | Landscape always starts a new page (cannot share with portrait) |
| `imagesPerPage` | `1, 2, 4, 6` | Image blocks only. `1` = each image fills a page (electricity bill, layout, SLD) |
| `imageFit` | `FIT` / `FILL` | `FIT` keeps the whole document visible (bills, SLD); `FILL` crops photos to the cell |
| `showCaption` | boolean | Print the image title under each image |
| `keepTogether` | boolean | Never split the section across pages — move it to the next page if it does not fit (`break-inside: avoid`). Long sections leave this off and repeat table headers |

Renderer contract — `blockPageStyle()` in `model.ts` returns the print CSS for each block wrapper:

```css
.block[data-break="NEW_PAGE"]  { break-before: page; }
.block[data-break="FULL_PAGE"] { break-before: page; break-after: page; }
@page landscape { size: A4 landscape; }
.block[data-orientation="LANDSCAPE"] { page: landscape; }
.image-grid--1 img { width: 100%; height: calc(297mm - header - footer); object-fit: contain; }  /* one image per page */
```

- Image grids paginate themselves: `ceil(images / imagesPerPage)` pages, header/footer repeated on each.
- A `FULL_PAGE` block whose content is longer than a page continues onto more pages, but nothing else shares them.
- Hidden blocks and blocks whose "Print when" condition is not met are skipped **before** pagination, so they never leave blank pages.

## Report engine changes

1. Resolve template with the rule above; load its **version** snapshot.
2. Cover: bank logo (if `bankLogoOnCover`), `reportTitle`, year as `2025-26` or `2025`, risk level, controlling-office lines from `coverHierarchy`.
3. Every page: bank logo in header if `bankLogoInHeader`; company letterhead / seal toggles; footer text; page numbers.
4. Declaration page: work order from the matched office row (`report_template_units`) if present, else template default.
5. Blocks in saved order; skip hidden blocks and blocks whose `condition` is not met:
   `HT_ONLY / LT_ONLY` (branch HT/LT), `HAS_ATM`, `HAS_DG`, `HAS_RECOMMENDATIONS` (Step 15 visible items), `HAS_THERMO` (Step 15 images).
6. Headings: `customTitle ?? title`, annexure prefix per `annexureNumbering`, counted over visible annexure blocks only (`printedBlockTitles()`).
7. Checklist answers rendered per `answerStyle`; remarks column heading from `remarksHeading`.
8. "Normal Range" columns and OK / Not OK remarks use `parameterRanges`.

---

## Report formats

`ReportFormat` (`formats.ts`) = ordered `sections[]` (`id`, bank heading, annexure flag, condition, page overrides) + partial `settings`. Creating a template copies the format once (`blocksForFormat`, `settingsForFormat`); unlisted catalogue sections are kept hidden so users can switch them on. Persist formats in a `report_formats` table (JSON `sections`, `settings`) so new bank formats can be added without a deploy; store `base_format_id` on `report_templates`.

## Acceptance criteria

- [ ] Bank logo uploaded once in Banks appears in Report Template picker, template list/view/edit and the printed report cover/header
- [ ] Bank without logo prints the short-name tile; report generation does not fail
- [ ] Dropdown lists the bank's offices at every level (HO → Branch), grouped by level, searchable
- [ ] "Select all" selects every listed (or every matching) office; each shows as a capsule that can be removed individually; "Clear all" works
- [ ] Mapping an office applies the template to every branch under it, including branches added later
- [ ] Most specific mapping wins (Branch → RBO → AO → LHO → HO)
- [ ] Same office in two Active templates of a bank is rejected (409)
- [ ] All Branding & Format settings are persisted and honoured by the PDF
- [ ] Block rename, order, visibility and "Print when" conditions are honoured by the PDF
- [ ] Full page / New page / Continue, orientation, images per page, fit and captions are honoured by the PDF
- [ ] Electricity bill, declaration letter, cover, branch layout and SLD print on their own pages by default
- [ ] Skipped (hidden / condition not met) blocks never produce blank pages
- [ ] Each of the 7 formats reproduces its sample's section order, headings and page breaks (compare with REPORT_FORMAT_ANALYSIS.md §1)
- [ ] "Keep together" sections never split; long tables repeat their header row on continuation pages
- [ ] Section numbering prints "1. …, 2. …" when enabled, skipping cover, declaration and attachments
- [ ] Editing an Active template creates a new version; old reports reprint with their original version
- [ ] Work order per circle overrides the template default on the declaration page
- [ ] `npx tsc --noEmit` passes

---

## Files

| File | Status |
|---|---|
| `lib/data/banks.ts`, `components/banks/BankLogo.tsx` | ✅ UI — replace localStorage with API |
| `lib/data/org-units.ts` | ✅ UI — replace seed with `GET /banks/:id/org-units` |
| `app/(main)/banks/page.tsx` | ✅ UI — wire logo upload endpoint |
| `app/(main)/report-template/_shared/*` | ✅ UI — model, office multi-select, format form, block builder |
| `app/(main)/report-template/{page,new,[id],[id]/view}` | ✅ UI — replace `SEED_TEMPLATES` with TanStack Query |
| `app/report/[id]/page.tsx` | ✅ cover logo — apply remaining settings in report engine |
| `prisma/schema.prisma` + migration | ⬜ |
| `app/api/v1/banks/[id]/logo/route.ts` | ⬜ |
| `app/api/v1/report-templates/**` | ⬜ |
| `modules/report-templates/{service,repository,dto,validation}.ts` | ⬜ |
| Report generator | ⬜ |

Supersedes the single-`circle` field in `GITHUB_ISSUE_report_template_auto_creation.md` — the auto-created template should copy the audit template's mapped offices.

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
