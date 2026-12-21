"use client";

// Mapped-office overrides for report templates — localStorage stand-in for
// `report_template_units` until the API is wired
// (PUT /api/v1/report-templates/:id/units, DELETE …/units/:orgUnitId).
// Removing an office on the View page frees it in every New/Edit dropdown.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ReportTemplateRecord, SEED_TEMPLATES } from "./model";

const STORAGE_KEY  = "orbit_report_template_units_v1";
const CHANGE_EVENT = "orbit:report-template-units-changed";

type UnitOverrides = Record<string, string[]>;   // templateId → unit codes

function readOverrides(): UnitOverrides {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as UnitOverrides; }
  catch { return {}; }
}

function writeOverrides(next: UnitOverrides) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Seed templates with the latest saved office mappings applied. */
export function useTemplateRecords(): ReportTemplateRecord[] {
  const [overrides, setOverrides] = useState<UnitOverrides>({});

  useEffect(() => {
    const sync = () => setOverrides(readOverrides());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return useMemo(
    () => SEED_TEMPLATES.map(t => (overrides[t.id] ? { ...t, unitCodes: overrides[t.id] } : t)),
    [overrides],
  );
}

/** Persist a template's mapped offices. */
export function useSaveTemplateUnits() {
  return useCallback((templateId: string, unitCodes: string[]) => {
    writeOverrides({ ...readOverrides(), [templateId]: unitCodes });
  }, []);
}
