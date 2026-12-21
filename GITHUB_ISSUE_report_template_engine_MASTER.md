# [Epic] Report Template Engine — Full Implementation (DB · API · Services · PDF Renderer)

**Labels:** `epic` `feature` `backend` `database` `api` `report-engine` `pdf` `super-admin`
**Priority:** P0 — every finalised report depends on this
**Type:** Backend + renderer implementation of an already-built UI
**Supersedes / consolidates:** `GITHUB_ISSUE_report_template_scope_branding.md`, W11 (Report Template module), the page-layout parts of W51–W66
**Related:** W5 (2-layer status safety), W47–W73 (report fixes), W62/W65 (auto-recommendations), W67 (Step 15 backend), `GITHUB_ISSUE_report_template_auto_creation.md`

---

## 0. TL;DR

The **Report Template** screens are fully built in the web app and run on local seed data. This epic turns them into a real feature:

1. Store templates, their mapped offices, format settings and sections in PostgreSQL (versioned).
2. Expose them through a REST API (`/api/v1/...`) restricted to **Super Admin**.
3. Make the **PDF renderer** read the template that applies to an audit's branch and print the report exactly as configured — section order, headings, visibility, conditions, page breaks, images per page, logos, numbering, normal ranges.

> **Do not redesign any screen.** All UI, types and helper logic already exist in `app/(main)/report-template/_shared/`. Port the logic to the service layer and replace seed data with API calls. The TypeScript types in `model.ts` **are the API contract**.

---

## 1. Why this matters

We audit branches of many banks (SBI, Canara, BoM, PSB, UBI, BoB, UCO, PNB…). Each bank — and sometimes each LHO / Zone within a bank — wants the printed report differently: different title, year format, logo placement, annexure numbering, headings, extra sections, page breaks, voltage ranges.

Today every change is a code change. After this epic, **every report change is made by a Super Admin in the Report Template screen — never in code.**

The design was derived from a page-by-page study of six real bank reports (`REPORT_FORMAT_ANALYSIS.md`) and the client's report feedback W47–W73.

---

## 2. What is already built (UI — do not change)

| Route | Purpose |
|---|---|
| `/report-template` | List — grouped by bank, bank logo, mapped offices, status, search & filter, grid / list view |
| `/report-template/new` | 3-step wizard: **Bank & Offices** → **Branding & Format** → **Report Blocks** |
| `/report-template/[id]` | Edit — tabs: Offices & Details · Branding & Format · Report Blocks |
| `/report-template/[id]/view` | Read-only view of the printed section order |
| `/banks` | Bank Master — **logo upload**, short name, brand colour |
| `/report/[id]` | Report preview / print page (uses bank logo, file name, observations table rules) |

| File | Contains |
|---|---|
| `app/(main)/report-template/_shared/model.ts` | All types, 33-section catalogue `DEFAULT_BLOCKS`, `DEFAULT_SETTINGS`, `PAGE_DEFAULTS`, `EXCLUDED_FROM_PDF`, `resolveTemplate()`, `findScopeConflicts()`, `printedBlockTitles()`, `blockPageStyle()`, `planPages()`, `enforcePinned()` |
| `_shared/formats.ts` | **Prototype seed only** — gives the demo templates (RT-001…) realistic saved layouts. Not a product feature; do not port. |
| `_shared/OrgUnitMultiSelect.tsx` | Mapped-offices dropdown (all hierarchy levels, Select all, capsules) |
| `_shared/FormatSettingsForm.tsx` | Branding & Format form + live cover preview |
| `_shared/BlockBuilder.tsx`, `PageLayoutPanel.tsx`, `PageMap.tsx` | Section builder, page settings, page map |
| `_shared/BankPicker.tsx`, `useTemplates.ts` | Bank selection, template list joined with Bank Master |
| `lib/data/banks.ts`, `components/banks/BankLogo.tsx` | Bank Master store + logo component (localStorage stand-in) |
| `lib/data/org-units.ts` | Org units of every level (seed stand-in for `org_units`) |
| `lib/constants/report.ts` | `COMPANY_INFO`, `RISK_LEVELS`, `RISK_COLOURS`, `generateReportFileName()` |

Seed arrays to replace with API data: `SEED_TEMPLATES`, `DEFAULT_BANKS`, org-unit `SEEDS`. `formats.ts` is demo data only and can be deleted once real templates load from the API.

---

## 3. Glossary

| Term | Meaning |
|---|---|
| **Report Template** | Bank + mapped offices + format settings + ordered sections. Versioned. |
| **Mapped office (unit)** | An org unit of the bank at **any** level — HO, LHO/Zone, AO/Circle, RBO/Region, Branch. Mapping covers every branch under it. |
| **Section (block)** | One part of the printed report (Cover, Checklist, Load Sheet…). 33 exist in the catalogue. |
| **Item** | A field / question / column inside a section that can be shown or hidden. |
| **Settings** | Branding & formatting: logos, title, year, numbering, answer style, footer, normal ranges, work order. |
| **Page layout** | Per section: Continue / New page / Full page, orientation, images per page, fit, captions, keep together, "NA" for missing photos. |
| **Version** | Immutable snapshot of settings + sections. Every generated report stores the version it used. |

---

## 4. Access control

