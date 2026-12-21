// Report constants shared by the web report view and the PDF renderer.
// One place to change company details, risk colours and the file-name rule.

export const COMPANY_INFO = {
  name:     "SAVE EARTH ENERGY PRIVATE LIMITED",
  tagline:  "BEE CERTIFIED ENERGY AUDITOR, CONSULTANT FOR NRE, ELECTRICAL PROJECTS",
  address:  "B-66 Kasturba Nagar, Bhopal - 462023",
  phone:    "0755 - 4206768",            // W49 — landline only, no mobile number
  email:    "esa@savearthenergy.com",    // W49
} as const;

/** The only risk levels in the system (W70 — there is no CRITICAL). */
export const RISK_LEVELS = ["LOW", "MEDIUM", "HIGH"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

/** Risk label text colours in the report (W58). Observation text itself stays black (W61). */
export const RISK_COLOURS: Record<RiskLevel, string> = {
  LOW:    "#000000",
  MEDIUM: "#FF8C00",
  HIGH:   "#CC0000",
};

export const RISK_ROW_LABELS: Record<RiskLevel, string> = {
  LOW:    "All the Electrical installations are under safety limits",
  MEDIUM: "Requires improvement on Electrical safety aspects",
  HIGH:   "Immediate action to be taken on Electrical installations",
};

/**
 * Finalised report file name (W47): BANK_CODE_BRNAME.pdf
 * BANK = bank short name, CODE = last 6 chars of IFSC, BRNAME = branch name
 * with special characters removed and spaces as underscores.
 */
export function generateReportFileName(input: { bankShortName: string; ifsc: string; branchName: string }): string {
  const bank   = input.bankShortName.trim().toUpperCase();
  const code   = input.ifsc.trim().slice(-6).toUpperCase();
  const brName = input.branchName.replace(/[^a-zA-Z0-9 ]/g, "").trim().replace(/\s+/g, "_");
  return `${bank}_${code}_${brName}.pdf`;
}
