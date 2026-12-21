// Report formats — starting layouts reverse-engineered from each bank's
// sample report (page-by-page breakdown in REPORT_FORMAT_ANALYSIS.md).
//
// A format lists the sections in print order with that bank's headings and
// page behaviour. Sections not listed are kept in the template but hidden,
// so a user can switch them on later. Templates copy a format once; editing a
// template never changes the format.

import {
  BlockCondition, BlockPageLayout, DEFAULT_BLOCKS, DEFAULT_SETTINGS, ReportBlock, ReportFormatSettings,
  cloneBlocks, cloneSettings, enforcePinned,
} from "./model";

export interface FormatSection {
  id: string;                               // DEFAULT_BLOCKS id
  title?: string;                           // bank's own heading
  isAnnexure?: boolean;
  condition?: BlockCondition;
  page?: Partial<BlockPageLayout>;
}

export interface ReportFormat {
  id: string;
  bankIfsc: string | null;                  // null = available for every bank
  name: string;
  source: string;                           // sample it was derived from
  settings: Partial<ReportFormatSettings>;
  sections: FormatSection[];
}

const FULL  = { pageBreak: "FULL_PAGE" } as const;
const NEW   = { pageBreak: "NEW_PAGE" }  as const;
const FLOW  = { pageBreak: "FLOW" }      as const;