| Action | Super Admin | Admin | Coordinator | Auditor |
|---|---|---|---|---|
| See "Report Template" menu, list, view | ✅ | ❌ | ❌ | ❌ |
| Create / edit / duplicate template | ✅ | ❌ | ❌ | ❌ |
| Change status (Active / Draft / Archived) | ✅ with 2-layer confirmation (W5) | ❌ | ❌ | ❌ |
| Upload / replace bank logo (`/banks`) | ✅ | ✅ | ❌ | ❌ |
| Generate a report (uses resolved template) | ✅ | ✅ | ✅ | ❌ |

- Enforce in **middleware + service layer** (not only by hiding the menu). Non-Super-Admin calls to `/api/v1/report-templates/**` write routes return `403`.
- 2-layer safety on status change (W5, same as Bank/Org): Step 1 dialog "Are you sure you want to change the status of this template?" Yes / No → Step 2 "Type INACTIVE to confirm" (button disabled until it matches). Applies to Active → Draft and Active → Archived. The API also checks `confirmText === "INACTIVE"`.

---

## 5. Concept model

```
Bank (logo, short name, brand colour)
 └── Report Template  ── status: DRAFT | ACTIVE | ARCHIVED
      ├── Mapped offices  (org units, any level, many)  [+ optional per-office work order]
      └── Versions (immutable)
           ├── settings  : ReportFormatSettings (JSON)
           └── blocks    : ReportBlock[]         (JSON, array order = print order)

Audit ──► Generated Report ──► report_template_version_id  (frozen for reprints)
```

**Bank logo** is stored once on the bank (`banks.logo_key`). Templates and reports never store their own copy.

---

## 6. User flows

### 6.1 Create template (`/report-template/new`)
1. **Bank & Offices**
   - Pick a bank (only Active banks; logo shown from Bank Master).
   - **No starting-format picker** (product decision): every new template starts fresh from the standard defaults — `DEFAULT_SETTINGS` + the full section catalogue `DEFAULT_BLOCKS` in catalogue order.
   - **Mapped Offices** — one searchable dropdown listing the bank's units at every level:
     - **Top part — available offices** (not mapped in any other Active or Draft template), grouped by level, selectable. "Select all" selects every available office (or every available match of the search). Selections show as capsules with ×; "Clear all".
     - **Bottom part — "Already mapped in other templates"**: those offices are listed **locked** (not selectable) with the owning template's ID and name and an **"Open to remove"** link (new tab). To use such an office, the user first removes it from that template, then adds it here.
     - Offices of **Archived** templates are free again and appear in the available part.
   - Name (required, ≤120), description (≤500), Save as Draft / Active.
2. **Branding & Format** — all settings in §8.2, with live cover preview. Bank logo is read-only here ("Change in Bank Master").
3. **Report Blocks** — reorder (drag), show/hide sections and items, rename headings, "Print when" condition, page layout per section, Page Map preview. Certified Auditor is locked last. "Never printed" list is read-only.
4. **Save** → `POST /api/v1/report-templates`. If any office is already mapped in another non-archived template (race with another user) → `409`, UI returns to step 1 with the conflict shown.

### 6.2 Edit template (`/report-template/[id]`)
Tabs: Offices & Details · Branding & Format · Report Blocks. **Update** → `PATCH`. If settings or blocks changed → **new version** (`v2.1 → v2.2`); old version stays for reprints.

### 6.2a View template — Mapped Offices panel (`/report-template/[id]/view#mapped-offices`)
- Header shows the **count** of mapped offices ("3 mapped offices · LHO Ahmedabad, LHO Bhopal +1 more"), linking to the panel.
- Panel lists every mapped office as a level-coloured capsule (`LHO-AHM — Ahmedabad ×`) plus an **Add offices** link to the edit page.
- **× removes the mapping** after a confirm dialog: *"Remove LHO Ahmedabad? Branches under this office (N) will stop using this template and fall back to a template mapped to a higher office, if any. The office becomes available for another template."* → `DELETE /api/v1/report-templates/:id/units/:orgUnitId`.
- The last remaining office cannot be removed (× disabled, tooltip "A template needs at least one office — archive the template instead"); API returns `422` for it.
- The "Open to remove" link in the New/Edit dropdown opens this panel in a new tab. After removal the office immediately shows as available in the dropdown.
- Removal does **not** create a template version (mappings are not part of the layout snapshot) but is written to the audit log.

### 6.3 Generate report
Coordinator opens Print / View Report for an audit → server resolves the template for the audit's branch (§9.1) → loads its current version → renders → page `<title>` / download file name = `BANK_CODE_BRNAME.pdf` (W47) → stores `report_template_version_id` on the generated report.

---

## 7. Database (PostgreSQL + Prisma)

All tables: UUID PKs, `created_at`, `updated_at`, `created_by`, `updated_by`, soft delete `deleted_at` where noted.

