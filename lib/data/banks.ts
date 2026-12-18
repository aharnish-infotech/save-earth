// ORBIT Compliance ERP — Bank Master (single source of truth)
//
// Every screen that shows a bank (Banks master, Report Templates, printed
// reports) reads from here, so a logo uploaded once in Banking Structure →
// Banks flows automatically into report templates and the generated PDF.
//
// Persistence: localStorage stand-in for the `banks` table until the API is
// wired. In production `logoUrl` is a presigned URL resolved from `logo_key`
// (S3 / MinIO); the UI contract does not change.

import { useCallback, useEffect, useState } from "react";

export type BankStatus = "Active" | "Inactive";

export interface BankMaster {
  id:         string;        // UUID — DB primary key
  bankCode:   string;        // "BNK-001" — display reference code
  name:       string;        // "State Bank of India"
  shortName:  string;        // "SBI" — used in report headers / fallback logo tile
  ifscCode:   string;        // 4-char IFSC prefix, e.g. "SBIN"
  hq:         string;
  state:      string;
  branches:   number;        // derived count — never user-editable
  status:     BankStatus;
  brandColor: string;        // hex, used for accents on report + fallback tile
  logoUrl:    string | null; // data URL today; presigned CDN URL in production
}

export const LOGO_ACCEPT    = "image/png,image/jpeg,image/svg+xml,image/webp";
export const LOGO_MAX_BYTES = 512 * 1024;
const LOGO_MIME_TYPES       = LOGO_ACCEPT.split(",");

const STORAGE_KEY  = "orbit_bank_master_v1";
const CHANGE_EVENT = "orbit:bank-master-changed";

// Deterministic ids for seed rows keep SSR and client renders identical.
const seed = (
  n: number, name: string, shortName: string, ifscCode: string,
  hq: string, state: string, brandColor: string,
): BankMaster => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  bankCode: `BNK-${String(n).padStart(3, "0")}`,
  name, shortName, ifscCode, hq, state, brandColor,
  branches: 0, status: "Active", logoUrl: null,
});

export const DEFAULT_BANKS: BankMaster[] = [
  seed(1,  "State Bank of India",   "SBI",      "SBIN", "Mumbai",    "Maharashtra", "#22409a"),
  seed(2,  "HDFC Bank",             "HDFC",     "HDFC", "Mumbai",    "Maharashtra", "#004c8f"),
  seed(3,  "ICICI Bank",            "ICICI",    "ICIC", "Mumbai",    "Maharashtra", "#ae282e"),
  seed(4,  "Axis Bank",             "AXIS",     "UTIB", "Mumbai",    "Maharashtra", "#97144d"),
  seed(5,  "Bank of Baroda",        "BOB",      "BARB", "Vadodara",  "Gujarat",     "#f15a22"),
  seed(6,  "Punjab National Bank",  "PNB",      "PUNB", "New Delhi", "Delhi",       "#a2195b"),
  seed(7,  "Canara Bank",           "CANARA",   "CNRB", "Bengaluru", "Karnataka",   "#0091d5"),
  seed(8,  "Union Bank of India",   "UBI",      "UBIN", "Mumbai",    "Maharashtra", "#d71920"),
  seed(9,  "Bank of India",         "BOI",      "BKID", "Mumbai",    "Maharashtra", "#f58220"),
  seed(10, "Bank of Maharashtra",   "BOM",      "MAHB", "Pune",      "Maharashtra", "#0b4f9c"),
  seed(11, "Central Bank of India", "CBI",      "CBIN", "Mumbai",    "Maharashtra", "#c8102e"),
  seed(12, "Indian Bank",           "IB",       "IDIB", "Chennai",   "Tamil Nadu",  "#1e3a8a"),
  seed(13, "IDBI Bank",             "IDBI",     "IBKL", "Mumbai",    "Maharashtra", "#00836c"),
  seed(14, "Kotak Mahindra Bank",   "KOTAK",    "KKBK", "Mumbai",    "Maharashtra", "#ed1c24"),
  seed(15, "IndusInd Bank",         "INDUSIND", "INDB", "Pune",      "Maharashtra", "#8b1d41"),
  seed(16, "Yes Bank",              "YES",      "YESB", "Mumbai",    "Maharashtra", "#0054a6"),
  seed(17, "UCO Bank",              "UCO",      "UCBA", "Kolkata",   "West Bengal", "#0f5aa8"),
  seed(18, "Punjab & Sind Bank",    "PSB",      "PSIB", "New Delhi", "Delhi",       "#00843d"),
];

// ── Persistence ────────────────────────────────────────────────────────────────
export function getBankMaster(): BankMaster[] {
  if (typeof window === "undefined") return DEFAULT_BANKS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as BankMaster[];
  } catch { /* corrupted cache — fall back to defaults */ }
  return DEFAULT_BANKS;
}

export function saveBankMaster(banks: BankMaster[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(banks));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    throw new Error("Could not save bank master — browser storage is full. Use a smaller logo.");
  }
}

/**
 * Shared bank master state. Starts from the seed (identical on server and
 * client), then hydrates from storage and stays in sync across tabs/pages.
 */
export function useBankMaster(): [BankMaster[], (next: BankMaster[]) => void] {
  const [banks, setBanks] = useState<BankMaster[]>(DEFAULT_BANKS);

  useEffect(() => {
    const sync = () => setBanks(getBankMaster());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Persist first so a failed write (e.g. storage quota) never leaves the UI out of sync.
  const update = useCallback((next: BankMaster[]) => {
    saveBankMaster(next);
    setBanks(next);
  }, []);

  return [banks, update];
}

export const findBankByIfsc = (banks: BankMaster[], ifscCode: string) =>
  banks.find(b => b.ifscCode === ifscCode);

// ── Logo handling ──────────────────────────────────────────────────────────────
/** Validates and reads a logo file. Rejects with a user-facing message. */
export function readLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!LOGO_MIME_TYPES.includes(file.type)) {
      reject(new Error("Logo must be PNG, JPG, SVG or WEBP."));
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      reject(new Error(`Logo must be under ${LOGO_MAX_BYTES / 1024} KB (this file is ${Math.round(file.size / 1024)} KB).`));
      return;
    }
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the logo file."));
    reader.readAsDataURL(file);
  });
}
