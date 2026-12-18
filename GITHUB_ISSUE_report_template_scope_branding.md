# [Feature] Report Templates — Multi-Circle Scope, Bank Logo from Bank Master, Branding & Format Settings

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
   - **Bank & Scope** — bank picker reads Bank Master (with logos); **circle scope**: `All circles` or `Selected circles` (multi-select with search, Select all, Clear, chips); overlap warning against other Active templates.
   - **Branding & Format** — all settings in the table above, with a live cover preview. Bank logo is read-only here ("Change in Bank Master").
   - **Report Blocks** — drag to reorder, show/hide, **rename heading per bank**, **"Print when" condition** per block, annexure numbering applied automatically.
3. **Edit (`/report-template/[id]`)** — same three areas as tabs.
4. **List / View** — show bank logo and scope ("All LHOs", "Ahmedabad, Bhopal +1 more").
5. **Printed report (`/report/[id]`)** — cover logo now comes from Bank Master (falls back to a short-name tile).
6. **Bank presets** — choosing a bank pre-fills format + blocks from that bank's sample report (`settingsForBank`, `blocksForBank` in `_shared/model.ts`).

All domain types live in `app/(main)/report-template/_shared/model.ts` — use them as the API contract.

---

## Business rules

### Circle scope
- `ALL` = every circle of the bank **including circles added later** (dynamic).
- `SELECTED` = fixed list of circle codes. A new circle is not added automatically.
- **Resolution when generating a report** (implemented as `resolveTemplate()` in `model.ts` — port to the service layer):
  1. Active template of the branch's bank whose `SELECTED` list contains the branch's circle.
  2. Otherwise the bank's Active `ALL` template.
  3. Otherwise → error "No active report template for {bank} / {circle}".
- **Conflicts** (`findScopeConflicts()`): a bank may have only one Active `ALL` template, and a circle may belong to only one Active `SELECTED` template. An `ALL` template never conflicts with a `SELECTED` one — the specific one wins for its circles. Enforce on create, update **and** on status change to Active. Drafts may overlap.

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

enum CircleScopeMode { ALL SELECTED }

model ReportTemplate {
  id            String           @id @default(uuid())
  displayId     String           @unique             // "RT-001"
  bankId        String           @map("bank_id")
  name          String           @db.VarChar(120)
  description   String?          @db.VarChar(500)
  status        TemplateStatus   @default(DRAFT)
  scopeMode     CircleScopeMode  @map("scope_mode")
  currentVersionId String?       @map("current_version_id")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt      @map("updated_at")
  deletedAt     DateTime?                @map("deleted_at")

  bank     Bank                    @relation(fields: [bankId], references: [id])
  circles  ReportTemplateCircle[]
  versions ReportTemplateVersion[]

  @@index([bankId, status])
  @@map("report_templates")
}

model ReportTemplateCircle {          // only rows when scopeMode = SELECTED
  templateId String @map("template_id")
  orgUnitId  String @map("org_unit_id")   // circle / LHO / zone row in bank hierarchy
  workOrderRefNo   String?   @map("work_order_ref_no")
  workOrderDate    DateTime? @map("work_order_date") @db.Date
  workOrderIssuedBy String?  @map("work_order_issued_by")

  template ReportTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade)
  @@id([templateId, orgUnitId])
  @@index([orgUnitId])
  @@map("report_template_circles")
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

**Uniqueness guard** (in addition to service checks): partial unique index so the database itself rejects two Active `ALL` templates for one bank:

```sql
CREATE UNIQUE INDEX uq_active_all_template_per_bank
  ON report_templates (bank_id)
  WHERE status = 'ACTIVE' AND scope_mode = 'ALL' AND deleted_at IS NULL;
```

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
| `GET` | `/api/v1/report-templates/conflicts?bankId=&scope=` | powers the overlap warning |

**Create body**