```prisma
// ── Banks: additions ──────────────────────────────────────────────────────────
model Bank {
  // existing fields …
  shortName   String   @map("short_name")  @db.VarChar(10)   // "SBI" — report headers, file name
  brandColor  String   @map("brand_color") @db.Char(7)       // "#22409a"
  logoKey     String?  @map("logo_key")                      // S3/MinIO object key
  reportTemplates ReportTemplate[]
}

// ── Templates ─────────────────────────────────────────────────────────────────
enum TemplateStatus { DRAFT ACTIVE ARCHIVED }

model ReportTemplate {
  id               String         @id @default(uuid())
  displayId        String         @unique @map("display_id")        // "RT-001"
  bankId           String         @map("bank_id")
  auditTemplateId  String?        @map("audit_template_id")         // set when auto-created
  name             String         @db.VarChar(120)
  description      String?        @db.VarChar(500)
  status           TemplateStatus @default(DRAFT)
  currentVersionId String?        @unique @map("current_version_id")
  createdBy        String         @map("created_by")
  updatedBy        String?        @map("updated_by")
  createdAt        DateTime       @default(now()) @map("created_at")
  updatedAt        DateTime       @updatedAt      @map("updated_at")
  deletedAt        DateTime?      @map("deleted_at")

  bank           Bank                    @relation(fields: [bankId], references: [id])
  units          ReportTemplateUnit[]
  versions       ReportTemplateVersion[] @relation("TemplateVersions")
  currentVersion ReportTemplateVersion?  @relation("CurrentVersion", fields: [currentVersionId], references: [id])

  @@index([bankId, status])
  @@map("report_templates")
}

model ReportTemplateUnit {               // mapped offices — any hierarchy level
  templateId        String    @map("template_id")
  orgUnitId         String    @map("org_unit_id")
  workOrderRefNo    String?   @map("work_order_ref_no")    @db.VarChar(120)
  workOrderDate     DateTime? @map("work_order_date")      @db.Date
  workOrderIssuedBy String?   @map("work_order_issued_by") @db.VarChar(160)

  template ReportTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade)
  orgUnit  OrgUnit        @relation(fields: [orgUnitId], references: [id])
  @@id([templateId, orgUnitId])
  @@index([orgUnitId])
  @@map("report_template_units")
}

model ReportTemplateVersion {           // immutable snapshot
  id         String   @id @default(uuid())
  templateId String   @map("template_id")
  version    String   @db.VarChar(12)   // "v2.2"
  settings   Json                       // ReportFormatSettings (complete, not partial)
  blocks     Json                       // ReportBlock[] — array order = print order
  createdBy  String   @map("created_by")
  createdAt  DateTime @default(now()) @map("created_at")

  template      ReportTemplate  @relation("TemplateVersions", fields: [templateId], references: [id])
  currentOf     ReportTemplate? @relation("CurrentVersion")
  @@unique([templateId, version])
  @@map("report_template_versions")
}

// ── Generated reports: addition ──────────────────────────────────────────────
model GeneratedReport {
  // existing fields …
  reportTemplateVersionId String? @map("report_template_version_id")   // which layout printed it
}
```

**Why JSON for `settings` / `blocks`:** always read and written as a whole, versioned as one snapshot, and new bank requirements add keys without a migration. Validate with Zod on every write (§8.4).

**Why `report_template_units` is a table (not JSON):** it must be queried by office (`WHERE org_unit_id IN (...)`) for resolution and conflict checks — indexed.

---

## 8. JSON contracts (copy from `model.ts`)

### 8.1 Section (block)

```ts
type BlockType      = "fixed" | "questions" | "images" | "table";
type BlockCondition = "ALWAYS" | "HT_ONLY" | "LT_ONLY" | "HAS_ATM" | "HAS_DG" | "HAS_RECOMMENDATIONS" | "HAS_THERMO";
type PageBreak      = "FLOW" | "NEW_PAGE" | "FULL_PAGE";

interface BlockPageLayout {
  pageBreak:     PageBreak;                 // FLOW = continue, NEW_PAGE, FULL_PAGE (alone on its pages)
  orientation:   "PORTRAIT" | "LANDSCAPE";
  imagesPerPage: 1 | 2 | 4 | 6;             // image sections only; 1 = full page
  imageFit:      "FIT" | "FILL";            // FIT = whole image (documents), FILL = crop (photos)
  showCaption:   boolean;
  keepTogether:  boolean;                   // never split across pages
  naWhenMissing: boolean;                   // print "NA" in an empty photo slot (W57)
}

interface BlockItem   { id: string; label: string; visible: boolean }

interface ReportBlock {
  id: string;                // catalogue id — never changes
  title: string;             // system title
  customTitle?: string;      // bank heading override (≤ 80 chars)
  isAnnexure?: boolean;      // gets "Annexure I / A / 1" prefix
  pinned?: "LAST";           // Certified Auditor
  subtitle: string; icon: string; color: string; bg: string;   // UI only
  type: BlockType;
  condition: BlockCondition;
  page: BlockPageLayout;
  visible: boolean;
  expanded: boolean;         // UI only — strip before saving
  items: BlockItem[];        // order = print order
}
```

> Store only what the renderer needs: `id, customTitle, isAnnexure, condition, page, visible, items[{id, visible}]` in that order. Titles, icons and colours come from the catalogue by `id`. This keeps snapshots small and lets us fix a typo in a system title without migrating JSON.

### 8.2 Settings

```ts
interface ReportFormatSettings {
  // Branding
  bankLogoOnCover: boolean;  bankLogoInHeader: boolean;   // header = every page (UBI)
  companyLetterhead: boolean; companySealInFooter: boolean;
  // Cover
  reportTitle: string;                      // ≤ 80
  yearFormat: "FY" | "CY";                  // 2025-26 | 2025
  showRiskLevelOnCover: boolean;
  coverHierarchy: string[];                 // "Region / RBO", "Administrative Office (AO)", "Circle / Zone / LHO", "Branch Type"
  // Declaration / work order
  workOrderEnabled: boolean;
  workOrderDefault: { refNo: string; date: string; issuedBy: string };
  workOrderByUnit: Record<string, { refNo: string; date: string; issuedBy: string }>;  // → report_template_units columns
  // Checklist
  answerStyle: "YES_NO_UPPER" | "YES_NO" | "COMPLIED";
  remarksHeading: string;                   // "Remarks" | "Rectification Recommended" | …
  annexureNumbering: "ROMAN" | "ALPHA" | "NUMERIC" | "NONE";
  numberSections: boolean;                  // "1. General Information" (BoM)
  // Page furniture
  footerText: string;                       // "Classification: Public"
  pageNumbering: "PAGE_X_OF_Y" | "X" | "NONE";
  auditorCredentials: string;               // "BEE EA-613 · Elec. Sup. No. 3096"
  // Standards
  parameterRanges: { key: string; label: string; unit: string; min: string; max: string }[];
}
```

