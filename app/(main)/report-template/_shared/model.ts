// Report Template — domain model shared by list, create, edit and view screens.
//
// A report template = WHO it applies to (bank + mapped offices at any level)
//                   + HOW the printed report looks (format settings)
//                   + WHAT appears and in which order (blocks).
// Everything a bank asks to change in its printed report should be expressible
// here, so report changes never need code changes.

import { getAncestorChain } from "@/lib/data/org-units";

// ── Scope ─────────────────────────────────────────────────────────────────────
// A template is mapped to one or more org units of its bank, at any hierarchy
// level (HO, LHO/Zone, AO/Circle, RBO/Region, Branch). Mapping an office covers
// every branch under it; the most specific mapping wins (see resolveTemplate).

export type TemplateStatus = "Active" | "Draft" | "Archived";

// ── Format settings (derived from the bank sample reports) ────────────────────
export type YearFormat        = "FY" | "CY";
export type AnswerStyle       = "YES_NO_UPPER" | "YES_NO" | "COMPLIED";
export type AnnexureNumbering = "ROMAN" | "ALPHA" | "NUMERIC" | "NONE";
export type PageNumbering     = "PAGE_X_OF_Y" | "X" | "NONE";

export interface WorkOrderRef { refNo: string; date: string; issuedBy: string }

export interface ParameterRange {
  key: string; label: string; unit: string;
  min: string; max: string;           // strings so blanks are allowed ("—")
}

export interface ReportFormatSettings {
  // Branding
  bankLogoOnCover:     boolean;
  bankLogoInHeader:    boolean;   // bank logo top-right on every page (UBI style)
  companyLetterhead:   boolean;   // auditing company letterhead on inner pages
  companySealInFooter: boolean;
  // Cover page
  reportTitle:          string;
  yearFormat:           YearFormat;
  showRiskLevelOnCover: boolean;
  coverHierarchy:       string[];  // controlling-office lines printed on the cover
  // Declaration / work order
  workOrderEnabled:   boolean;
  workOrderDefault:   WorkOrderRef;
  workOrderByUnit:    Record<string, WorkOrderRef>;   // overrides per mapped unit code
  // Checklist presentation
  answerStyle:        AnswerStyle;
  remarksHeading:     string;
  annexureNumbering:  AnnexureNumbering;
  // Page furniture
  footerText:         string;
  pageNumbering:      PageNumbering;
  auditorCredentials: string;
  // Standards printed in "Normal Range" columns
  parameterRanges:    ParameterRange[];
}

// ── Blocks ────────────────────────────────────────────────────────────────────
export type BlockType      = "fixed" | "questions" | "images" | "table";
export type BlockCondition = "ALWAYS" | "HT_ONLY" | "LT_ONLY" | "HAS_ATM" | "HAS_DG" | "HAS_RECOMMENDATIONS" | "HAS_THERMO";

export interface BlockItem { id: string; label: string; visible: boolean }

// ── Page layout (how a block sits on printed pages) ───────────────────────────
//   FLOW       continues on the current page after the previous block
//   NEW_PAGE   starts on a fresh page; following FLOW blocks may share its last page
//   FULL_PAGE  gets its own page(s); the next block always starts on a fresh page
export type PageBreak     = "FLOW" | "NEW_PAGE" | "FULL_PAGE";
export type Orientation   = "PORTRAIT" | "LANDSCAPE";
export type ImagesPerPage = 1 | 2 | 4 | 6;
export type ImageFit      = "FIT" | "FILL";

export interface BlockPageLayout {
  pageBreak:     PageBreak;
  orientation:   Orientation;
  imagesPerPage: ImagesPerPage;   // image blocks only; 1 = each image fills a page
  imageFit:      ImageFit;        // FIT = whole image visible (documents), FILL = crop to fill (photos)
  showCaption:   boolean;         // print the image title/caption under each image
}

export interface ReportBlock {
  id: string;
  title: string;            // system title
  customTitle?: string;     // bank-specific heading override
  isAnnexure?: boolean;     // gets an "Annexure I / A / 1" prefix per numbering setting
  subtitle: string; icon: string; color: string; bg: string;
  type: BlockType;
  condition: BlockCondition;
  page: BlockPageLayout;
  visible: boolean; expanded: boolean;
  items: BlockItem[];
}

