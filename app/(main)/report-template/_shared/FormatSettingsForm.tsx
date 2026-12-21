"use client";

import React from "react";
import Link from "next/link";
import BankLogo from "@/components/banks/BankLogo";
import type { BankMaster } from "@/lib/data/banks";
import { getBankOrgUnits } from "@/lib/data/org-units";
import {
  ANNEXURE_LABELS, ANSWER_STYLE_LABELS, AnnexureNumbering, AnswerStyle, COVER_HIERARCHY_OPTIONS,
  DEFAULT_PARAMETER_RANGES, EMPTY_WORK_ORDER, PAGE_NUMBERING_LABELS, PageNumbering, REPORT_TITLE_PRESETS,
  ReportFormatSettings, WorkOrderRef,
} from "./model";

// ── Small building blocks ────────────────────────────────────────────────────
const LBL: React.CSSProperties = { display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" };
const INP: React.CSSProperties = { width:"100%", border:"1px solid #e5e7eb", borderRadius:8, padding:"8px 11px", fontSize:13, color:"#111827", outline:"none", background:"#fff", boxSizing:"border-box" };

function Section({ icon, color, title, hint, children }: { icon: string; color: string; title: string; hint: string; children: React.ReactNode }) {
  return (
    <section style={{ background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", marginBottom:16, overflow:"hidden" }}>
      <header style={{ display:"flex", alignItems:"center", gap:10, padding:"14px 18px", borderBottom:"1px solid #f3f4f6" }}>
        <span style={{ width:32, height:32, borderRadius:9, background:`${color}14`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <i className={icon} style={{ color, fontSize:16 }}/>
        </span>
        <span>
          <span style={{ display:"block", fontSize:14, fontWeight:800, color:"#111827" }}>{title}</span>
          <span style={{ display:"block", fontSize:11, color:"#9ca3af" }}>{hint}</span>
        </span>
      </header>
      <div style={{ padding:"16px 18px", display:"flex", flexDirection:"column", gap:14 }}>{children}</div>
    </section>
  );
}

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      style={{ display:"flex", alignItems:"center", gap:12, width:"100%", textAlign:"left", background:"transparent", border:"none", padding:0, cursor:"pointer" }}>
      <span style={{ width:36, height:20, borderRadius:20, background: on ? "#16a34a" : "#d1d5db", position:"relative", flexShrink:0, transition:"background 0.2s" }}>
        <span style={{ position:"absolute", top:2, left: on ? 18 : 2, width:16, height:16, borderRadius:"50%", background:"#fff", boxShadow:"0 1px 2px rgba(0,0,0,0.2)", transition:"left 0.2s" }}/>
      </span>
      <span>
        <span style={{ display:"block", fontSize:13, fontWeight:600, color:"#111827" }}>{label}</span>
        {hint && <span style={{ display:"block", fontSize:11, color:"#9ca3af" }}>{hint}</span>}
      </span>
    </button>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden" }}>
      {(Object.keys(options) as T[]).map((k, i, arr) => (
        <button type="button" key={k} onClick={() => onChange(k)} aria-pressed={value === k}
          style={{ flex:1, padding:"8px 6px", border:"none", borderRight: i < arr.length - 1 ? "1px solid #e5e7eb" : "none", cursor:"pointer", fontSize:12, fontWeight:700,
            background: value === k ? "#111827" : "#fff", color: value === k ? "#fff" : "#374151" }}>
          {options[k]}
        </button>
      ))}
    </div>
  );
}

// ── Main form ────────────────────────────────────────────────────────────────
interface Props {
  bank: BankMaster;
  unitCodes: string[];   // mapped offices — drives per-office work orders
  settings: ReportFormatSettings;
  onChange: (next: ReportFormatSettings) => void;
}

export default function FormatSettingsForm({ bank, unitCodes, settings: s, onChange }: Props) {
  const set = <K extends keyof ReportFormatSettings>(key: K, value: ReportFormatSettings[K]) => onChange({ ...s, [key]: value });
  const mappedUnits = getBankOrgUnits(bank.ifscCode).filter(u => unitCodes.includes(u.code));

  const setWorkOrder = (unitCode: string | null, patch: Partial<WorkOrderRef>) => {
    if (unitCode === null) { set("workOrderDefault", { ...s.workOrderDefault, ...patch }); return; }
    const current = s.workOrderByUnit[unitCode] ?? { ...EMPTY_WORK_ORDER };
    set("workOrderByUnit", { ...s.workOrderByUnit, [unitCode]: { ...current, ...patch } });
  };

  const setRange = (key: string, field: "min" | "max", value: string) =>
    set("parameterRanges", s.parameterRanges.map(r => r.key === key ? { ...r, [field]: value } : r));

  const year = new Date().getFullYear();
  const yearText = s.yearFormat === "FY" ? `${year}-${String(year + 1).slice(2)}` : String(year);

  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 300px", gap:20, alignItems:"start" }}>
      <div>
        {/* Branding */}
        <Section icon="ri-palette-line" color="#2563eb" title="Branding" hint="Bank logo is read from the Bank Master — upload it once there">
          <div style={{ display:"flex", alignItems:"center", gap:14, padding:12, border:"1px solid #e5e7eb", borderRadius:10, background:"#fafafa" }}>
            <BankLogo bank={bank} size={48}/>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:13, fontWeight:700, color:"#111827" }}>{bank.name}</div>
              {bank.logoUrl
                ? <div style={{ fontSize:11, color:"#16a34a", fontWeight:600 }}><i className="ri-checkbox-circle-fill"/> Logo linked from Bank Master</div>
                : <div style={{ fontSize:11, color:"#d97706", fontWeight:600 }}><i className="ri-error-warning-line"/> No logo uploaded — report will print the short name tile</div>}
            </div>
            <Link href="/banks" style={{ fontSize:12, fontWeight:700, color:"#2563eb", textDecoration:"none", border:"1px solid #bfdbfe", background:"#eff6ff", borderRadius:7, padding:"6px 12px" }}>
              {bank.logoUrl ? "Change in Bank Master" : "Upload in Bank Master"}
            </Link>
          </div>
          <Toggle on={s.bankLogoOnCover} onChange={v => set("bankLogoOnCover", v)} label="Bank logo on cover page"/>
          <Toggle on={s.bankLogoInHeader} onChange={v => set("bankLogoInHeader", v)} label="Bank logo in header of every page" hint="Some banks (e.g. Union Bank) require their logo on each page"/>
          <Toggle on={s.companyLetterhead} onChange={v => set("companyLetterhead", v)} label="Auditor company letterhead on inner pages"/>
          <Toggle on={s.companySealInFooter} onChange={v => set("companySealInFooter", v)} label="Company seal in page footer"/>
        </Section>

        {/* Cover */}
        <Section icon="ri-file-shield-2-line" color="#7c3aed" title="Cover Page" hint="Title, year and controlling offices printed on page 1">
          <div>
            <label style={LBL}>Report Title</label>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:8 }}>
              {REPORT_TITLE_PRESETS.map(t => (
                <button type="button" key={t} onClick={() => set("reportTitle", t)}
                  style={{ fontSize:11, fontWeight:700, borderRadius:20, padding:"4px 10px", cursor:"pointer",
                    border: s.reportTitle === t ? "1.5px solid #7c3aed" : "1px solid #e5e7eb", background: s.reportTitle === t ? "#f5f3ff" : "#fff", color: s.reportTitle === t ? "#7c3aed" : "#374151" }}>
                  {t}
                </button>
              ))}
            </div>
            <input value={s.reportTitle} onChange={e => set("reportTitle", e.target.value)} maxLength={80} style={INP} aria-label="Report title"/>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div>
              <label style={LBL}>Year Format</label>
              <Segmented value={s.yearFormat} options={{ FY:`Financial (${year}-${String(year + 1).slice(2)})`, CY:`Calendar (${year})` }} onChange={v => set("yearFormat", v)}/>
            </div>
            <div style={{ display:"flex", alignItems:"flex-end" }}>
              <Toggle on={s.showRiskLevelOnCover} onChange={v => set("showRiskLevelOnCover", v)} label="Show risk level on cover"/>
            </div>
          </div>
          <div>
            <label style={LBL}>Controlling offices printed on cover</label>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {COVER_HIERARCHY_OPTIONS.map(h => {
                const on = s.coverHierarchy.includes(h);
                return (
                  <button type="button" key={h} aria-pressed={on}
                    onClick={() => set("coverHierarchy", on ? s.coverHierarchy.filter(x => x !== h) : [...s.coverHierarchy, h])}
                    style={{ fontSize:11, fontWeight:700, borderRadius:20, padding:"4px 10px", cursor:"pointer", display:"flex", alignItems:"center", gap:4,
                      border: on ? "1.5px solid #16a34a" : "1px solid #e5e7eb", background: on ? "#f0fdf4" : "#fff", color: on ? "#15803d" : "#6b7280" }}>
                    <i className={on ? "ri-checkbox-circle-fill" : "ri-add-line"}/>{h}
                  </button>
                );
              })}
            </div>
          </div>
        </Section>

        {/* Work order */}
        <Section icon="ri-file-paper-2-line" color="#0891b2" title="Declaration & Work Order" hint="Printed on the branch declaration / attendance page">
          <Toggle on={s.workOrderEnabled} onChange={v => set("workOrderEnabled", v)} label="Print work-order reference on declaration page"/>
          {s.workOrderEnabled && (
            <>
              <div style={{ display:"grid", gridTemplateColumns:"1.4fr 0.8fr 1.2fr", gap:10 }}>
                <div><label style={LBL}>Work Order No.</label><input value={s.workOrderDefault.refNo} onChange={e => setWorkOrder(null, { refNo: e.target.value })} placeholder="e.g. COBH:EFRA:556:2024" style={INP}/></div>
                <div><label style={LBL}>Dated</label><input type="date" value={s.workOrderDefault.date} onChange={e => setWorkOrder(null, { date: e.target.value })} style={INP}/></div>
                <div><label style={LBL}>Issued By</label><input value={s.workOrderDefault.issuedBy} onChange={e => setWorkOrder(null, { issuedBy: e.target.value })} placeholder="e.g. P&E Section, Circle Office" style={INP}/></div>
              </div>
              {mappedUnits.length > 1 && (
                <div style={{ border:"1px solid #e5e7eb", borderRadius:10, overflow:"hidden" }}>
                  <div style={{ padding:"8px 12px", background:"#fafafa", fontSize:11, fontWeight:700, color:"#6b7280" }}>
                    Different work order per office? Leave blank to use the default above.
                  </div>
                  {mappedUnits.map(c => {
                    const wo = s.workOrderByUnit[c.code] ?? EMPTY_WORK_ORDER;
                    return (
                      <div key={c.code} style={{ display:"grid", gridTemplateColumns:"120px 1.4fr 0.8fr", gap:8, alignItems:"center", padding:"8px 12px", borderTop:"1px solid #f3f4f6" }}>
                        <span style={{ fontSize:12, fontWeight:700, color:"#374151" }}>{c.level === "BRANCH" ? c.name : `${c.level} ${c.name}`}</span>
                        <input value={wo.refNo} onChange={e => setWorkOrder(c.code, { refNo: e.target.value })} placeholder={s.workOrderDefault.refNo || "Work order no."} style={{ ...INP, padding:"6px 9px", fontSize:12 }} aria-label={`${c.name} work order number`}/>
                        <input type="date" value={wo.date} onChange={e => setWorkOrder(c.code, { date: e.target.value })} style={{ ...INP, padding:"6px 9px", fontSize:12 }} aria-label={`${c.name} work order date`}/>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </Section>

        {/* Checklist */}
        <Section icon="ri-list-check-2" color="#b45309" title="Checklist Presentation" hint="How answers, remarks and annexures appear">
          <div>
            <label style={LBL}>Answer Style</label>
            <Segmented<AnswerStyle> value={s.answerStyle} options={ANSWER_STYLE_LABELS} onChange={v => set("answerStyle", v)}/>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div>
              <label style={LBL}>Remarks Column Heading</label>
              <input value={s.remarksHeading} onChange={e => set("remarksHeading", e.target.value)} list="remarks-presets" style={INP}/>
              <datalist id="remarks-presets">
                <option value="Remarks"/><option value="Rectification Recommended"/><option value="Observations"/><option value="Remarks / Defects / Observations"/>
              </datalist>
            </div>
            <div>
              <label style={LBL}>Annexure Numbering</label>
              <select value={s.annexureNumbering} onChange={e => set("annexureNumbering", e.target.value as AnnexureNumbering)} style={{ ...INP, cursor:"pointer" }}>
                {(Object.keys(ANNEXURE_LABELS) as AnnexureNumbering[]).map(k => <option key={k} value={k}>{ANNEXURE_LABELS[k]}</option>)}
              </select>
            </div>
          </div>
          <Toggle on={s.numberSections} onChange={v => set("numberSections", v)} label="Number sections 1, 2, 3…" hint="e.g. “1. General Information”, “2. Electrical Supply Details” (Bank of Maharashtra style)"/>
        </Section>

        {/* Page furniture */}
        <Section icon="ri-layout-bottom-line" color="#475569" title="Header & Footer" hint="Repeated on every page">
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            <div>
              <label style={LBL}>Footer Text</label>
              <input value={s.footerText} onChange={e => set("footerText", e.target.value)} placeholder="e.g. Classification: Public" maxLength={80} style={INP}/>
            </div>
            <div>
              <label style={LBL}>Page Numbers</label>
              <Segmented<PageNumbering> value={s.pageNumbering} options={PAGE_NUMBERING_LABELS} onChange={v => set("pageNumbering", v)}/>
            </div>
          </div>
          <div>
            <label style={LBL}>Auditor Credentials (signature block)</label>
            <input value={s.auditorCredentials} onChange={e => set("auditorCredentials", e.target.value)} placeholder="e.g. BEE EA-613 · Electrical Supervisor No. 3096" maxLength={120} style={INP}/>
          </div>
        </Section>

        {/* Standards */}
        <Section icon="ri-ruler-2-line" color="#16a34a" title="Normal Ranges & Standards" hint="Printed in the “Normal Range” columns and used for OK / Not OK remarks">
          <div style={{ border:"1px solid #e5e7eb", borderRadius:10, overflow:"hidden" }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 90px 90px 40px", gap:8, padding:"8px 12px", background:"#fafafa", fontSize:10, fontWeight:700, color:"#6b7280", textTransform:"uppercase" }}>
              <span>Parameter</span><span>Min</span><span>Max</span><span>Unit</span>
            </div>
            {s.parameterRanges.map(r => (
              <div key={r.key} style={{ display:"grid", gridTemplateColumns:"1fr 90px 90px 40px", gap:8, alignItems:"center", padding:"6px 12px", borderTop:"1px solid #f3f4f6" }}>
                <span style={{ fontSize:12, color:"#374151", fontWeight:600 }}>{r.label}</span>
                <input inputMode="decimal" value={r.min} onChange={e => setRange(r.key, "min", e.target.value)} placeholder="—" aria-label={`${r.label} minimum`} style={{ ...INP, padding:"5px 8px", fontSize:12, textAlign:"center" }}/>
                <input inputMode="decimal" value={r.max} onChange={e => setRange(r.key, "max", e.target.value)} placeholder="—" aria-label={`${r.label} maximum`} style={{ ...INP, padding:"5px 8px", fontSize:12, textAlign:"center" }}/>
                <span style={{ fontSize:11, color:"#9ca3af" }}>{r.unit}</span>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => set("parameterRanges", DEFAULT_PARAMETER_RANGES.map(r => ({ ...r })))}
            style={{ alignSelf:"flex-start", fontSize:11, fontWeight:700, color:"#6b7280", background:"#f3f4f6", border:"none", borderRadius:6, padding:"5px 10px", cursor:"pointer" }}>
            <i className="ri-refresh-line"/> Reset to defaults
          </button>
        </Section>
      </div>

      {/* Live cover preview */}
      <aside style={{ position:"sticky", top:76 }}>
        <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>Cover preview</div>
        <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:6, aspectRatio:"210 / 297", boxShadow:"0 6px 24px rgba(0,0,0,0.08)", padding:10, display:"flex", flexDirection:"column" }}>
          {s.bankLogoInHeader && (
            <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:6 }}><BankLogo bank={bank} size={18}/></div>
          )}
          <div style={{ flex:1, border:"2px solid #111", padding:3 }}>
            <div style={{ height:"100%", border:"1px solid #111", display:"flex" }}>
              <div style={{ flex:1, borderRight:`1.5px solid ${bank.brandColor}`, display:"flex", flexDirection:"column", alignItems:"center", padding:"14px 6px", gap:8, textAlign:"center" }}>
                {s.bankLogoOnCover && <BankLogo bank={bank} size={34}/>}
                <div style={{ fontSize:9, fontWeight:800, color:"#111", textTransform:"uppercase", lineHeight:1.3 }}>{s.reportTitle || "Report title"}</div>
                <div style={{ fontSize:9, fontWeight:800 }}>{yearText}</div>
                {s.coverHierarchy.map(h => <div key={h} style={{ fontSize:7, fontWeight:700, color:"#374151" }}>{h}</div>)}
              </div>
              <div style={{ flex:1, padding:"16px 6px", display:"flex", flexDirection:"column", gap:5 }}>
                {["BRANCH", "BRANCH CODE", "ADDRESS"].map(l => <div key={l} style={{ fontSize:7, fontWeight:700, color:bank.brandColor }}>{l}: ……</div>)}
                {s.showRiskLevelOnCover && <div style={{ fontSize:7, fontWeight:800, color:"#dc2626" }}>RISK LEVEL: ……</div>}
                <div style={{ flex:1 }}/>
                <div style={{ fontSize:6.5, color:"#6b7280", lineHeight:1.4 }}>Audited by:<br/><strong style={{ color:"#16a34a" }}>SAVE EARTH ENERGY PVT. LTD.</strong></div>
              </div>
            </div>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:6.5, color:"#9ca3af", marginTop:5 }}>
            <span>{s.footerText}</span>
            <span>{s.pageNumbering === "PAGE_X_OF_Y" ? "Page 1 of 14" : s.pageNumbering === "X" ? "1" : ""}</span>
          </div>
        </div>
        <p style={{ fontSize:11, color:"#9ca3af", marginTop:8, lineHeight:1.5 }}>Illustrative only — the printed report uses live audit data.</p>
      </aside>
    </div>
  );
}
