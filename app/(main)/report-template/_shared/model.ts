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
  numberSections:     boolean;    // "1. General Information", "2. Last Audit" … (BoM style)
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
  keepTogether:  boolean;         // never split this section across two pages (short tables)
  naWhenMissing: boolean;         // image blocks: print "NA" in a slot whose photo was not captured (W57)
}

export interface ReportBlock {
  id: string;
  title: string;            // system title
  customTitle?: string;     // bank-specific heading override
  isAnnexure?: boolean;     // gets an "Annexure I / A / 1" prefix per numbering setting
  pinned?: "LAST";          // always printed as the final section (Certified Auditor, W60)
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
  formatId: string;         // report format the template started from (formats.ts)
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
  { key: "v_pp",     label: "Voltage — Phase to Phase",    unit: "V",  min: "360",  max: "480"  },   // W50
  { key: "v_pn",     label: "Voltage — Phase to Neutral",  unit: "V",  min: "200",  max: "260"  },   // W50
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
  answerStyle: "YES_NO_UPPER", remarksHeading: "Remarks", annexureNumbering: "ROMAN", numberSections: false,
  footerText: "", pageNumbering: "PAGE_X_OF_Y", auditorCredentials: "",
  parameterRanges: DEFAULT_PARAMETER_RANGES.map(r => ({ ...r })),
};

const items = (prefix: string, labels: string[]): BlockItem[] =>
  labels.map((label, i) => ({ id: `${prefix}${i + 1}`, label, visible: true }));

export const DEFAULT_PAGE_LAYOUT: BlockPageLayout = {
  pageBreak: "FLOW", orientation: "PORTRAIT", imagesPerPage: 4, imageFit: "FILL", showCaption: true, keepTogether: false, naWhenMissing: false,
};

// Page behaviour — from the six bank samples, overridden by client feedback
// (Web App Issues W51, W55, W66): sections FLOW by default with no forced
// breaks; only the cover, declaration, bills, layout and SLD take full pages,
// and the load sheet(s) and the observations table each start a fresh page.
const PAGE_DEFAULTS: Record<string, Partial<BlockPageLayout>> = {
  cover:           { pageBreak: "FULL_PAGE" },
  attendance:      { pageBreak: "FULL_PAGE" },
  riskSummary:     { pageBreak: "FULL_PAGE" },
  overview:        { keepTogether: true },
  supply:          { keepTogether: true },
  loadAnalysis:    { keepTogether: true },
  annexure1:       { keepTogether: true },
  ups:             { keepTogether: true },
  meter:           { keepTogether: true },
  earthing:        { keepTogether: true },
  ac:              { keepTogether: true },
  dg:              { keepTogether: true },
  lux:             { keepTogether: true },
  riskScore:       { keepTogether: true },
  powerQuality:    { keepTogether: true },
  loadsheet:       { pageBreak: "NEW_PAGE" },                                           // W66
  atmLoadsheet:    { pageBreak: "NEW_PAGE" },                                           // W66
  recommendations: { pageBreak: "NEW_PAGE" },                                           // W66
  photos:          { imagesPerPage: 2, imageFit: "FILL" },
  samplepics:      { imagesPerPage: 4, imageFit: "FILL", naWhenMissing: true },         // W57
  thermo:          { imagesPerPage: 1, imageFit: "FIT" },
  suggestions:     { pageBreak: "FULL_PAGE" },
  ebill:           { pageBreak: "FULL_PAGE", imagesPerPage: 1, imageFit: "FIT", showCaption: false },   // W55
  layout:          { pageBreak: "FULL_PAGE", imagesPerPage: 1, imageFit: "FIT", showCaption: false },
  sld:             { pageBreak: "FULL_PAGE", orientation: "LANDSCAPE", imagesPerPage: 1, imageFit: "FIT", showCaption: false },
  certificate:     { keepTogether: true },
};

/**
 * Pages that must never appear in a generated report, whatever the template
 * says. Shown read-only in the block builder so nobody re-adds them.
 */
