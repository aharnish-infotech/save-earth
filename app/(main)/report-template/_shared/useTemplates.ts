"use client";

import { useMemo } from "react";
import { BankMaster, DEFAULT_BANKS, useBankMaster } from "@/lib/data/banks";
import { unitLabel } from "@/lib/data/org-units";
import { ReportTemplateRecord, describeScope } from "./model";
import { useTemplateRecords } from "./templateStore";

export interface TemplateView extends ReportTemplateRecord {
  bankMaster: BankMaster;
  /** Legacy display fields kept so list/view screens stay simple. */
  bank: string; bankCode: string; bankColor: string;
  circle: string;        // human scope label, e.g. "LHO Ahmedabad, LHO Bhopal +1 more"
}

const fallbackBank = (ifsc: string): BankMaster =>
  DEFAULT_BANKS.find(b => b.ifscCode === ifsc) ?? { ...DEFAULT_BANKS[0], name: ifsc, shortName: ifsc, ifscCode: ifsc };

export function toTemplateView(t: ReportTemplateRecord, banks: BankMaster[]): TemplateView {
  const bankMaster = banks.find(b => b.ifscCode === t.bankIfsc) ?? fallbackBank(t.bankIfsc);
  return {
    ...t, bankMaster,
    bank: bankMaster.name, bankCode: bankMaster.shortName, bankColor: bankMaster.brandColor,
    circle: describeScope(t.unitCodes, code => unitLabel(t.bankIfsc, code)),
  };
}

/** Report templates joined with the live Bank Master (name, colour, logo). */
export function useTemplateViews(): TemplateView[] {
  const [banks] = useBankMaster();
  const records = useTemplateRecords();
  return useMemo(() => records.map(t => toTemplateView(t, banks)), [records, banks]);
}