**Defaults** (`DEFAULT_SETTINGS`): logo on cover ✓, header ✗, letterhead ✓, seal ✓, title "Electrical Audit Report", FY, risk on cover ✓, cover lines Region/RBO + Circle/Zone/LHO, work order ✓, `YES_NO_UPPER`, "Remarks", ROMAN, no section numbers, `PAGE_X_OF_Y`.

**Default normal ranges** (W50):

| key | Parameter | Min | Max |
|---|---|---|---|
| `v_pp` | Voltage — phase to phase | 360 V | 480 V |
| `v_pn` | Voltage — phase to neutral | 200 V | 260 V |
| `v_ne` | Neutral to earth | 0 V | 3 V |
| `ups_o_pn` | UPS output — phase to neutral | 210 V | 230 V |
| `freq` | Frequency | 49.5 Hz | 50.5 Hz |
| `pf` | Power factor (minimum) | 0.90 | — |
| `earth` | Earth pit resistance (max) | — | 5 Ω |

The renderer prints these in "Normal Range" columns **and** uses them for OK / OUT OF RANGE remarks.

### 8.3 Create / update payload

```json
{
  "bankId": "uuid",
  "name": "SBI Standard Branch Report",
  "description": "…",
  "status": "ACTIVE",
  "unitIds": ["uuid-LHO-AHM", "uuid-LHO-BHO", "uuid-RBO-BHO1"],
  "workOrders": { "uuid-LHO-BHO": { "refNo": "COBH:EFRA:556:2024", "date": "2024-08-07", "issuedBy": "P&E Section, Circle Office Bhopal" } },
  "settings": { "…": "ReportFormatSettings (complete)" },
  "blocks":   [ { "id": "cover", "visible": true, "condition": "ALWAYS", "page": { "pageBreak": "FULL_PAGE", "…": "…" }, "items": [ { "id": "c1", "visible": true } ] } ]
}
```

### 8.4 Zod validation (server)

- `name` 1–120, `description` ≤ 500, `reportTitle` 1–80, `customTitle` ≤ 80, `footerText` ≤ 80, `auditorCredentials` ≤ 120 — strip HTML.
- `unitIds` non-empty; every unit belongs to `bankId` → else `422`.
- `blocks`: every `id` exists in the catalogue; no duplicates; **all catalogue ids present** (hidden ones with `visible:false`) so the order is complete; `certificate` must be **last** (server re-applies `enforcePinned`).
- `page.imagesPerPage ∈ {1,2,4,6}`; `orientation`, `pageBreak`, `imageFit` enums.
- `parameterRanges[*].min/max` empty or numeric; `min ≤ max` when both set.
- Enum checks for every settings union; unknown keys rejected (`.strict()`).

---

## 9. Business rules

### 9.1 Which template prints a branch (resolution)
Port `resolveTemplate()` from `model.ts`:

```
chain = [branch, its RBO, its AO, its LHO/Zone, HO]          // ancestors, deepest first
for unit in chain:
    t = Active template of this bank whose units contain unit
    if t: return t.currentVersion
error 422 "No active report template for {bank} / {branch}"
```
- **Most specific office wins:** RBO-mapped beats LHO-mapped beats HO-mapped.
- Mapping HO = whole bank, including offices/branches added later.
- Expose as `GET /api/v1/report-templates/resolve?branchId=` (used by preview and generator).

### 9.2 One office → one template
- An office may be mapped in only **one non-archived (Active or Draft) template** of a bank. To move it, remove it from the other template first. → otherwise `409` with `{ conflicts: [{ templateId, displayId, name, unitIds }] }`.
- **Archived** templates release their offices (they stay readable for reprints).
- Un-archiving a template whose offices were re-used elsewhere → `409` listing those offices.
- Parent/child overlap **is** allowed (e.g. HO in one template, RBO-1 in another) — the more specific office wins (§9.1).
- Check on create, update and un-archive **inside the write transaction**: `SELECT … FOR UPDATE` on the bank's non-archived templates, then check `report_template_units`, then write. The UI already prevents it; this protects against two users saving at once.

### 9.3 Versioning
- Changing `settings` or `blocks` creates a new `ReportTemplateVersion` (`vMajor.Minor+1`) and points `current_version_id` to it. Name / description / status / mapped offices do not create a version.
- Versions are immutable. Every generated report stores `report_template_version_id`; **reprints use that version** so delivered reports never change.
- Show version history on the view page (later — see §17).

### 9.4 New template defaults
- A new template always starts from `DEFAULT_SETTINGS` and the complete catalogue `DEFAULT_BLOCKS` (catalogue order, default visibility, default page layout — §10). No bank-specific starting formats.
- Bank differences (SBI, Canara, BoM, PSB, UBI…) are configured by the Super Admin in steps 2–3. `REPORT_FORMAT_ANALYSIS.md` shows what each bank's report needs, as a guide.