export const EXCLUDED_FROM_PDF: { name: string; reason: string }[] = [
  { name: "Handwritten Remarks photo (Step 14)",      reason: "Internal reference for the coordinator in Step 15 only (W53)" },
  { name: "Captured Equipment & Maintenance Details", reason: "Removed from the report (W52)" },
  { name: "RCCB I/P O/P Ratings",                      reason: "Removed from the report (W52)" },
];

type BlockSeed = Omit<ReportBlock, "expanded" | "condition" | "page"> & { condition?: BlockCondition };
const block = (b: BlockSeed): ReportBlock => ({
  condition: "ALWAYS", expanded: false, ...b,
  page: { ...DEFAULT_PAGE_LAYOUT, ...PAGE_DEFAULTS[b.id] },
});

/**
 * Section catalogue — every section seen in any bank's report. A template
 * orders, hides, renames and paginates these; the standard ORBIT order is
 * the array order below.
 */
export const DEFAULT_BLOCKS: ReportBlock[] = [
  // ── Front matter ──
  block({ id: "cover", title: "Cover Page", subtitle: "Bank logo, branch identity, year, controlling offices, auditor branding", icon: "ri-file-shield-2-line", color: "#2563eb", bg: "#eff6ff", type: "fixed", visible: true,
    items: items("c", ["Bank Logo", "Branch Name", "Branch Code", "Branch Address", "Report Year", "Risk Level", "Controlling Offices (Region / Circle)", "Audit Date", "Auditor Company Logo & Address"]) }),
  block({ id: "attendance", title: "Branch Declaration / Attendance Sheet", subtitle: "Work-order reference letter with auditor & competent officer signatures and branch seal", icon: "ri-contacts-book-2-line", color: "#4f46e5", bg: "#eef2ff", type: "fixed", visible: true,
    items: items("at", ["Work Order Reference & Date", "Auditor Name", "Competent Officer Name & Signature", "Branch Manager Name & PF No.", "Date of Visit", "Branch Seal", "Save Earth Seal & Signature (single combined image)"]) }),
  block({ id: "riskSummary", title: "Branch Risk Summary Sheet", subtitle: "One-page snapshot: risk category, UPS, wiring age, lights, AC, DG, earthing, load, PF, irregularities", icon: "ri-dashboard-line", color: "#b91c1c", bg: "#fef2f2", type: "fixed", visible: false,
    items: items("rk", ["Risk Category of Branch", "UPS Capacity / Make / Year", "Electrical Installation / Wiring Year", "Lights (LED / CFL)", "AC Installed (VRF / Ductable / Cassette / Split)", "DG Set Capacity / Make / Year", "Earthing (Body GI / UPS Copper) Ω", "Electrical Load & Power Factor", "Type of Consumer (HT / LT, Category)", "Irregularity Photos", "Electricity Bills (3 Months) Attached", "Load Calculation Sheet Attached"]) }),

  // ── Branch information ──
  block({ id: "overview", title: "General Information", subtitle: "Region, branch type, area, floors, staff, security officer, auditor contact, last audit", icon: "ri-building-2-line", color: "#0e7490", bg: "#ecfeff", type: "fixed", visible: false,
    items: items("ov", ["Region / Controlling Office", "Branch Name & Code", "Branch Type (Metro / Urban / Semi-Urban / Rural)", "Floors & Area of Premises", "Staff Strength", "Branch Head / Contact Person & Mobile", "Security / GAD Officer", "Electrical Auditor & Licence No.", "Date of Opening", "Last Audit Date, Rating & Compliance"]) }),
  block({ id: "supply", title: "Electricity Supply Details", subtitle: "Supply company, sanctioned / connected / maximum load, phase, penalty", icon: "ri-flashlight-line", color: "#0369a1", bg: "#f0f9ff", type: "table", visible: false,
    items: items("sp", ["Supply Company / Department", "Sanctioned Load", "Connected Load", "Maximum Demand (Last One Year)", "Average Load", "Single / Three Phase", "Any Penalty (Last One Year)"]) }),
  block({ id: "loadAnalysis", title: "Electrical Load Analysis", subtitle: "Connected vs sanctioned load, utilisation %, UPS load, DG adequacy", icon: "ri-pie-chart-2-line", color: "#9333ea", bg: "#faf5ff", type: "table", visible: false,
    items: items("la", ["Total Connected Load", "Sanctioned vs Connected Load", "Additional Load Required", "Penalty for Excess Load", "Load Utilisation %", "Load on UPS", "DG Capacity Adequacy", "Incoming Voltage & Phase Balance"]) }),

  // ── Checklists ──
  block({ id: "annexure1", title: "Electrical Safety Audit Proforma", isAnnexure: true, subtitle: "Branch metadata: load, area, controllers, AC tonnage, UPS & DG", icon: "ri-file-list-2-line", color: "#0891b2", bg: "#ecfeff", type: "fixed", visible: true,
    items: items("a1-", ["Branch Code / Name", "Address", "BM's PF No., Name and Contact", "Controller–I (RM) & PF No.", "Controller–II (DGM) & PF No.", "Sanctioned Load (KW/KVA)", "Connected Load (KW/KVA)", "Monthly Energy Bill (Approx.)", "AC Tonnage (TR) & Age", "Area of Branch (Sq. Ft.)", "HT / LT Connection", "Field Auditor", "Audit Date", "Last Audit Date & Auditor"]) }),
  block({ id: "annexure2", title: "Audit Checklist", subtitle: "Compliance questions with answers and remarks (from Question Library)", icon: "ri-questionnaire-line", color: "#7c3aed", bg: "#f5f3ff", type: "questions", visible: true,
    items: items("q", ["MCCBs/MCBs/ELCBs with proper rating", "Light & emergency light in electrical rooms", "Pump/DG/UPS rooms maintained dry and clean", "Water seepage near electrical panels", "Earthing pits provided & maintained", "Electricity-bill penalty", "Load distributed in all 3 phases", "Isolating switches for non-essential loads", "Preventive maintenance by licensed electrician", "Timers for AC changeover / signage", "General condition of panels & DBs", "Emergency contact numbers displayed", "PF panel of appropriate rating", "Fire prevention measures", "Server & UPS room", "Fire extinguishers & alarm system", "DG set fire extinguishers"]) }),
  block({ id: "annexure3", title: "Onsite ATM Checklist", condition: "HAS_ATM", subtitle: "ATM-specific electrical and safety compliance questions", icon: "ri-bank-card-line", color: "#0369a1", bg: "#f0f9ff", type: "questions", visible: true,
    items: items("atm", ["Fire detector connected to branch AFDS", "MCCB/MCB/ELCB provided and working", "AC units with timer circuit device", "Main supply switch marked for ATM cutoff", "Electrical wires properly insulated", "CCTV provided and working"]) }),
  block({ id: "htAnnexure", title: "HT Connection / Substation Checklist", isAnnexure: true, condition: "HT_ONLY", subtitle: "Additional points for buildings with own HT connection or substation", icon: "ri-flashlight-fill", color: "#b91c1c", bg: "#fef2f2", type: "questions", visible: true,
    items: items("ht", ["Billing & maximum demand", "Substation permissions & safety charts displayed", "Danger plates provided", "Safety materials in substation", "Annual Electrical Inspector inspection", "Transformer oil level & BDV test", "Mechanical & electrical interlocks", "Lightning arrestor & aviation light", "Thermography of panels & DBs"]) }),
  block({ id: "equipment", title: "Protective & Switching Devices", subtitle: "ACB, MCCB, MCB, RCCB/ELCB, fuses, wiring and lighting — quantity, status, risk", icon: "ri-shield-flash-line", color: "#0f766e", bg: "#f0fdfa", type: "table", visible: false,
    items: items("eq", ["Air Circuit Breaker", "MCCB", "MCB", "RCCB / ELCB", "SFU / HRC Fuse", "Electric Wiring", "Lighting System (LED / CFL)"]) }),
  block({ id: "performance", title: "Performance Assessment", subtitle: "UPS, DG, AC, pumps / geysers — status, observations, risk", icon: "ri-speed-up-line", color: "#a16207", bg: "#fefce8", type: "table", visible: false,
    items: items("pf", ["UPS", "Diesel Generator", "Air Conditioners", "Motor Pump / Geyser", "Heating of Wires / Panels"]) }),
  block({ id: "powerQuality", title: "Power Factor & Harmonics", subtitle: "PF, current & voltage distortion with risk and recommendation", icon: "ri-pulse-line", color: "#7c2d12", bg: "#fff7ed", type: "table", visible: false,
    items: items("pq", ["Power Factor", "Current Distortion (THD-I)", "Voltage Distortion (THD-V)", "Reactive Load Categorisation"]) }),
  block({ id: "otherRisks", title: "Other Electrical Risks", subtitle: "Hanging wires, multi-pin plugs, loose connections, combustibles, bypassed MCBs", icon: "ri-alarm-warning-line", color: "#dc2626", bg: "#fef2f2", type: "table", visible: false,
    items: items("or", ["Hanging electrical wire / neutral", "Multi-pin plugs", "Dangling / loose connections", "Flammable / combustible material", "Voltage fluctuation", "MCB / fuse bypass", "Any other electrical risk"]) }),

  // ── Technical tables ──
  block({ id: "ups", title: "UPS Details", subtitle: "UPS / inverter table, batteries and live parameter readings", icon: "ri-battery-charge-line", color: "#15803d", bg: "#f0fdf4", type: "table", visible: true,
    items: items("ups-", ["UPS / Inverter Capacity Table (Make, KVA, Phase, Batteries)", "UPS Parameters (Input/Output Voltage, Current, N-E)", "AMC Status & Vendor"]) }),
  block({ id: "meter", title: "Meter Details & Electrical Parameters", subtitle: "Meter info; voltage / current at EB meter, main panel, AC panel; frequency, PF, N-E", icon: "ri-dashboard-3-line", color: "#b45309", bg: "#fffbeb", type: "table", visible: true,
    items: items("m", ["Meter Details (Provider, Sanctioned Load, Meter No., Consumption, Avg. Bill)", "Voltage Readings (R-Y, Y-B, B-R, R-N, Y-N, B-N)", "Current Readings (R/Y/B, Neutral, Avg.)", "Frequency (Hz)", "Power Factor", "N-E Voltage / Earthing", "Leakage Current"]) }),
  block({ id: "earthing", title: "Earthing Details", subtitle: "Earth pit resistance — GI, copper, UPS, DG body & neutral; pit condition", icon: "ri-earth-line", color: "#4d7c0f", bg: "#f7fee7", type: "table", visible: false,
    items: items("e", ["GI Earthing (Ω)", "Copper / UPS Earthing (Ω)", "DG Body & Neutral Earthing (Ω)", "Earth Pit Condition & Review"]) }),
  block({ id: "ac", title: "Air Conditioner Details", subtitle: "Type, tonnage, quantity, age, AMC", icon: "ri-temp-cold-line", color: "#0284c7", bg: "#f0f9ff", type: "table", visible: false,
    items: items("ac", ["Split / Cassette / Ductable / VRF", "Tonnage & Quantity", "Age (Years)", "AMC Status"]) }),
  block({ id: "dg", title: "DG Set Details", condition: "HAS_DG", subtitle: "Diesel generator specifications, observations and safety standards", icon: "ri-plug-line", color: "#6b21a8", bg: "#faf5ff", type: "table", visible: true,
    items: items("dg", ["Hired or Owned", "Capacity (KVA)", "Make (OEM)", "Acoustic Enclosure", "No. of Batteries", "Battery Rating (AH)", "Hiring Charges / Month"]) }),
  block({ id: "assetRegister", title: "Asset & AMC Register", subtitle: "UPS, AC, DG and lighting inventory with installation year and AMC holder", icon: "ri-archive-drawer-line", color: "#475569", bg: "#f8fafc", type: "table", visible: false,
    items: items("ar", ["UPS — Make, Capacity, Install Date, AMC", "Batteries — Rating, Qty, Install Date", "Air Conditioners — Type, TR, Qty, Year", "DG Set — Make, Capacity, Year, Sound-proof, Own/Hired", "LED / CFL Lights — 2×2, Tube, Down-light"]) }),
  block({ id: "lux", title: "Lux Levels", subtitle: "Illumination readings by area against recommended values", icon: "ri-sun-line", color: "#ca8a04", bg: "#fefce8", type: "table", visible: false,
    items: items("lx", ["Area-wise Lux Readings", "Recommended Lux", "Remarks"]) }),
  block({ id: "riskScore", title: "Risk Rating & Technical Score", subtitle: "Incoming-main technical score chart and branch risk classification", icon: "ri-shield-check-line", color: "#dc2626", bg: "#fef2f2", type: "table", visible: false,
    items: items("rs", ["Incoming Main Technical Score Chart", "Risk Rating Format", "Overall Risk Level"]) }),
  block({ id: "loadsheet", title: "Branch Load Sheet", subtitle: "Equipment-wise connected load: lighting, fans, UPS/IT, AC (tonnage), power", icon: "ri-table-2", color: "#0f766e", bg: "#f0fdfa", type: "table", visible: true,
    items: items("ls", ["Lighting Load", "Fan Load", "UPS / Computer Load", "Air Conditioning Load (with Tonnage)", "Power Load", "Total Connected Load (W / KW)"]) }),
  block({ id: "atmLoadsheet", title: "ATM Load Sheet", condition: "HAS_ATM", subtitle: "Onsite ATM connected load — starts on its own page", icon: "ri-table-line", color: "#0e7490", bg: "#ecfeff", type: "table", visible: true,
    items: items("al", ["ATM / CDM / Passbook Machine", "AC Load", "Lighting & Signage", "UPS Load", "Total ATM Load"]) }),

  // ── Evidence ──
  block({ id: "photos", title: "Irregularity Photographs", subtitle: "Photos of irregularities found — never inside the observations table (W59)", icon: "ri-camera-lens-line", color: "#be123c", bg: "#fff1f2", type: "images", visible: false,
    items: items("po", ["Irregularity Photo", "Location / Caption"]) }),
  block({ id: "samplepics", title: "Other Sample Images", subtitle: "Fixed photo slots from the visit — a missing photo prints “NA” (W57)", icon: "ri-image-2-line", color: "#475569", bg: "#f8fafc", type: "images", visible: true,
    items: items("si", ["Branch Front Photo", "UPS Room Photo", "UPS Earthing Photo", "UPS MCB Photo", "UPS Room Exhaust Fan Photo", "Main Panel Photo", "Fire Extinguishers Photo", "Onsite ATM Back-Room Photo"]) }),
  block({ id: "thermo", title: "Thermography Report", condition: "HAS_THERMO", subtitle: "Thermal images (Step 15) — one per page with location, temperature and remarks", icon: "ri-temp-hot-line", color: "#ea580c", bg: "#fff7ed", type: "images", visible: true,
    items: items("th", ["Thermal Image", "Location / Title", "Max Temperature & Remarks"]) }),

  // ── Findings ──
  block({ id: "recommendations", title: "Overview of Audit Observations and Proposed Rectification Works", subtitle: "Step 15 recommendations grouped LOW / MEDIUM / HIGH — recommendation text in black, tentative cost, no photos (W54, W59, W61, W63)", icon: "ri-lightbulb-flash-line", color: "#7c3aed", bg: "#f5f3ff", type: "table", visible: true,
    items: items("rc", ["Branch Status — LOW / MEDIUM / HIGH RISK (label coloured black / orange / red)", "Observations & Proposed Rectification Work (recommendation text, not question text)", "Tentative Cost", "Auto-recommendations evaluated at print time (W65)", "“NA” for a risk level with no recommendations"]) }),
  block({ id: "suggestions", title: "General Suggestions", subtitle: "Standard routine-working suggestions printed for every branch", icon: "ri-chat-check-line", color: "#16a34a", bg: "#f0fdf4", type: "fixed", visible: false,
    items: items("gs", ["Standard Suggestions Text"]) }),

  // ── Attachments ──
  block({ id: "ebill", title: "Electricity Bills", subtitle: "Latest bill scans — proof of sanctioned load (up to three months)", icon: "ri-receipt-line", color: "#ca8a04", bg: "#fefce8", type: "images", visible: true,
    items: items("eb", ["Electricity Bill Scans"]) }),
  block({ id: "layout", title: "Approximate Branch Layout (Not to Scale)", subtitle: "Hand-drawn branch layout captured in Step 14", icon: "ri-map-2-line", color: "#0369a1", bg: "#f0f9ff", type: "images", visible: true,
    items: items("bl", ["Hand-drawn Layout Image"]) }),
  block({ id: "sld", title: "Single Line Diagram", subtitle: "SLD of electrical distribution with component legend & ratings", icon: "ri-node-tree", color: "#334155", bg: "#f1f5f9", type: "images", visible: true,
    items: items("sld", ["SLD Drawing", "Component Legend & Ratings"]) }),
  block({ id: "certificate", title: "Certified Auditor", pinned: "LAST", subtitle: "Always the last section of the report — branch, date of audit, seal & signature (W60)", icon: "ri-quill-pen-line", color: "#1f2937", bg: "#f3f4f6", type: "fixed", visible: true,
    items: items("cf", ["Branch Name & Code", "Date of Audit", "Save Earth Seal & Signature (single combined image)", "“Certified Auditor” label", "Auditor Credentials (BEE / Supervisor Licence)"]) }),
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

// ── Seed templates (replace with GET /api/v1/report-templates) ───────────────
export const SEED_TEMPLATES: ReportTemplateRecord[] = [
  { id: "RT-001", bankIfsc: "SBIN", name: "SBI Standard Branch Report", description: "Full electrical safety audit report for SBI urban and metro branches covering all annexures, load sheet and photo sections.", status: "Active", version: "v2.1", formatId: "SBIN_STANDARD", unitCodes: ["LHO-AHM", "LHO-BHO", "LHO-JAI"], blocksCount: 16, questionsCount: 33, timesUsed: 42, createdOn: "15 Jan 2024", tags: ["Cover Page", "Annexure I–III", "Load Sheet", "Photos"] },
  { id: "RT-006", bankIfsc: "SBIN", name: "SBI Mumbai Metro Format",    description: "Mumbai Metro LHO format — risk summary sheet, HT substation annexure and three-month bills.",                     status: "Draft",  version: "v1.0", formatId: "SBIN_MUMBAI", unitCodes: ["LHO-BOM"], blocksCount: 14, questionsCount: 40, timesUsed: 0,  createdOn: "01 Nov 2025", tags: ["Annexure I–II", "HT Annexure", "Bills"] },
  { id: "RT-002", bankIfsc: "BARB", name: "BOB Branch Infrastructure Report", description: "Tailored report for Bank of Baroda branch audits. Includes DG, UPS and electrical parameter sections.",            status: "Active", version: "v1.5", formatId: "STANDARD", unitCodes: ["HO"], blocksCount: 13, questionsCount: 29, timesUsed: 18, createdOn: "10 Mar 2024", tags: ["Cover Page", "Annexure I–II", "UPS", "DG Set"] },
  { id: "RT-003", bankIfsc: "UCBA", name: "UCO Bank East & North Report", description: "Standard report template for UCO Bank eastern and northern zones with regional compliance additions.",               status: "Active", version: "v1.1", formatId: "STANDARD", unitCodes: ["ZO-KOL", "ZO-DEL"], blocksCount: 12, questionsCount: 27, timesUsed: 9,  createdOn: "22 May 2024", tags: ["Cover Page", "Annexure I–III", "Load Sheet"] },
  { id: "RT-005", bankIfsc: "CNRB", name: "Canara Bank Circle Report",   description: "Canara format — branch overview, load analysis, earthing, lux levels, risk score and thermal images.",              status: "Active", version: "v2.0", formatId: "CNRB", unitCodes: ["HO"], blocksCount: 18, questionsCount: 24, timesUsed: 31, createdOn: "12 Jan 2025", tags: ["Overview", "Load Analysis", "Thermal", "Risk Score"] },
  { id: "RT-004", bankIfsc: "CNRB", name: "Canara Bank Legacy Report",   description: "Previous Canara Bank report with full annexure suite. Kept for reprints of older audits.",                           status: "Archived", version: "v1.0", formatId: "CNRB", unitCodes: ["ZO-BLR"], blocksCount: 9,  questionsCount: 24, timesUsed: 6,  createdOn: "05 Aug 2023", tags: ["Cover Page", "Annexure I–II", "Photos"] },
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
 * Other non-archived (Active or Draft) templates of the same bank already
 * mapped to any of `unitCodes`. An office belongs to one template at a time —
 * to move it, remove it from the other template first. Archived templates
 * release their offices. Parent/child overlap is allowed (more specific wins).
 */
export function findScopeConflicts(
  templates: ReportTemplateRecord[], bankIfsc: string, unitCodes: string[], excludeId?: string,
): ScopeConflict[] {
  return templates
    .filter(t => t.status !== "Archived" && t.bankIfsc === bankIfsc && t.id !== excludeId)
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

/** Sections that never get a "1. / 2." number even when numbering is on. */
const UNNUMBERED = new Set(["cover", "attendance", "riskSummary", "certificate", "ebill", "layout", "sld"]);

/** Heading exactly as it will print, including annexure prefix or section number. */
export function printedBlockTitles(
  blocks: ReportBlock[], opts: Pick<ReportFormatSettings, "annexureNumbering" | "numberSections">,
): Record<string, string> {
  let annexure = 0, section = 0;
  const out: Record<string, string> = {};
  for (const b of blocks) {
    const base = b.customTitle?.trim() || b.title;
    if (!b.visible) { out[b.id] = base; continue; }
    if (b.isAnnexure && opts.annexureNumbering !== "NONE") {
      const n = annexure++;
      const label = opts.annexureNumbering === "ROMAN" ? (ROMAN[n] ?? String(n + 1)) : opts.annexureNumbering === "ALPHA" ? String.fromCharCode(65 + n) : String(n + 1);
      out[b.id] = `Annexure ${label} — ${base}`;
    } else if (opts.numberSections && !UNNUMBERED.has(b.id)) {
      out[b.id] = `${++section}. ${base}`;
    } else {
      out[b.id] = base;
    }
  }
  return out;
}

// ── Page helpers ──────────────────────────────────────────────────────────────
/** Print CSS for a block wrapper — the contract the PDF renderer must honour. */
export function blockPageStyle(layout: BlockPageLayout): { breakBefore?: "page"; breakAfter?: "page"; breakInside?: "avoid"; page?: string } {
  return {
    ...(layout.pageBreak !== "FLOW" ? { breakBefore: "page" as const } : {}),
    ...(layout.pageBreak === "FULL_PAGE" ? { breakAfter: "page" as const } : {}),
    ...(layout.orientation === "LANDSCAPE" ? { page: "landscape" } : {}),
    ...(layout.keepTogether ? { breakInside: "avoid" as const } : {}),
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

/** Keeps pinned sections (Certified Auditor) at the end after any reorder. */
export function enforcePinned(blocks: ReportBlock[]): ReportBlock[] {
  return [...blocks.filter(b => b.pinned !== "LAST"), ...blocks.filter(b => b.pinned === "LAST")];
}
