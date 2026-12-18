// ORBIT Compliance ERP — Bank organisation units (every hierarchy level).
//
// Report templates can be mapped to an office at ANY level of a bank's
// hierarchy — HO, LHO / Zone, AO / Circle, RBO / Region, down to a single
// Branch. Level names and order come from the Bank Hierarchy config
// (lib/bank-hierarchy-store); banks without a config use HO → ZO → RO → Branch.
//
// In production this is a query on `org_units` (same shape); codes are unique
// within a bank.

import { DEFAULT_BANK_CONFIGS } from "@/lib/bank-hierarchy-store";

export interface OrgLevelInfo { code: string; name: string; short: string; order: number }

export interface OrgUnitOption {
  code: string;            // unique within the bank, e.g. "LHO-AHM"
  name: string;            // "Ahmedabad"
  level: string;           // "LHO"
  levelName: string;       // "Local Head Office"
  levelOrder: number;      // 1 = HO … n = Branch
  parentCode: string | null;
}

const FALLBACK_LEVELS: OrgLevelInfo[] = [
  { code: "HO",     name: "Head Office",     short: "HO",     order: 1 },
  { code: "ZO",     name: "Zonal Office",    short: "ZO",     order: 2 },
  { code: "RO",     name: "Regional Office", short: "RO",     order: 3 },
  { code: "BRANCH", name: "Branch",          short: "Branch", order: 4 },
];

// Short display names for the long hierarchy labels ("Local Head Office (LHO) / Zonal Office (ZO)" → "Local Head Office").
const tidy = (name: string) => name.split(" / ")[0].replace(/\s*\([^)]*\)\s*/g, "").trim();

export function getBankLevels(ifscCode: string): OrgLevelInfo[] {
  const cfg = DEFAULT_BANK_CONFIGS.find(c => c.code === ifscCode);
  if (!cfg) return FALLBACK_LEVELS;
  return [...cfg.levels]
    .sort((a, b) => a.order - b.order)
    .map(l => ({ code: l.code, name: tidy(l.name), short: l.code === "BRANCH" ? "Branch" : l.code, order: l.order }));
}

/** "HO / LHO / AO / RBO / Branch" — used in field hints. */
export const getLevelPath = (ifscCode: string) => getBankLevels(ifscCode).map(l => l.short).join(" / ");

// ── Seed units ────────────────────────────────────────────────────────────────
type Seed = [code: string, name: string, level: string, parent: string | null];

const SBIN: Seed[] = [
  ["HO", "Corporate Centre, Mumbai", "HO", null],
  ["LHO-AMR", "Amaravati", "LHO", "HO"], ["LHO-AHM", "Ahmedabad", "LHO", "HO"], ["LHO-BLR", "Bengaluru", "LHO", "HO"],
  ["LHO-BHO", "Bhopal", "LHO", "HO"], ["LHO-BHU", "Bhubaneswar", "LHO", "HO"], ["LHO-CHD", "Chandigarh", "LHO", "HO"],
  ["LHO-CHE", "Chennai", "LHO", "HO"], ["LHO-DEL", "New Delhi", "LHO", "HO"], ["LHO-GUW", "Guwahati", "LHO", "HO"],
  ["LHO-HYD", "Hyderabad", "LHO", "HO"], ["LHO-JAI", "Jaipur", "LHO", "HO"], ["LHO-KOL", "Kolkata", "LHO", "HO"],
  ["LHO-LKO", "Lucknow", "LHO", "HO"], ["LHO-BOM", "Mumbai Metro", "LHO", "HO"], ["LHO-MAH", "Maharashtra", "LHO", "HO"],
  ["LHO-PAT", "Patna", "LHO", "HO"], ["LHO-TVM", "Thiruvananthapuram", "LHO", "HO"],
  ["AO-AHM", "Ahmedabad", "AO", "LHO-AHM"], ["AO-SUR", "Surat", "AO", "LHO-AHM"], ["AO-BHO", "Bhopal", "AO", "LHO-BHO"],
  ["AO-IND", "Indore", "AO", "LHO-BHO"], ["AO-CHD", "Chandigarh", "AO", "LHO-CHD"], ["AO-AMR", "Amritsar", "AO", "LHO-CHD"],
  ["RBO-AHM3", "RBO-3 Ahmedabad", "RBO", "AO-AHM"], ["RBO-SUR1", "RBO-1 Surat", "RBO", "AO-SUR"],
  ["RBO-BHO1", "RBO-1 Bhopal", "RBO", "AO-BHO"], ["RBO-IND2", "RBO-2 Indore", "RBO", "AO-IND"],
  ["BR-05306", "Paldi (05306)", "BRANCH", "RBO-AHM3"], ["BR-04439", "CCG RO Gujarat (04439)", "BRANCH", "RBO-AHM3"],
  ["BR-00519", "Bodakdev (00519)", "BRANCH", "RBO-AHM3"], ["BR-30200", "MP Nagar (30200)", "BRANCH", "RBO-BHO1"],
];

