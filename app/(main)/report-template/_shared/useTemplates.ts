"use client";

import { useMemo } from "react";
import { BankMaster, DEFAULT_BANKS, useBankMaster } from "@/lib/data/banks";
import { getBankCircles, getCircleLevelLabel } from "@/lib/data/bank-circles";
import { ReportTemplateRecord, SEED_TEMPLATES, describeScope } from "./model";

export interface TemplateView extends ReportTemplateRecord {
  bankMaster: BankMaster;
  /** Legacy display fields kept so list/view screens stay simple. */
  bank: string; bankCode: string; bankColor: string;
  circle: string;        // human scope label, e.g. "All LHOs" / "Ahmedabad, Bhopal +1 more"
}

const fallbackBank = (ifsc: string): BankMaster =>
  DEFAULT_BANKS.find(b => b.ifscCode === ifsc) ?? { ...DEFAULT_BANKS[0], name: ifsc, shortName: ifsc, ifscCode: ifsc };

export function toTemplateView(t: ReportTemplateRecord, banks: BankMaster[]): TemplateView {
  const bankMaster = banks.find(b => b.ifscCode === t.bankIfsc) ?? fallbackBank(t.bankIfsc);
  const names = Object.fromEntries(getBankCircles(t.bankIfsc).map(c => [c.code, c.name]));
  return {
    ...t, bankMaster,
    bank: bankMaster.name, bankCode: bankMaster.shortName, bankColor: bankMaster.brandColor,
    circle: describeScope(t.scope, names, getCircleLevelLabel(t.bankIfsc).short),
  };
}

/** Report templates joined with the live Bank Master (name, colour, logo). */
export function useTemplateViews(): TemplateView[] {
  const [banks] = useBankMaster();
  return useMemo(() => SEED_TEMPLATES.map(t => toTemplateView(t, banks)), [banks]);
}