```json
{
  "bankId": "uuid",
  "name": "SBI Standard Branch Report",
  "description": "…",
  "status": "ACTIVE",
  "scope": { "mode": "SELECTED", "circleCodes": ["LHO-GAN", "LHO-BHO"] },
  "settings": { "bankLogoOnCover": true, "bankLogoInHeader": false, "reportTitle": "Electrical Audit Report", "yearFormat": "FY", "…": "see ReportFormatSettings" },
  "blocks": [ { "id": "cover", "customTitle": null, "condition": "ALWAYS", "visible": true, "items": [ { "id": "c1", "visible": true } ] } ]
}
```

Errors: `409` scope conflict (return the conflicting template ids and circles), `422` validation (empty `SELECTED` list, unknown circle code for this bank, title > 80 chars, invalid range numbers).

---

## Report engine changes

1. Resolve template with the rule above; load its **version** snapshot.
2. Cover: bank logo (if `bankLogoOnCover`), `reportTitle`, year as `2025-26` or `2025`, risk level, controlling-office lines from `coverHierarchy`.
3. Every page: bank logo in header if `bankLogoInHeader`; company letterhead / seal toggles; footer text; page numbers.
4. Declaration page: work order from the circle row if present, else template default.
5. Blocks in saved order; skip hidden blocks and blocks whose `condition` is not met:
   `HT_ONLY / LT_ONLY` (branch HT/LT), `HAS_ATM`, `HAS_DG`, `HAS_RECOMMENDATIONS` (Step 15 visible items), `HAS_THERMO` (Step 15 images).
6. Headings: `customTitle ?? title`, annexure prefix per `annexureNumbering`, counted over visible annexure blocks only (`printedBlockTitles()`).
7. Checklist answers rendered per `answerStyle`; remarks column heading from `remarksHeading`.
8. "Normal Range" columns and OK / Not OK remarks use `parameterRanges`.

---

## Acceptance criteria

- [ ] Bank logo uploaded once in Banks appears in Report Template picker, template list/view/edit and the printed report cover/header
- [ ] Bank without logo prints the short-name tile; report generation does not fail
- [ ] Template can be saved for **All circles** or a **multi-select** of circles
- [ ] "All circles" template automatically applies to a circle created later
- [ ] Circle-specific Active template takes priority over the bank's All-circles template
- [ ] Two Active All-circles templates for one bank are rejected (409 + DB index)
- [ ] One circle in two Active circle-specific templates is rejected (409)
- [ ] All Branding & Format settings are persisted and honoured by the PDF
- [ ] Block rename, order, visibility and "Print when" conditions are honoured by the PDF
- [ ] Editing an Active template creates a new version; old reports reprint with their original version
- [ ] Work order per circle overrides the template default on the declaration page
- [ ] `npx tsc --noEmit` passes

---

## Files

| File | Status |
|---|---|
| `lib/data/banks.ts`, `components/banks/BankLogo.tsx` | ✅ UI — replace localStorage with API |
| `lib/data/bank-circles.ts` | ✅ UI — replace with hierarchy query |
| `app/(main)/banks/page.tsx` | ✅ UI — wire logo upload endpoint |
| `app/(main)/report-template/_shared/*` | ✅ UI — model, scope picker, format form, block builder |
| `app/(main)/report-template/{page,new,[id],[id]/view}` | ✅ UI — replace `SEED_TEMPLATES` with TanStack Query |
| `app/report/[id]/page.tsx` | ✅ cover logo — apply remaining settings in report engine |
| `prisma/schema.prisma` + migration | ⬜ |
| `app/api/v1/banks/[id]/logo/route.ts` | ⬜ |
| `app/api/v1/report-templates/**` | ⬜ |
| `modules/report-templates/{service,repository,dto,validation}.ts` | ⬜ |
| Report generator | ⬜ |

Supersedes the single-`circle` field in `GITHUB_ISSUE_report_template_auto_creation.md` — the auto-created template should use `scope: { mode: "ALL" }` unless the audit template is circle-specific.