### 9.5 Fixed rules (cannot be changed by any template)
- **Certified Auditor** (`certificate`) is always the last section (W60). Server re-sorts.
- **Never printed** (`EXCLUDED_FROM_PDF`): Handwritten Remarks photo (W53), Captured Equipment & Maintenance Details (W52), RCCB I/P O/P Ratings (W52). These have no catalogue id; the renderer must not output them.
- Only `LOW / MEDIUM / HIGH` risk levels exist (W70).

### 9.6 Status
- `DRAFT` → not used for generation. `ACTIVE` → used. `ARCHIVED` → not used, read-only, kept for reprints.
- Archiving an Active template that is the only one covering some branches: warn with the count of branches that will have no template (`GET …/impact`).

---

## 10. Section catalogue (33) — defaults

Defaults reflect the six samples **and** client feedback (W51 no forced breaks, W55, W57, W60, W66).

| # | id | Section | Type | Visible | Print when | Page | Extra |
|---|---|---|---|---|---|---|---|
| 1 | `cover` | Cover Page | fixed | Yes | Always | **Full page** | |
| 2 | `attendance` | Branch Declaration / Attendance Sheet | fixed | Yes | Always | **Full page** | combined seal+sign (W56) |
| 3 | `riskSummary` | Branch Risk Summary Sheet | fixed | No | Always | **Full page** | |
| 4 | `overview` | General Information | fixed | No | Always | Continue | keep together |
| 5 | `supply` | Electricity Supply Details | table | No | Always | Continue | keep together |
| 6 | `loadAnalysis` | Electrical Load Analysis | table | No | Always | Continue | keep together |
| 7 | `annexure1` | Electrical Safety Audit Proforma | fixed | Yes | Always | Continue | keep together; annexure |
| 8 | `annexure2` | Audit Checklist | questions | Yes | Always | Continue | items = Question Library order |
| 9 | `annexure3` | Onsite ATM Checklist | questions | Yes | Only if Onsite ATM | Continue | |
| 10 | `htAnnexure` | HT Connection / Substation Checklist | questions | Yes | Only HT branches | Continue | annexure |
| 11 | `equipment` | Protective & Switching Devices | table | No | Always | Continue | |
| 12 | `performance` | Performance Assessment | table | No | Always | Continue | |
| 13 | `powerQuality` | Power Factor & Harmonics | table | No | Always | Continue | keep together |
| 14 | `otherRisks` | Other Electrical Risks | table | No | Always | Continue | |
| 15 | `ups` | UPS Details | table | Yes | Always | Continue | keep together |
| 16 | `meter` | Meter Details & Electrical Parameters | table | Yes | Always | Continue | keep together; uses normal ranges |
| 17 | `earthing` | Earthing Details | table | No | Always | Continue | keep together |
| 18 | `ac` | Air Conditioner Details | table | No | Always | Continue | keep together |
| 19 | `dg` | DG Set Details | table | Yes | Only if DG installed | Continue | keep together |
| 20 | `assetRegister` | Asset & AMC Register | table | No | Always | Continue | |
| 21 | `lux` | Lux Levels | table | No | Always | Continue | keep together |
| 22 | `riskScore` | Risk Rating & Technical Score | table | No | Always | Continue | keep together |
| 23 | `loadsheet` | Branch Load Sheet | table | Yes | Always | **New page** (W66) | may split |
| 24 | `atmLoadsheet` | ATM Load Sheet | table | Yes | Only if Onsite ATM | **New page** (W66) | |
| 25 | `photos` | Irregularity Photographs | images | No | Always | Continue | 2/page, fill |
| 26 | `samplepics` | Other Sample Images | images | Yes | Always | Continue | 4/page, fill, **"NA" if missing** (W57) |
| 27 | `thermo` | Thermography Report | images | Yes | Only if thermal images | Continue | 1/page, fit, caption |
| 28 | `recommendations` | Overview of Audit Observations and Proposed Rectification Works | table | Yes | Always | **New page** (W66) | see §11.6 |
| 29 | `suggestions` | General Suggestions | fixed | No | Always | **Full page** | |
| 30 | `ebill` | Electricity Bills | images | Yes | Always | **Full page** | 1/page, fit (W55) |
| 31 | `layout` | Approximate Branch Layout (Not to Scale) | images | Yes | Always | **Full page** | 1/page, fit |
| 32 | `sld` | Single Line Diagram | images | Yes | Always | **Full page** | landscape, 1/page, fit |
| 33 | `certificate` | Certified Auditor | fixed | Yes | Always | Continue | keep together; **pinned last** (W60) |