export const REPORT_FORMATS: ReportFormat[] = [
  {
    id: "STANDARD", bankIfsc: null, name: "Standard ORBIT format", source: "Combined best practice from all samples",
    settings: {},
    sections: DEFAULT_BLOCKS.filter(b => b.visible).map(b => ({ id: b.id })),
  },
  {
    id: "SBIN_STANDARD", bankIfsc: "SBIN", name: "SBI — LHO format (Annexure-I)",
    source: "SBI Other LHO Format.pdf + client report feedback (W51, W54–W61, W66)",
    settings: { reportTitle: "Electrical Audit Report", yearFormat: "FY", annexureNumbering: "ROMAN", answerStyle: "YES_NO_UPPER", remarksHeading: "Remarks",
      coverHierarchy: ["Region / RBO", "Administrative Office (AO)", "Circle / Zone / LHO"] },
    sections: [
      { id: "cover", page: FULL },
      { id: "attendance", page: FULL },
      { id: "annexure1", title: "Format for Electrical Safety Audit" },
      { id: "annexure2", title: "Electrical Safety Audit Checklist", page: FLOW },
      { id: "ups", title: "Details of UPS & Batteries in the Branch" },
      { id: "meter", title: "Electrical Parameters Recorded at Site" },
      { id: "dg", title: "Diesel Generator (DG) Set" },
      { id: "loadsheet", page: NEW },
      { id: "atmLoadsheet", page: NEW },
      { id: "recommendations", page: NEW },
      { id: "samplepics" },
      { id: "ebill", page: { pageBreak: "FULL_PAGE", imagesPerPage: 1, imageFit: "FIT" } },
      { id: "sld", title: "SLD Layout", page: { pageBreak: "FULL_PAGE", orientation: "LANDSCAPE" } },
      { id: "certificate" },
    ],
  },
  {
    id: "SBIN_MUMBAI", bankIfsc: "SBIN", name: "SBI — Mumbai Metro LHO format", source: "SBI Mumbai report.pdf (10 pages)",
    settings: { reportTitle: "Electrical Safety Audit Report", yearFormat: "FY", annexureNumbering: "ROMAN", answerStyle: "YES_NO_UPPER", remarksHeading: "Remarks",
      bankLogoOnCover: true },
    sections: [
      { id: "riskSummary", title: "Electrical Safety Audit Report", page: FULL },
      { id: "annexure1", title: "Proforma for Electrical Audit", page: NEW },
      { id: "annexure2", title: "Electrical Audit Checklist", page: FLOW },
      { id: "recommendations", title: "Summary of Observations", condition: "ALWAYS", page: NEW },
      { id: "loadsheet", title: "Connected Electrical Load Sheet", page: NEW },
      { id: "assetRegister", title: "UPS, AC, DG Set & Lighting Details", page: NEW },
      { id: "meter", title: "Measured Values of Voltage, Current, Frequency and Power Factor", page: NEW },
      { id: "certificate", page: { pageBreak: "FLOW", keepTogether: true } },
      { id: "htAnnexure", title: "Additional Points for Buildings Having Own HT Connection / Substation", page: NEW },
      { id: "sld", page: FULL },
      { id: "layout", page: FULL },
      { id: "photos", title: "Irregular Photos of the Branch", page: { pageBreak: "NEW_PAGE", imagesPerPage: 4 } },
      { id: "ebill", title: "Three Months Electricity Bills", page: { pageBreak: "FULL_PAGE", imagesPerPage: 1 } },
    ],
  },
  {
    id: "CNRB", bankIfsc: "CNRB", name: "Canara Bank — Circle format", source: "CANARA ITARSI.pdf (14 pages)",
    settings: { reportTitle: "Electrical Audit Report", yearFormat: "CY", annexureNumbering: "NONE", remarksHeading: "Rectification Recommended",
      showRiskLevelOnCover: true, coverHierarchy: ["Region / RBO", "Circle / Zone / LHO"] },
    sections: [
      { id: "cover", page: FULL },
      { id: "attendance", page: FULL },
      { id: "overview", title: "Branch / Office Overview", page: NEW },
      { id: "loadAnalysis", page: FLOW },
      { id: "annexure2", title: "Electrical Safety Particulars", page: FLOW },
      { id: "meter", title: "Meter Details", page: FLOW },
      { id: "ac", page: FLOW },
      { id: "dg", page: FLOW },
      { id: "riskScore", title: "Incoming Main Technical Score Chart", page: FLOW },
      { id: "earthing", page: FLOW },
      { id: "ups", page: FLOW },
      { id: "lux", page: FLOW },
      { id: "loadsheet", title: "Electrical Load Details", page: FLOW },
      { id: "thermo", title: "Photographs of Thermal Image", page: { pageBreak: "FLOW", imagesPerPage: 2 } },
      { id: "samplepics", title: "Photographs of Main Electric Panels, UPS Room, Condition of Electric Wiring", page: { pageBreak: "NEW_PAGE", imagesPerPage: 6 } },
      { id: "recommendations", title: "Special Observations and Tentative Estimated Cost of Compliance Work", page: NEW },
      { id: "sld", page: { pageBreak: "FULL_PAGE", orientation: "PORTRAIT" } },
      { id: "layout", page: FULL },
    ],
  },
  {
    id: "MAHB", bankIfsc: "MAHB", name: "Bank of Maharashtra — numbered sections", source: "BoM Sample.pdf (12 pages)",
    settings: { reportTitle: "Electrical Audit Report", yearFormat: "CY", annexureNumbering: "NONE", numberSections: true, coverHierarchy: ["Circle / Zone / LHO"] },
    sections: [
      { id: "cover", page: FULL },
      { id: "attendance", page: FULL },
      { id: "overview", title: "General Information", page: NEW },
      { id: "supply", title: "Electrical Supply Details" },
      { id: "earthing", title: "Earthing System" },
      { id: "equipment", title: "Protective & Switching Devices" },
      { id: "performance", title: "Performance Assessment" },
      { id: "powerQuality", title: "Power Factor (Reactive Power Compensation / Harmonics)" },
      { id: "otherRisks", title: "Other Electrical Risk" },
      { id: "loadsheet", title: "Details of Electrical Equipment", page: FLOW },
      { id: "samplepics", title: "Photographs of Main Electric Panels, UPS Room, Condition of Electric Wiring", page: { pageBreak: "NEW_PAGE", imagesPerPage: 4 } },
      { id: "thermo", page: { pageBreak: "NEW_PAGE", imagesPerPage: 1 } },
      { id: "suggestions", title: "General Suggestion to be Followed in Routine Working", page: FULL },
      { id: "recommendations", title: "Summary (Observations / Recommendations)", page: NEW },
      { id: "sld", title: "Single Line Diagram of Electrical Distribution", page: { pageBreak: "FULL_PAGE", orientation: "LANDSCAPE" } },
    ],
  },
  {
    id: "PSIB", bankIfsc: "PSIB", name: "Punjab & Sind Bank — Annexure-A format", source: "PSB SAMPLE.pdf (Zonal Office, 16 pages)",
    settings: { reportTitle: "Electrical Audit Report", yearFormat: "CY", annexureNumbering: "ALPHA", coverHierarchy: ["Circle / Zone / LHO"] },
    sections: [
      { id: "cover", page: FULL },
      { id: "attendance", page: FULL },
      { id: "overview", title: "General Information", isAnnexure: true, page: NEW },
      { id: "supply", title: "Electric Supply Detail" },
      { id: "equipment", title: "Details of Electrical Equipment" },
      { id: "loadsheet", title: "Details of Other Electrical Equipment", page: FLOW },
      { id: "performance", title: "UPS, DG & AC Condition" },
      { id: "otherRisks", title: "Other Electrical Risk" },
      { id: "samplepics", title: "Photographs of Main Electric Panels, UPS Room, Condition of Electric Wiring, Branch Main Picture", page: { pageBreak: "NEW_PAGE", imagesPerPage: 4 } },
      { id: "ebill", title: "Electricity Bill: Proof of Sanctioned Load", page: { pageBreak: "FULL_PAGE", imagesPerPage: 1 } },
      { id: "thermo", page: { pageBreak: "NEW_PAGE", imagesPerPage: 1 } },
      { id: "suggestions", title: "General Suggestion to be Followed in Routine Working", page: NEW },
      { id: "recommendations", title: "Special Observations and Tentative BOQ of Compliance Work", page: FLOW },
      { id: "sld", title: "Macro SLD Layout of Electrical Distribution", page: { pageBreak: "FULL_PAGE", orientation: "LANDSCAPE" } },
    ],
  },
  {
    id: "UBIN", bankIfsc: "UBIN", name: "Union Bank — Safety & Energy Audit format", source: "UBI Report Format.pdf (7 pages)",
    settings: { reportTitle: "Electrical Safety and Energy Audit Report", bankLogoOnCover: false, bankLogoInHeader: true, footerText: "Classification: Public",
      pageNumbering: "PAGE_X_OF_Y", answerStyle: "YES_NO", remarksHeading: "Remarks / Defects / Observations", annexureNumbering: "NONE", coverHierarchy: ["Region / RBO"] },
    sections: [
      { id: "overview", title: "Electrical Safety and Energy Audit Report", page: FLOW },
      { id: "annexure2", title: "Inspection Checklist", page: FLOW },
      { id: "meter", title: "Meter and Distribution Panels Readings", page: NEW },
      { id: "ups", page: FLOW },
      { id: "loadsheet", page: NEW },
      { id: "sld", title: "Macro SLD Layout of Electrical Distribution", page: { pageBreak: "FULL_PAGE", orientation: "PORTRAIT" } },
      { id: "recommendations", title: "Observations Summary", condition: "ALWAYS", page: NEW },
      { id: "certificate", title: "Signature of Field Electrical Consultant & Branch Representative", page: { pageBreak: "FLOW", keepTogether: true } },
    ],
  },
];