export interface ReportTemplateRecord {
  id: string;
  bankIfsc: string;
  name: string;
  description: string;
  status: TemplateStatus;
  version: string;
  unitCodes: string[];      // mapped org units (any level)
  blocksCount: number;
  questionsCount: number;
  timesUsed: number;
  createdOn: string;
  tags: string[];
}

// ── Option lists ──────────────────────────────────────────────────────────────
export const REPORT_TITLE_PRESETS = [
  "Electrical Audit Report",
  "Electrical Safety Audit Report",
  "Electrical Safety and Energy Audit Report",
];

export const ANSWER_STYLE_LABELS: Record<AnswerStyle, string> = {
  YES_NO_UPPER: "YES / NO",
  YES_NO:       "Yes / No",
  COMPLIED:     "Complied / Not Complied",
};

export const ANNEXURE_LABELS: Record<AnnexureNumbering, string> = {
  ROMAN: "Annexure I, II, III", ALPHA: "Annexure A, B, C", NUMERIC: "Annexure 1, 2, 3", NONE: "No annexure prefix",
};

export const PAGE_NUMBERING_LABELS: Record<PageNumbering, string> = {
  PAGE_X_OF_Y: "Page 3 of 14", X: "3", NONE: "None",
};

export const CONDITION_LABELS: Record<BlockCondition, string> = {
  ALWAYS:              "Always",
  HT_ONLY:             "Only HT branches",
  LT_ONLY:             "Only LT branches",
  HAS_ATM:             "Only if Onsite ATM",
  HAS_DG:              "Only if DG installed",
  HAS_RECOMMENDATIONS: "Only if recommendations exist",
  HAS_THERMO:          "Only if thermal images uploaded",
};

export const PAGE_BREAK_LABELS: Record<PageBreak, { label: string; hint: string; icon: string }> = {
  FLOW:      { label: "Continue",  hint: "Flows after the previous section on the same page", icon: "ri-arrow-down-line"     },
  NEW_PAGE:  { label: "New page",  hint: "Starts on a fresh page; next sections may follow",  icon: "ri-file-add-line"       },
  FULL_PAGE: { label: "Full page", hint: "Own page only; next section starts on a new page",  icon: "ri-file-fill"           },
};
export const ORIENTATION_LABELS: Record<Orientation, string> = { PORTRAIT: "Portrait", LANDSCAPE: "Landscape" };
export const IMAGES_PER_PAGE_OPTIONS: ImagesPerPage[] = [1, 2, 4, 6];
export const IMAGE_FIT_LABELS: Record<ImageFit, string> = { FIT: "Fit whole image", FILL: "Fill & crop" };

export const COVER_HIERARCHY_OPTIONS = ["Region / RBO", "Administrative Office (AO)", "Circle / Zone / LHO", "Branch Type"];

export const TYPE_LABELS: Record<BlockType, string> = { fixed: "Fields", questions: "Questions", images: "Images", table: "Table" };
export const TYPE_COLORS: Record<BlockType, { bg: string; color: string }> = {
  fixed:     { bg: "#dbeafe", color: "#1d4ed8" },
  questions: { bg: "#ede9fe", color: "#7c3aed" },
  images:    { bg: "#fce7f3", color: "#be185d" },
  table:     { bg: "#d1fae5", color: "#065f46" },
};