const CNRB: Seed[] = [
  ["HO", "Head Office, Bengaluru", "HO", null],
  ["ZO-BLR", "Bengaluru", "ZO", "HO"], ["ZO-BHO", "Bhopal", "ZO", "HO"], ["ZO-CHN", "Chennai", "ZO", "HO"],
  ["ZO-DEL", "New Delhi", "ZO", "HO"], ["ZO-HYD", "Hyderabad", "ZO", "HO"], ["ZO-KOL", "Kolkata", "ZO", "HO"],
  ["ZO-LKO", "Lucknow", "ZO", "HO"], ["ZO-MUM", "Mumbai", "ZO", "HO"],
  ["RO-BLR", "Bengaluru", "RO", "ZO-BLR"], ["RO-MNG", "Mangaluru", "RO", "ZO-BLR"], ["RO-BHO1", "Bhopal 1", "RO", "ZO-BHO"],
  ["RO-BHO2", "Bhopal 2", "RO", "ZO-BHO"], ["RO-CHN", "Chennai", "RO", "ZO-CHN"], ["RO-MRT", "Meerut", "RO", "ZO-LKO"],
  ["BR-2382", "Itarsi (2382)", "BRANCH", "RO-BHO1"], ["BR-0199", "Meerut Abu Lane (0199)", "BRANCH", "RO-MRT"],
];

/** Banks without detailed seed data: HO + zones (+ a region each). */
const zones = (hoName: string, list: [string, string][]): Seed[] => [
  ["HO", hoName, "HO", null],
  ...list.map(([code, name]): Seed => [`ZO-${code}`, name, "ZO", "HO"]),
  ...list.map(([code, name]): Seed => [`RO-${code}1`, `${name} Region 1`, "RO", `ZO-${code}`]),
];

const SEEDS: Record<string, Seed[]> = {
  SBIN, CNRB,
  BARB: zones("Head Office, Vadodara", [["AHM", "Ahmedabad"], ["BLR", "Bengaluru"], ["BHO", "Bhopal"], ["CHN", "Chennai"], ["DEL", "New Delhi"], ["HYD", "Hyderabad"], ["KOL", "Kolkata"], ["LKO", "Lucknow"], ["MUM", "Mumbai"], ["PAT", "Patna"], ["VAD", "Vadodara"]]),
  UCBA: zones("Head Office, Kolkata",  [["BLR", "Bengaluru"], ["CHN", "Chennai"], ["DEL", "New Delhi"], ["HYD", "Hyderabad"], ["KOL", "Kolkata"], ["MUM", "Mumbai"]]),
  PUNB: zones("Head Office, New Delhi",[["AMR", "Amritsar"], ["BLR", "Bengaluru"], ["CHD", "Chandigarh"], ["CHN", "Chennai"], ["DEL", "New Delhi"], ["HYD", "Hyderabad"], ["JAI", "Jaipur"], ["KOL", "Kolkata"], ["LKO", "Lucknow"], ["MUM", "Mumbai"], ["PAT", "Patna"]]),
  IDIB: zones("Corporate Office, Chennai", [["CHN", "Chennai"], ["CBE", "Coimbatore"], ["DEL", "New Delhi"], ["MDU", "Madurai"], ["MUM", "Mumbai"], ["TRY", "Tiruchirappalli"]]),
  MAHB: zones("Head Office, Pune",     [["BHO", "Bhopal"], ["DEL", "New Delhi"], ["MUM", "Mumbai"], ["NAG", "Nagpur"], ["NOI", "Noida"], ["PUN", "Pune"]]),
  PSIB: zones("Head Office, New Delhi",[["BAR", "Bareilly"], ["CHD", "Chandigarh"], ["DEL", "New Delhi"], ["JAL", "Jalandhar"], ["LDH", "Ludhiana"], ["MUM", "Mumbai"]]),
  UBIN: zones("Central Office, Mumbai",[["BLN", "Bengaluru North"], ["BLS", "Bengaluru South"], ["BHO", "Bhopal"], ["HYD", "Hyderabad"], ["MUM", "Mumbai"], ["PUN", "Pune"]]),
};

const cache: Record<string, OrgUnitOption[]> = {};

/** All units of a bank, ordered HO → … → Branch, then by name. */
export function getBankOrgUnits(ifscCode: string): OrgUnitOption[] {
  if (cache[ifscCode]) return cache[ifscCode];
  const levels = getBankLevels(ifscCode);
  const byCode = Object.fromEntries(levels.map(l => [l.code, l]));
  const units = (SEEDS[ifscCode] ?? []).map(([code, name, level, parentCode]) => ({
    code, name, level, parentCode,
    levelName:  byCode[level]?.name  ?? level,
    levelOrder: byCode[level]?.order ?? 99,
  }));
  units.sort((a, b) => a.levelOrder - b.levelOrder || a.name.localeCompare(b.name));
  cache[ifscCode] = units;
  return units;
}

/** [unit, parent, grand-parent, …, HO] — used to resolve the most specific template. */
export function getAncestorChain(ifscCode: string, unitCode: string): string[] {
  const byCode = Object.fromEntries(getBankOrgUnits(ifscCode).map(u => [u.code, u]));
  const chain: string[] = [];
  let cur: string | null = unitCode;
  while (cur && byCode[cur] && !chain.includes(cur)) { chain.push(cur); cur = byCode[cur].parentCode; }
  return chain;
}

/** "LHO Ahmedabad" — level short code + name. */
export function unitLabel(ifscCode: string, unitCode: string): string {
  const u = getBankOrgUnits(ifscCode).find(x => x.code === unitCode);
  if (!u) return unitCode;
  return u.level === "HO" ? `HO — ${u.name}` : u.level === "BRANCH" ? `Branch ${u.name}` : `${u.level} ${u.name}`;
}