export const getFormat = (id: string) => REPORT_FORMATS.find(f => f.id === id) ?? REPORT_FORMATS[0];

/** Formats offered for a bank: its own first, then the standard one. */
export const formatsForBank = (ifsc: string) => [
  ...REPORT_FORMATS.filter(f => f.bankIfsc === ifsc),
  ...REPORT_FORMATS.filter(f => f.bankIfsc === null),
];

export const defaultFormatId = (ifsc: string) => formatsForBank(ifsc)[0].id;

export function settingsForFormat(formatId: string): ReportFormatSettings {
  return cloneSettings({ ...DEFAULT_SETTINGS, ...getFormat(formatId).settings });
}

/**
 * Listed sections in format order (visible), then every other section hidden.
 * Pinned sections (Certified Auditor) are always included and always last.
 */
export function blocksForFormat(formatId: string): ReportBlock[] {
  const catalog = cloneBlocks(DEFAULT_BLOCKS);
  const byId = Object.fromEntries(catalog.map(b => [b.id, b]));
  const listed = getFormat(formatId).sections.filter(s => byId[s.id]).map<ReportBlock>(s => {
    const b = byId[s.id];
    return {
      ...b, visible: true,
      customTitle: s.title,
      isAnnexure: s.isAnnexure ?? b.isAnnexure,
      condition: s.condition ?? b.condition,
      page: { ...b.page, ...s.page },
    };
  });
  const used = new Set(listed.map(b => b.id));
  const rest = catalog.filter(b => !used.has(b.id)).map(b => ({ ...b, visible: b.pinned === "LAST" }));
  return enforcePinned([...listed, ...rest]);
}

export const settingsForBank = (ifsc: string) => settingsForFormat(defaultFormatId(ifsc));
export const blocksForBank   = (ifsc: string) => blocksForFormat(defaultFormatId(ifsc));