export const STATUS_CFG: Record<TemplateStatus, { color: string; bg: string; border: string }> = {
  Active:   { color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" },
  Draft:    { color: "#d97706", bg: "#fffbeb", border: "#fcd34d" },
  Archived: { color: "#6b7280", bg: "#f3f4f6", border: "#e5e7eb" },
};

// ── Defaults ──────────────────────────────────────────────────────────────────
export const DEFAULT_PARAMETER_RANGES: ParameterRange[] = [
  { key: "v_pp",     label: "Voltage — Phase to Phase",    unit: "V",  min: "380",  max: "420"  },
  { key: "v_pn",     label: "Voltage — Phase to Neutral",  unit: "V",  min: "210",  max: "240"  },
  { key: "v_ne",     label: "Neutral to Earth (N-E)",      unit: "V",  min: "0",    max: "3"    },
  { key: "ups_o_pn", label: "UPS Output — Phase to Neutral", unit: "V", min: "210", max: "230"  },
  { key: "freq",     label: "Frequency",                   unit: "Hz", min: "49.5", max: "50.5" },
  { key: "pf",       label: "Power Factor (minimum)",      unit: "",   min: "0.90", max: ""     },
  { key: "earth",    label: "Earth Pit Resistance (max)",  unit: "Ω",  min: "",     max: "5"    },
];

export const EMPTY_WORK_ORDER: WorkOrderRef = { refNo: "", date: "", issuedBy: "" };

export const DEFAULT_SETTINGS: ReportFormatSettings = {
  bankLogoOnCover: true, bankLogoInHeader: false, companyLetterhead: true, companySealInFooter: true,
  reportTitle: REPORT_TITLE_PRESETS[0], yearFormat: "FY", showRiskLevelOnCover: true,
  coverHierarchy: ["Region / RBO", "Circle / Zone / LHO"],
  workOrderEnabled: true, workOrderDefault: { ...EMPTY_WORK_ORDER }, workOrderByUnit: {},
  answerStyle: "YES_NO_UPPER", remarksHeading: "Remarks", annexureNumbering: "ROMAN",
  footerText: "", pageNumbering: "PAGE_X_OF_Y", auditorCredentials: "",
  parameterRanges: DEFAULT_PARAMETER_RANGES.map(r => ({ ...r })),
};

const items = (prefix: string, labels: string[], hiddenFrom = labels.length): BlockItem[] =>
  labels.map((label, i) => ({ id: `${prefix}${i + 1}`, label, visible: i < hiddenFrom }));

export const DEFAULT_PAGE_LAYOUT: BlockPageLayout = { pageBreak: "FLOW", orientation: "PORTRAIT", imagesPerPage: 4, imageFit: "FILL", showCaption: true };

// Page defaults taken from the sample reports: cover, declaration letter,
// electricity bills, layout and SLD each occupy whole pages.
const PAGE_DEFAULTS: Record<string, Partial<BlockPageLayout>> = {
  cover:           { pageBreak: "FULL_PAGE" },
  attendance:      { pageBreak: "FULL_PAGE" },
  annexure1:       { pageBreak: "NEW_PAGE" },
  htAnnexure:      { pageBreak: "NEW_PAGE" },
  loadsheet:       { pageBreak: "NEW_PAGE" },
  recommendations: { pageBreak: "NEW_PAGE" },
  photos:          { pageBreak: "NEW_PAGE", imagesPerPage: 4, imageFit: "FILL" },
  thermo:          { pageBreak: "NEW_PAGE", imagesPerPage: 4, imageFit: "FIT" },
  sld:             { pageBreak: "FULL_PAGE", orientation: "LANDSCAPE", imagesPerPage: 1, imageFit: "FIT", showCaption: false },
  layout:          { pageBreak: "FULL_PAGE", imagesPerPage: 1, imageFit: "FIT", showCaption: false },
  ebill:           { pageBreak: "FULL_PAGE", imagesPerPage: 1, imageFit: "FIT", showCaption: false },
  samplepics:      { pageBreak: "NEW_PAGE", imagesPerPage: 6, imageFit: "FILL" },
  certificate:     { pageBreak: "NEW_PAGE" },
};

type BlockSeed = Omit<ReportBlock, "expanded" | "condition" | "page"> & { condition?: BlockCondition };
const block = (b: BlockSeed): ReportBlock => ({
  condition: "ALWAYS", expanded: false, ...b,
  page: { ...DEFAULT_PAGE_LAYOUT, ...PAGE_DEFAULTS[b.id] },
});

export const DEFAULT_BLOCKS: ReportBlock[] = [
  block({ id: "cover", title: "Cover Page", subtitle: "Bank logo, branch identity, year, controlling offices, auditor branding", icon: "ri-file-shield-2-line", color: "#2563eb", bg: "#eff6ff", type: "fixed", visible: true,
    items: items("c", ["Bank Logo", "Branch Name", "Branch Code", "Branch Address", "Report Year", "Risk Level", "Controlling Offices (Region / Circle)", "Audit Date", "Auditor Company Logo & Address"]) }),
  block({ id: "attendance", title: "Branch Declaration / Attendance Sheet", subtitle: "Work-order reference, auditor & branch sign-off, seal", icon: "ri-contacts-book-2-line", color: "#4f46e5", bg: "#eef2ff", type: "fixed", visible: true,
    items: items("at", ["Work Order Reference & Date", "Auditor Name & Signature", "Competent Officer Name & Signature", "Branch Manager Name & PF No.", "Date of Visit", "Branch Seal"]) }),
  block({ id: "overview", title: "Branch / Office Overview", subtitle: "Region, contact person, area, branch type, staff strength", icon: "ri-building-2-line", color: "#0e7490", bg: "#ecfeff", type: "fixed", visible: false,
    items: items("ov", ["Regional Office", "Branch Type (Metro / Urban / Semi-Urban / Rural)", "Contact Person & Mobile", "Security / GAD Officer", "Staff Strength", "Area of Premises", "Last Audit Date & Rating"]) }),
  block({ id: "annexure1", title: "Electrical Safety Audit Proforma", isAnnexure: true, subtitle: "Branch metadata: load, area, controllers, UPS & DG details", icon: "ri-file-list-2-line", color: "#0891b2", bg: "#ecfeff", type: "fixed", visible: true,
    items: items("a1-", ["Branch Code / Name", "Address", "BM's PF No., Name and Contact", "Controller–I (RM) & PF No.", "Controller–II (DGM) & PF No.", "Sanctioned Load (KW/KVA)", "Connected Load (KW/KVA)", "Monthly Energy Bill (Approx.)", "AC Tonnage (TR) & Age", "Area of Branch (Sq. Ft.)", "HT / LT Connection", "Field Auditor", "Audit Date", "Last Audit Date & Auditor"]) }),
  block({ id: "annexure2", title: "Audit Checklist", isAnnexure: true, subtitle: "Main compliance checklist — answers and remarks as configured in Question Library", icon: "ri-questionnaire-line", color: "#7c3aed", bg: "#f5f3ff", type: "questions", visible: true,
    items: items("q", ["MCCBs/MCBs/ELCBs with proper rating", "Light & emergency light in electrical rooms", "Pump/DG/UPS rooms maintained dry and clean", "Water seepage near electrical panels", "Earthing pits provided & maintained", "Electricity-bill penalty", "Load distributed in all 3 phases", "Isolating switches for non-essential loads", "Preventive maintenance by licensed electrician", "Timers for AC changeover / signage", "General condition of panels & DBs", "Emergency contact numbers displayed", "PF panel of appropriate rating", "Fire prevention measures", "Server & UPS room", "Fire extinguishers & alarm system", "DG set fire extinguishers"]) }),
  block({ id: "annexure3", title: "Onsite ATM Checklist", isAnnexure: true, condition: "HAS_ATM", subtitle: "ATM-specific electrical and safety compliance questions", icon: "ri-bank-card-line", color: "#0369a1", bg: "#f0f9ff", type: "questions", visible: true,
    items: items("atm", ["Fire detector connected to branch AFDS", "MCCB/MCB/ELCB provided and working", "AC units with timer circuit device", "Main supply switch marked for ATM cutoff", "Electrical wires properly insulated", "CCTV provided and working"]) }),
  block({ id: "htAnnexure", title: "HT Connection / Substation Checklist", isAnnexure: true, condition: "HT_ONLY", subtitle: "Additional points for buildings with own HT connection or substation", icon: "ri-flashlight-line", color: "#b91c1c", bg: "#fef2f2", type: "questions", visible: true,
    items: items("ht", ["Billing & maximum demand", "Substation permissions & safety charts displayed", "Danger plates provided", "Safety materials in substation", "Annual Electrical Inspector inspection", "Transformer oil level & BDV test", "Mechanical & electrical interlocks", "Lightning arrestor & aviation light"]) }),
  block({ id: "loadAnalysis", title: "Electrical Load Analysis", subtitle: "Connected vs sanctioned load, utilisation %, UPS load, DG adequacy", icon: "ri-pie-chart-2-line", color: "#9333ea", bg: "#faf5ff", type: "table", visible: false,
    items: items("la", ["Total Connected Load", "Sanctioned vs Connected Load", "Additional Load Required", "Load Utilisation %", "Load on UPS", "DG Capacity Adequacy"]) }),
  block({ id: "ups", title: "UPS Details", subtitle: "UPS/Inverter table, battery specs and live parameter readings", icon: "ri-battery-charge-line", color: "#15803d", bg: "#f0fdf4", type: "table", visible: true,
    items: items("ups-", ["UPS / Inverter Capacity Table (Make, KVA, Phase, Batteries)", "UPS Parameters (Input/Output Voltage, Current, N-E)", "AMC Status & Vendor"]) }),
  block({ id: "meter", title: "Meter Details & Electrical Parameters", subtitle: "Meter info, voltage/current readings, frequency, PF, N-E", icon: "ri-dashboard-3-line", color: "#b45309", bg: "#fffbeb", type: "table", visible: true,
    items: items("m", ["Meter Details (Provider, Sanctioned Load, Meter No., Consumption)", "Voltage Readings (R-Y, Y-B, B-R, R-N, Y-N, B-N)", "Current Readings (R/Y/B, Avg.)", "Frequency (Hz)", "Power Factor", "N-E Voltage / Earthing"]) }),
  block({ id: "earthing", title: "Earthing Details", subtitle: "Earth pit resistance — GI, copper, UPS, DG body & neutral", icon: "ri-earth-line", color: "#4d7c0f", bg: "#f7fee7", type: "table", visible: false,
    items: items("e", ["GI Earthing (Ω)", "Copper / UPS Earthing (Ω)", "DG Body & Neutral Earthing (Ω)", "Earth Pit Condition"]) }),
  block({ id: "dg", title: "DG Set Details", condition: "HAS_DG", subtitle: "Diesel generator specifications, observations and safety standards", icon: "ri-plug-line", color: "#6b21a8", bg: "#faf5ff", type: "table", visible: true,
    items: items("dg", ["Hired or Owned", "Capacity (KVA)", "Make (OEM)", "Acoustic Enclosure", "No. of Batteries", "Battery Rating (AH)"]) }),
  block({ id: "loadsheet", title: "Branch Load Sheet", subtitle: "Equipment-wise load calculation grouped by category", icon: "ri-table-2", color: "#0f766e", bg: "#f0fdfa", type: "table", visible: true,
    items: items("ls", ["Lighting Load", "Fan Load", "UPS / Computer Load", "Air Conditioning Load (with Tonnage)", "Power Load", "Total Connected Load Summary"]) }),
  block({ id: "lux", title: "Lux Levels", subtitle: "Illumination readings by area against recommended values", icon: "ri-sun-line", color: "#ca8a04", bg: "#fefce8", type: "table", visible: false,
    items: items("lx", ["Area-wise Lux Readings", "Recommended Lux", "Remarks"]) }),
  block({ id: "riskScore", title: "Risk Rating & Technical Score", subtitle: "Branch risk classification and technical score chart", icon: "ri-shield-check-line", color: "#dc2626", bg: "#fef2f2", type: "table", visible: false,
    items: items("rs", ["Risk Rating Format", "Technical Score Chart", "Overall Risk Level"]) }),
  block({ id: "recommendations", title: "Observations & Recommendations", condition: "HAS_RECOMMENDATIONS", subtitle: "Step 15 output — auto, question-based & manual, with risk and estimated cost", icon: "ri-lightbulb-flash-line", color: "#7c3aed", bg: "#f5f3ff", type: "table", visible: true,
    items: items("rc", ["Serial No.", "Observation / Recommendation", "Risk Level", "Estimated Cost", "Priority"]) }),
  block({ id: "photos", title: "Photographic Overview", subtitle: "Observations by risk level with photo evidence", icon: "ri-camera-lens-line", color: "#be123c", bg: "#fff1f2", type: "images", visible: true,
    items: items("po", ["LOW RISK — Observations & Photographs", "MEDIUM RISK — Observations & Photographs", "HIGH RISK — Observations & Photographs", "Auditor & Branch Signatures"]) }),
  block({ id: "thermo", title: "Thermographic Images", condition: "HAS_THERMO", subtitle: "Step 15 thermal images with titles as captions", icon: "ri-temp-hot-line", color: "#ea580c", bg: "#fff7ed", type: "images", visible: true,
    items: items("th", ["Thermal Image Grid", "Image Title / Location Caption"]) }),
  block({ id: "sld", title: "Single Line Diagram", subtitle: "SLD of electrical distribution with legend", icon: "ri-node-tree", color: "#334155", bg: "#f1f5f9", type: "images", visible: true,
    items: items("sld", ["SLD Drawing", "Component Legend & Ratings"]) }),
  block({ id: "layout", title: "Branch Layout (Not to Scale)", subtitle: "Hand-drawn branch layout captured in Step 14", icon: "ri-map-2-line", color: "#0369a1", bg: "#f0f9ff", type: "images", visible: true,
    items: items("bl", ["Hand-drawn Layout Image"]) }),
  block({ id: "ebill", title: "Electricity Bills", subtitle: "Latest electricity bill scans (up to three months)", icon: "ri-receipt-line", color: "#ca8a04", bg: "#fefce8", type: "images", visible: true,
    items: items("eb", ["Electricity Bill Scans"]) }),
  block({ id: "samplepics", title: "Site Photographs", subtitle: "Location-wise photographs captured during the visit", icon: "ri-image-2-line", color: "#475569", bg: "#f8fafc", type: "images", visible: true,
    items: items("si", ["Branch Front", "UPS Room", "UPS Earthing", "Main Panel", "Fire Extinguishers", "Onsite ATM Back-Room"]) }),
  block({ id: "suggestions", title: "General Suggestions", subtitle: "Standard routine-working suggestions printed for every branch", icon: "ri-chat-check-line", color: "#16a34a", bg: "#f0fdf4", type: "fixed", visible: false,
    items: items("gs", ["Standard Suggestions Text"]) }),
  block({ id: "certificate", title: "Auditor Certificate & Signatures", subtitle: "Certification text, branch head & auditor signatures, licence numbers", icon: "ri-quill-pen-line", color: "#1f2937", bg: "#f3f4f6", type: "fixed", visible: true,
    items: items("cf", ["Certification Statement", "Branch Head Signature & Seal", "Electrical Auditor Signature", "Auditor Credentials (BEE / Supervisor Licence)"]) }),
];

export const cloneBlocks = (blocks: ReportBlock[]): ReportBlock[] =>
  blocks.map(b => ({ ...b, page: { ...b.page }, items: b.items.map(i => ({ ...i })) }));

export const cloneSettings = (s: ReportFormatSettings): ReportFormatSettings => ({
  ...s,
  coverHierarchy:    [...s.coverHierarchy],
  workOrderDefault:  { ...s.workOrderDefault },
  workOrderByUnit:   Object.fromEntries(Object.entries(s.workOrderByUnit).map(([k, v]) => [k, { ...v }])),
  parameterRanges:   s.parameterRanges.map(r => ({ ...r })),
});

// ── Bank presets (from each bank's sample report) ────────────────────────────
// A new template starts from its bank's preset, so most banks need only a
// review rather than configuration from scratch. Move to a `bank_report_presets`
// table when banks are onboarded from the UI.
const SETTINGS_PRESETS: Record<string, Partial<ReportFormatSettings>> = {
  SBIN: { reportTitle: "Electrical Audit Report", yearFormat: "FY", coverHierarchy: ["Region / RBO", "Administrative Office (AO)", "Circle / Zone / LHO"], annexureNumbering: "ROMAN", answerStyle: "YES_NO_UPPER", remarksHeading: "Remarks" },
  CNRB: { reportTitle: "Electrical Audit Report", yearFormat: "CY", coverHierarchy: ["Region / RBO", "Circle / Zone / LHO"], annexureNumbering: "NONE", remarksHeading: "Rectification Recommended" },
  MAHB: { reportTitle: "Electrical Audit Report", yearFormat: "CY", coverHierarchy: ["Circle / Zone / LHO"], annexureNumbering: "NUMERIC" },
  PSIB: { reportTitle: "Electrical Audit Report", yearFormat: "CY", coverHierarchy: ["Circle / Zone / LHO"], annexureNumbering: "ALPHA" },
  UBIN: { reportTitle: "Electrical Safety and Energy Audit Report", bankLogoOnCover: false, bankLogoInHeader: true, coverHierarchy: ["Region / RBO"],
          footerText: "Classification: Public", pageNumbering: "PAGE_X_OF_Y", answerStyle: "YES_NO", remarksHeading: "Remarks / Defects / Observations", annexureNumbering: "NONE" },
};

const BLOCK_VISIBILITY_PRESETS: Record<string, Record<string, boolean>> = {
  CNRB: { overview: true, annexure1: false, loadAnalysis: true, earthing: true, lux: true, riskScore: true },
  MAHB: { overview: true, suggestions: true },
  PSIB: { overview: true },
  UBIN: { cover: false, overview: true, photos: false },
};

export const hasBankPreset = (ifsc: string) => ifsc in SETTINGS_PRESETS;

export function settingsForBank(ifsc: string): ReportFormatSettings {
  return cloneSettings({ ...DEFAULT_SETTINGS, ...SETTINGS_PRESETS[ifsc] });
}

export function blocksForBank(ifsc: string): ReportBlock[] {
  const overrides = BLOCK_VISIBILITY_PRESETS[ifsc] ?? {};
  return cloneBlocks(DEFAULT_BLOCKS).map(b => (b.id in overrides ? { ...b, visible: overrides[b.id] } : b));
}

// ── Seed templates (replace with GET /api/v1/report-templates) ───────────────
export const SEED_TEMPLATES: ReportTemplateRecord[] = [
  { id: "RT-001", bankIfsc: "SBIN", name: "SBI Standard Branch Report", description: "Full electrical safety audit report for SBI urban and metro branches covering all annexures, load sheet and photo sections.", status: "Active", version: "v2.1", unitCodes: ["LHO-AHM", "LHO-BHO", "LHO-JAI"], blocksCount: 16, questionsCount: 33, timesUsed: 42, createdOn: "15 Jan 2024", tags: ["Cover Page", "Annexure I–III", "Load Sheet", "Photos"] },
  { id: "RT-006", bankIfsc: "SBIN", name: "SBI Mumbai Metro Format",    description: "Mumbai Metro LHO format — risk summary sheet, HT substation annexure and three-month bills.",                     status: "Draft",  version: "v1.0", unitCodes: ["LHO-BOM"], blocksCount: 14, questionsCount: 40, timesUsed: 0,  createdOn: "01 Nov 2025", tags: ["Annexure I–II", "HT Annexure", "Bills"] },
  { id: "RT-002", bankIfsc: "BARB", name: "BOB Branch Infrastructure Report", description: "Tailored report for Bank of Baroda branch audits. Includes DG, UPS and electrical parameter sections.",            status: "Active", version: "v1.5", unitCodes: ["HO"], blocksCount: 13, questionsCount: 29, timesUsed: 18, createdOn: "10 Mar 2024", tags: ["Cover Page", "Annexure I–II", "UPS", "DG Set"] },
  { id: "RT-003", bankIfsc: "UCBA", name: "UCO Bank East & North Report", description: "Standard report template for UCO Bank eastern and northern zones with regional compliance additions.",               status: "Active", version: "v1.1", unitCodes: ["ZO-KOL", "ZO-DEL"], blocksCount: 12, questionsCount: 27, timesUsed: 9,  createdOn: "22 May 2024", tags: ["Cover Page", "Annexure I–III", "Load Sheet"] },
  { id: "RT-005", bankIfsc: "CNRB", name: "Canara Bank Circle Report",   description: "Canara format — branch overview, load analysis, earthing, lux levels, risk score and thermal images.",              status: "Active", version: "v2.0", unitCodes: ["HO"], blocksCount: 18, questionsCount: 24, timesUsed: 31, createdOn: "12 Jan 2025", tags: ["Overview", "Load Analysis", "Thermal", "Risk Score"] },
  { id: "RT-004", bankIfsc: "CNRB", name: "Canara Bank Legacy Report",   description: "Previous Canara Bank report with full annexure suite. Kept for reprints of older audits.",                           status: "Archived", version: "v1.0", unitCodes: ["ZO-BLR"], blocksCount: 9,  questionsCount: 24, timesUsed: 6,  createdOn: "05 Aug 2023", tags: ["Cover Page", "Annexure I–II", "Photos"] },
];

// ── Scope helpers ─────────────────────────────────────────────────────────────
/**
 * Which template prints a given branch's report.
 * Walk up from the branch (Branch → RBO → AO → LHO → HO); the first Active
 * template of the bank mapped to that unit wins. So a template mapped to an
 * RBO overrides one mapped to its LHO, which overrides one mapped to HO.
 */
export function resolveTemplate(templates: ReportTemplateRecord[], bankIfsc: string, branchUnitCode: string) {
  const active = templates.filter(t => t.status === "Active" && t.bankIfsc === bankIfsc);
  for (const code of getAncestorChain(bankIfsc, branchUnitCode)) {
    const hit = active.find(t => t.unitCodes.includes(code));
    if (hit) return hit;
  }
  return undefined;
}

export interface ScopeConflict { templateId: string; templateName: string; unitCodes: string[] }

/**
 * Active templates of the same bank already mapped to any of `unitCodes`.
 * The same office may belong to only one Active template (parent/child
 * overlap is allowed — the more specific mapping wins).
 */
export function findScopeConflicts(
  templates: ReportTemplateRecord[], bankIfsc: string, unitCodes: string[], excludeId?: string,
): ScopeConflict[] {
  return templates
    .filter(t => t.status === "Active" && t.bankIfsc === bankIfsc && t.id !== excludeId)
    .map(t => ({ templateId: t.id, templateName: t.name, unitCodes: unitCodes.filter(c => t.unitCodes.includes(c)) }))
    .filter(c => c.unitCodes.length > 0);
}

/** "LHO Ahmedabad, LHO Bhopal +1 more" */
export function describeScope(unitCodes: string[], labelOf: (code: string) => string): string {
  if (unitCodes.length === 0) return "No office mapped";
  const names = unitCodes.map(labelOf);
  return names.length <= 2 ? names.join(", ") : `${names.slice(0, 2).join(", ")} +${names.length - 2} more`;
}

// ── Block helpers ─────────────────────────────────────────────────────────────
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** Heading exactly as it will print, including the annexure prefix. */
export function printedBlockTitles(blocks: ReportBlock[], numbering: AnnexureNumbering): Record<string, string> {
  let n = 0;
  const out: Record<string, string> = {};
  for (const b of blocks) {
    const base = b.customTitle?.trim() || b.title;
    if (b.visible && b.isAnnexure && numbering !== "NONE") {
      const label = numbering === "ROMAN" ? (ROMAN[n] ?? String(n + 1)) : numbering === "ALPHA" ? String.fromCharCode(65 + n) : String(n + 1);
      out[b.id] = `Annexure ${label} — ${base}`;
      n += 1;
    } else {
      out[b.id] = base;
    }
  }
  return out;
}

// ── Page helpers ──────────────────────────────────────────────────────────────
/** Print CSS for a block wrapper — the contract the PDF renderer must honour. */
export function blockPageStyle(layout: BlockPageLayout): { breakBefore?: "page"; breakAfter?: "page"; page?: string } {
  return {
    ...(layout.pageBreak !== "FLOW" ? { breakBefore: "page" as const } : {}),
    ...(layout.pageBreak === "FULL_PAGE" ? { breakAfter: "page" as const } : {}),
    ...(layout.orientation === "LANDSCAPE" ? { page: "landscape" } : {}),
  };
}

export interface PlannedPage {
  blockIds: string[];
  orientation: Orientation;
  fullPage: boolean;        // a FULL_PAGE block — nothing else can share it
  mayRepeat: boolean;       // block can spill over to more pages (long tables, many images)
}

/**
 * Approximate page plan for the preview: which sections start a page and
 * which share one. Real page counts depend on audit data (rows, images).
 */
export function planPages(blocks: ReportBlock[]): PlannedPage[] {
  const pages: PlannedPage[] = [];
  let open: PlannedPage | null = null;
  for (const b of blocks.filter(x => x.visible)) {
    const { pageBreak, orientation } = b.page;
    const spills = b.type !== "fixed";   // tables, question lists and image grids can run onto more pages
    if (pageBreak === "FLOW" && open && open.orientation === orientation) {
      open.blockIds.push(b.id);
      open.mayRepeat = open.mayRepeat || spills;
      continue;
    }
    const page: PlannedPage = { blockIds: [b.id], orientation, fullPage: pageBreak === "FULL_PAGE", mayRepeat: spills };
    pages.push(page);
    open = pageBreak === "FULL_PAGE" ? null : page;
  }
  return pages;
}