Item lists per section: see `DEFAULT_BLOCKS` in `model.ts`. For `questions` sections the items are the questions mapped in the Question Library (ordered by the template's saved order, W7/W12).

---

## 11. Report renderer contract (PDF + web report view)

The renderer must produce **identical output** for the web report view, the PDF export and the email attachment.

### 11.1 Pipeline
```
1. load audit + branch + bank (+ logo presigned URL)
2. version = resolveTemplate(bank, branch)  — or the stored version when reprinting
3. data    = load audit data, Step 15 recommendations, photos
4. autoRecs = evaluate active auto-recommendation rules NOW (W62/W65 — print-time, never stored)
5. blocks  = version.blocks
              .filter(visible)
              .filter(conditionMet(branch, data))      // skip BEFORE pagination → no blank pages
6. titles  = printedBlockTitles(blocks, settings)        // annexure prefix / section numbers
7. render each block in order with blockPageStyle(block.page)
8. header/footer on every page; page numbers computed AFTER render
9. set <title> / Content-Disposition = generateReportFileName()  (W47)
10. save GeneratedReport with report_template_version_id
```

### 11.2 Conditions
| Condition | True when |
|---|---|
| `ALWAYS` | always |
| `HT_ONLY` / `LT_ONLY` | branch connection type HT / LT |
| `HAS_ATM` | audit has an onsite ATM |
| `HAS_DG` | DG installed (not "Not Installed") |
| `HAS_RECOMMENDATIONS` | ≥ 1 visible recommendation |
| `HAS_THERMO` | ≥ 1 thermographic image (Step 15) |

### 11.3 Pagination CSS (from `blockPageStyle()`)
```css
.block[data-break="NEW_PAGE"]  { break-before: page; }
.block[data-break="FULL_PAGE"] { break-before: page; break-after: page; }
.block[data-keep="true"]       { break-inside: avoid; }
@page landscape { size: A4 landscape; }
.block[data-orientation="LANDSCAPE"] { page: landscape; }
thead { display: table-header-group; }           /* repeat table headers on continuation pages */
tr    { break-inside: avoid; }                   /* never split a row */
```
- No other forced breaks between sections (W51).
- A FULL_PAGE section longer than one page continues on more pages; nothing else shares them.
- Landscape always starts its own page.
- Use Puppeteer/Playwright `page.pdf({ preferCSSPageSize: true })`; resolve all CSS variables to hex before rendering (W8 note).

### 11.4 Images
- Grid of `imagesPerPage` per page; `ceil(n / imagesPerPage)` pages; header/footer repeated.
- `imagesPerPage = 1` → image fills printable area (`width:100%; max-height: printable height; object-fit: contain`).
- `FIT` = `object-fit: contain` (bills, layout, SLD — whole document visible). `FILL` = `cover` (photos).
- `showCaption` → title under each image. `naWhenMissing` → fixed slot without a photo prints centred "NA".
- Apply saved photo **rotation** (W72) before placing.
- Compress to ≤ 1600 px long edge, JPEG q≈80 before embedding to keep PDFs small.

### 11.5 Headings, branding, footer
- Heading = `customTitle ?? title`, prefixed per `annexureNumbering` (only visible `isAnnexure` blocks are counted) or `n. ` when `numberSections` (cover, declaration, risk summary, certificate, bills, layout, SLD are never numbered).
- Cover: bank logo (if `bankLogoOnCover`; fallback = short-name tile in brand colour), `reportTitle`, year (`2025-26` / `2025`), risk level, `coverHierarchy` lines; address wraps (W48); "Audited on {date} by:" block anchored to the bottom with Save Earth logo +40% and `COMPANY_INFO` (W49/W64).
- Header: bank logo top-right on every page if `bankLogoInHeader`; company letterhead if `companyLetterhead`.
- Footer: `footerText` left, page number per `pageNumbering`, company seal if `companySealInFooter`.
- Declaration page: work order from the matched office row in `report_template_units`, else `workOrderDefault`.

### 11.6 Observations table (`recommendations`) — W54 / W58 / W59 / W61 / W63
| Column | Content |
|---|---|
| **BRANCH STATUS** | Rows LOW RISK / MEDIUM RISK / HIGH RISK. Label coloured LOW `#000000`, MEDIUM `#FF8C00`, HIGH `#CC0000` (`RISK_COLOURS`). Sub-text black. **No "(TICKMARK)", no checkboxes.** |
| **OBSERVATIONS AND PROPOSED RECTIFICATION WORK** | Visible Step 15 recommendations (auto at print time + question-based + manual), grouped by risk. Show **recommendation text, never question text**, no Hindi question translation. Plain black. Empty level → "NA". |
| **TENTATIVE COST** | Cost per entry (`approxCost` / tentative cost). Empty → "-". **No photographs column.** |

### 11.7 Checklist answers
Render per `answerStyle` (`YES / NO`, `Yes / No`, `Complied / Not Complied`), remarks column heading = `remarksHeading`, apply the Question Library answer colour config (W8).

---

## 12. API (v1, REST, JSON, cursor pagination on lists)

| Method | Endpoint | Role | Notes |
|---|---|---|---|
| `GET` | `/api/v1/report-templates?bankId=&status=&search=&cursor=&limit=` | SA | list; includes bank (name, shortName, brandColor, logoUrl), mapped-office summary, current version |
| `GET` | `/api/v1/report-templates/:id` | SA | full: units, current version settings + blocks |
| `POST` | `/api/v1/report-templates` | SA | §8.3; `201` with `displayId`, `version: "v1.0"` |
| `PATCH` | `/api/v1/report-templates/:id` | SA | any subset; new version if settings/blocks change |
| `PATCH` | `/api/v1/report-templates/:id/status` | SA | `{ status, confirmText: "INACTIVE" }` — required when leaving Active (W5) |
| `PUT` | `/api/v1/report-templates/:id/units` | SA | replace mapped offices `{ unitIds, workOrders }`; 409 if any is mapped elsewhere |
| `DELETE` | `/api/v1/report-templates/:id/units/:orgUnitId` | SA | remove one mapping (View page ×); 422 if it is the last office |
| `POST` | `/api/v1/report-templates/:id/duplicate` | SA | copy as Draft "Copy of …", no units |
| `DELETE` | `/api/v1/report-templates/:id` | SA | soft delete; only Draft/Archived and never used |
| `GET` | `/api/v1/report-templates/:id/versions` | SA | history |
| `GET` | `/api/v1/report-templates/:id/impact` | SA | branches covered / left uncovered if archived |
| `GET` | `/api/v1/report-templates/conflicts?bankId=&unitIds=&excludeId=` | SA | powers "already mapped" flag |
| `GET` | `/api/v1/report-templates/resolve?branchId=` | SA, Admin, Coordinator | template + version used for a branch |
| `GET` | `/api/v1/banks/:id/org-units?search=&level=&excludeTemplateId=` | SA | all levels, ordered by level then name — dropdown source. Each item: `{ id, code, name, level, levelName, parentId, mappedIn: { templateId, displayId, name } \| null }` (`mappedIn` = owning non-archived template, ignoring `excludeTemplateId`) |
| `POST` | `/api/v1/banks/:id/logo` | SA, Admin | multipart; PNG/JPG/SVG/WEBP ≤ 512 KB; returns `logoUrl` |
| `DELETE` | `/api/v1/banks/:id/logo` | SA, Admin | |
| `GET` | `/api/v1/reports/:auditId/pdf` | SA, Admin, Coordinator | renders; `Content-Disposition: attachment; filename="BANK_CODE_BRNAME.pdf"` |

**Errors:** `400` malformed · `401` unauthenticated · `403` role · `404` not found · `409` office conflict / delete of used template · `422` validation (field-level `{ errors: [{ path, message }] }`).

Never return Prisma models directly — map to DTOs (`ReportTemplateListItemDto`, `ReportTemplateDetailDto`, `OrgUnitOptionDto`).

---

## 13. Backend structure

```
modules/report-templates/
  report-template.controller.ts     // route handlers → service
  report-template.service.ts        // create, update(+version), setStatus, duplicate, resolve, conflicts, impact
  report-template.repository.ts     // Prisma queries only
  report-template.dto.ts            // DTOs + mappers
  report-template.schema.ts         // Zod (settings, blocks, payloads)
  report-template.permissions.ts    // SUPER_ADMIN guard
  catalogue.ts                      // DEFAULT_BLOCKS, PAGE_DEFAULTS, EXCLUDED_FROM_PDF (moved from _shared/model.ts)
modules/report-engine/
  report-builder.ts                 // pipeline §11.1
  conditions.ts                     // §11.2
  pagination.ts                     // blockPageStyle, planPages
  titles.ts                         // printedBlockTitles
  sections/*.tsx                    // one renderer per catalogue id
  observations-table.tsx            // §11.6
  pdf.service.ts                    // Puppeteer, queue
lib/constants/report.ts             // COMPANY_INFO, RISK_COLOURS, generateReportFileName (exists)
```

- Share `catalogue.ts`, `titles.ts`, `pagination.ts` between web (preview/Page Map) and server so the preview and PDF never disagree.
- PDF generation runs in a **BullMQ** job for bulk/email; the on-demand "Print" path may render synchronously with a 30 s timeout.
- Write an audit-log row for create / update / status / delete (who, when, before/after version).

---

## 14. Frontend wiring (replace seeds — no visual change)

| File | Change |
|---|---|
| `_shared/useTemplates.ts` | `useQuery(['report-templates', filters])` instead of `SEED_TEMPLATES` |
| `new/page.tsx` | initial state = `DEFAULT_SETTINGS` + `DEFAULT_BLOCKS`; save → `useMutation(POST)`; show 409 conflicts / 422 field errors |
| `[id]/page.tsx` | load detail; save → `PATCH`; status buttons → 2-layer dialog + `PATCH …/status` |
| `[id]/view/page.tsx` | load detail + versions; Mapped Offices × → `DELETE …/units/:orgUnitId`, then invalidate the template list and org-units queries |
| `_shared/templateStore.ts` | localStorage stand-in for mappings — delete once the API is wired |
| `_shared/OrgUnitMultiSelect.tsx` | options from `GET /banks/:id/org-units` — split by `mappedIn` into available (top) and locked (bottom, "Open to remove") |
| `lib/data/banks.ts` | `useBankMaster` → `GET /banks`; logo upload → `POST /banks/:id/logo` |
| `lib/data/org-units.ts` | delete seed after API wired |
| `app/report/[id]/page.tsx` | render from `/reports/:auditId` data + resolved version instead of mock |
| Sidebar | show "Report Template" only for Super Admin |

Strip UI-only fields (`expanded`, `subtitle`, `icon`, `color`, `bg`, item `label`) before sending blocks.

---

## 15. Migration & seed

1. Migration: bank columns, `report_templates`, `report_template_units`, `report_template_versions`, `generated_reports.report_template_version_id`.
2. Backfill `banks.short_name` (SBI, BOB, PNB, CANARA, UBI, BOI, BOM, CBI, IB, UCO, PSB, …) and `brand_color`; logos uploaded via UI.
3. Migrate any existing report templates: `circle` text → `report_template_units` (map to org units; unmatched → log for manual fix); create `v1.0` from the standard defaults. If the old data maps one office to several templates, keep it on the most recently updated non-archived template and log the others for manual review.
4. Old generated reports: `report_template_version_id = NULL` → reprint with the branch's current template (log a warning).
5. Rollback: down-migration drops new tables/columns; renderer falls back to the current hard-coded layout behind feature flag `REPORT_TEMPLATE_ENGINE`.

---

## 16. Testing

**Unit (Vitest)**
- `resolveTemplate`: branch under RBO + LHO + HO mappings → RBO wins; only HO mapped → HO; none → error; Draft ignored.
- `findScopeConflicts`: same unit in another Active or Draft template → conflict; Archived → none; parent/child → none.
- `printedBlockTitles`: ROMAN/ALPHA/NUMERIC/NONE; hidden annexures not counted; `numberSections` skips cover/declaration/attachments.
- `planPages`: FULL_PAGE isolates; LANDSCAPE isolates; FLOW joins.
- `enforcePinned`: certificate always last after any reorder.
- Zod: rejects CRITICAL, unknown block id, missing certificate, `imagesPerPage = 3`, min > max.
- `generateReportFileName`: `SBIN0017780` + "Valsad Main Branch" → `SBI_017780_Valsad_Main_Branch.pdf`.

**Integration (API)**
- Create → 201 + v1.0; PATCH settings → v1.1; PATCH name → still v1.1.
- Conflict on create/activate → 409 payload.
- Non-Super-Admin → 403 on every write route.
- Logo: wrong MIME / > 512 KB → 422.

**Visual regression (Playwright)**
For the standard defaults and for six fixture templates configured like the bank samples (SBI LHO, SBI Mumbai, Canara, BoM, PSB, UBI), render a fixture audit and snapshot every page. Compare section order and page starts with `REPORT_FORMAT_ANALYSIS.md` §1 and the Page Map preview.

**Manual checklist**
- HT branch shows HT annexure; LT does not. No ATM → no ATM checklist / ATM load sheet, no blank page.
- Electricity bill: one per page, whole bill visible.
- Observations table per §11.6.
- Certified Auditor is the last element.
- Save-as-PDF file name correct.

---

## 17. Acceptance criteria

**Data & API**
- [ ] All tables in §7 created via Prisma migration
- [ ] Every endpoint in §12 implemented with DTOs, Zod validation, pagination on lists
- [ ] Super Admin only on all template routes and the sidebar entry; others get 403
- [ ] 2-layer confirmation on status change (W5)
- [ ] Editing settings/blocks creates a new immutable version; reprints use the stored version

**Mapping**
- [ ] Offices of every level selectable; "Select all" and capsule removal work
- [ ] Mapping an office covers all branches under it, including ones added later
- [ ] Most specific office wins (Branch → RBO → AO → LHO → HO)
- [ ] Dropdown lists unmapped offices first; offices mapped in other Active/Draft templates appear at the bottom, locked, with the owning template and an "Open to remove" link
- [ ] "Select all" never selects an already-mapped office
- [ ] View page shows the mapped-office count and each office as a capsule with ×; × asks for confirmation and removes the mapping; the last office cannot be removed
- [ ] A removed office immediately appears as available in the New/Edit dropdown
- [ ] Same office in two non-archived templates of one bank is rejected by the API (409); archiving a template frees its offices

**Branding & format**
- [ ] Bank logo uploaded once in Banks appears in templates, preview and every printed report
- [ ] Missing logo prints the short-name tile; generation never fails because of a logo
- [ ] Every setting in §8.2 is honoured in the PDF
- [ ] Normal ranges 360–480 V / 200–260 V printed and used for remarks (W50)

**Sections & pages**
- [ ] Order, visibility, renamed headings, item visibility honoured
- [ ] "Print when" conditions honoured; skipped sections never leave blank pages
- [ ] Continue / New page / Full page, landscape, images per page, fit, captions, keep together, "NA" honoured
- [ ] No forced breaks except configured ones (W51); load sheet(s) and observations start new pages (W66)
- [ ] Electricity bills full page, whole image (W55)
- [ ] Certified Auditor always last (W60); excluded pages never printed (W52, W53)
- [ ] Observations table per §11.6 (W54, W58, W59, W61, W63); auto-recs evaluated at print time (W62, W65)
- [ ] A template configured like each bank sample reproduces that sample's order, headings and page starts
- [ ] Web report view, PDF export and email attachment are identical
- [ ] File name `BANK_CODE_BRNAME.pdf` (W47)
- [ ] `npx tsc --noEmit` passes; unit + integration + visual tests green

---

## 18. Suggested plan (≈ 4 sprints)

| Phase | Scope | Est. |
|---|---|---|
| 1 | Migration, bank short name/colour/logo upload, org-units endpoint (with `mappedIn`) | 3–4 d |
| 2 | Template CRUD + versions + conflicts + resolve + permissions + status safety; wire list/new/edit/view screens | 5–6 d |
| 3 | Report engine: pipeline, conditions, titles, pagination CSS, images, header/footer, cover, observations table | 6–8 d |
| 4 | Port each catalogue section renderer; per-bank fixture visual tests; email attachment parity; feature flag rollout | 5–7 d |

Ship behind `REPORT_TEMPLATE_ENGINE` flag; enable per bank after its template passes visual review.

---

## 19. Out of scope (follow-ups)

- Bank-specific starting formats (removed by product decision — every template starts from the standard defaults).
- Version history diff UI and "restore version".
- Per-question presentation overrides inside the checklist beyond show/hide/order.
- Hindi report output (reports are English only).

---

## 20. References

- `REPORT_FORMAT_ANALYSIS.md` — page-by-page analysis of six bank samples + W47–W73 mapping
- `app/(main)/report-template/_shared/model.ts` — types, catalogue, rules (source of truth)
- `lib/constants/report.ts` — company info, risk colours, file-name rule
- `STEP_15_DEVELOPER_BRIEF.md` — recommendations data feeding the observations table
- Sample PDFs: SBI Mumbai, SBI Other LHO, Canara Itarsi, BoM Indirapuram, PSB Zonal Office, UBI format
