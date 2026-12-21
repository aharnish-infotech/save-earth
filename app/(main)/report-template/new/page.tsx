"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BankLogo from "@/components/banks/BankLogo";
import { useBankMaster } from "@/lib/data/banks";
import { getLevelPath, unitLabel } from "@/lib/data/org-units";
import BankPicker from "../_shared/BankPicker";
import BlockBuilder from "../_shared/BlockBuilder";
import FormatSettingsForm from "../_shared/FormatSettingsForm";
import OrgUnitMultiSelect from "../_shared/OrgUnitMultiSelect";
import { blocksForFormat, defaultFormatId, formatsForBank, getFormat, settingsForFormat } from "../_shared/formats";
import {
  DEFAULT_BLOCKS, DEFAULT_SETTINGS, ReportBlock, ReportFormatSettings, SEED_TEMPLATES,
  cloneBlocks, cloneSettings, describeScope, findScopeConflicts,
} from "../_shared/model";

type Step = 1 | 2 | 3;
type SaveAs = "Draft" | "Active";

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "Bank & Offices" },
  { n: 2, label: "Branding & Format" },
  { n: 3, label: "Report Blocks" },
];

const CARD: React.CSSProperties = { background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", padding:"22px 26px", marginBottom:18 };
const BTN_GHOST: React.CSSProperties = { padding:"7px 16px", borderRadius:8, border:"1px solid #e5e7eb", background:"#fff", color:"#374151", fontWeight:600, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:5 };

function CardTitle({ title, hint, required }: { title: string; hint: string; required?: boolean }) {
  return (
    <>
      <div style={{ fontSize:15, fontWeight:800, color:"#111827", marginBottom:3 }}>{title} {required && <span style={{ color:"#dc2626" }}>*</span>}</div>
      <div style={{ fontSize:12, color:"#9ca3af", marginBottom:16 }}>{hint}</div>
    </>
  );
}

export default function NewReportTemplatePage() {
  const router = useRouter();
  const [banks] = useBankMaster();

  const [step,        setStep]        = useState<Step>(1);
  const [bankIfsc,    setBankIfsc]    = useState("");
  const [unitCodes,   setUnitCodes]   = useState<string[]>([]);
  const [formatId,    setFormatId]    = useState("STANDARD");
  const [name,        setName]        = useState("");
  const [description, setDescription] = useState("");
  const [saveAs,      setSaveAs]      = useState<SaveAs>("Draft");
  const [settings,    setSettings]    = useState<ReportFormatSettings>(() => cloneSettings(DEFAULT_SETTINGS));
  const [blocks,      setBlocks]      = useState<ReportBlock[]>(() => cloneBlocks(DEFAULT_BLOCKS));
  const [toast,       setToast]       = useState<{ msg: string; ok: boolean } | null>(null);

  const bank      = banks.find(b => b.ifscCode === bankIfsc);
  const conflicts = bank ? findScopeConflicts(SEED_TEMPLATES, bankIfsc, unitCodes) : [];
  const scopeOk   = unitCodes.length > 0;
  const step1Valid = !!bank && scopeOk && name.trim().length > 0;
  const blockReason = !bank ? "Select a bank" : !scopeOk ? "Select at least one office" : !name.trim() ? "Enter a template name" : null;

  const showToast = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 2800); };

  const selectBank = (ifsc: string) => {
    if (ifsc === bankIfsc) return;
    setBankIfsc(ifsc);
    setUnitCodes([]);
    applyFormat(defaultFormatId(ifsc));
  };

  const applyFormat = (id: string) => {
    setFormatId(id);
    setSettings(settingsForFormat(id));
    setBlocks(blocksForFormat(id));
  };

  const goTo = (n: Step) => { if (n === 1 || step1Valid) { setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); } };

  const handleSave = () => {
    if (saveAs === "Active" && conflicts.length > 0) {
      showToast(`Overlaps with ${conflicts.map(c => c.templateId).join(", ")} — save as Draft or change the mapped offices.`, false);
      setStep(1);
      return;
    }
    // POST /api/v1/report-templates — { bankIfsc, unitCodes, formatId, name, description, status, settings, blocks }
    showToast("Report template saved");
    setTimeout(() => router.push("/report-template"), 1400);
  };

  const scopeLabel = bank
    ? describeScope(unitCodes, code => unitLabel(bankIfsc, code))
    : "";

  return (
    <div style={{ minHeight:"100%", background:"var(--default-background,#f8f9fa)" }}>

      {/* Top bar */}
      <div style={{ background:"#fff", borderBottom:"1px solid #e5e7eb", padding:"0 28px", height:56, display:"flex", alignItems:"center", gap:14, position:"sticky", top:0, zIndex:100 }}>
        <Link href="/report-template" aria-label="Back to report templates" style={{ width:34, height:34, borderRadius:8, border:"1px solid #e5e7eb", display:"flex", alignItems:"center", justifyContent:"center", color:"#6b7280", textDecoration:"none" }}>
          <i className="ri-arrow-left-line" style={{ fontSize:16 }}/>
        </Link>
        <span style={{ fontSize:13, color:"#9ca3af" }}>
          <Link href="/report-template" style={{ color:"#9ca3af", textDecoration:"none" }}>Report Templates</Link> / <span style={{ color:"#111827", fontWeight:600 }}>New Template</span>
        </span>

        <nav aria-label="Steps" style={{ flex:1, display:"flex", justifyContent:"center", alignItems:"center" }}>
          {STEPS.map((s, i) => {
            const done = step > s.n, current = step === s.n;
            const color = current ? "#2563eb" : done ? "#16a34a" : "#9ca3af";
            return (
              <React.Fragment key={s.n}>
                {i > 0 && <div style={{ width:48, height:2, background: step >= s.n ? "#2563eb" : "#e5e7eb", margin:"0 10px" }}/>}
                <button type="button" onClick={() => goTo(s.n)} disabled={s.n > 1 && !step1Valid} aria-current={current ? "step" : undefined}
                  style={{ display:"flex", alignItems:"center", gap:7, border:"none", background:"transparent", cursor: s.n > 1 && !step1Valid ? "not-allowed" : "pointer", padding:0 }}>
                  <span style={{ width:26, height:26, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:800, color: current || done ? "#fff" : "#9ca3af", background: current ? "#2563eb" : done ? "#16a34a" : "#e5e7eb" }}>
                    {done ? <i className="ri-check-line"/> : s.n}
                  </span>
                  <span style={{ fontSize:13, fontWeight:700, color }}>{s.label}</span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div style={{ display:"flex", gap:8 }}>
          <button type="button" onClick={() => router.push("/report-template")} style={BTN_GHOST}>Cancel</button>
          {step === 3 && (
            <button type="button" onClick={handleSave}
              style={{ padding:"7px 20px", borderRadius:8, border:"none", background:"#111827", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
              <i className="ri-save-line"/>Save Template
            </button>
          )}
        </div>
      </div>

      {/* Context strip (steps 2–3) */}
      {step > 1 && bank && (
        <div style={{ background:"#fff", borderBottom:"1px solid #e5e7eb", padding:"12px 28px", display:"flex", alignItems:"center", gap:14 }}>
          <BankLogo bank={bank} size={38}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, fontWeight:700, color:"#111827" }}>{name}</div>
            <div style={{ fontSize:12, color:"#9ca3af", display:"flex", gap:8, flexWrap:"wrap" }}>
              <span>{bank.name}</span><span>·</span>
              <span style={{ color:"#374151", fontWeight:600 }}>{scopeLabel}</span><span>·</span>
              <span>{getFormat(formatId).name}</span><span>·</span>
              <span style={{ color: saveAs === "Active" ? "#16a34a" : "#2563eb", fontWeight:600 }}>{saveAs}</span>
            </div>
          </div>
          <button type="button" onClick={() => setStep(1)} style={{ ...BTN_GHOST, fontSize:12, padding:"5px 12px" }}><i className="ri-edit-line"/>Edit Mapping</button>
        </div>
      )}

      {/* Step 1 */}
      {step === 1 && (
        <div style={{ maxWidth:960, margin:"0 auto", padding:"32px 28px" }}>
          <h2 style={{ fontSize:22, fontWeight:800, color:"#111827", margin:"0 0 4px" }}>Create Report Template</h2>
          <p style={{ fontSize:13, color:"#6b7280", margin:"0 0 24px" }}>Choose the bank and the offices this template applies to. Next, set the report branding and format, then arrange the report blocks.</p>

          <div style={CARD}>
            <CardTitle title="Select Bank" hint="Banks and logos come from Banking Structure → Banks" required/>
            <BankPicker banks={banks} value={bankIfsc} onChange={selectBank}/>
            {bank && (
              <div style={{ marginTop:16, borderTop:"1px solid #f3f4f6", paddingTop:14 }}>
                <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:8, display:"flex", alignItems:"center", gap:6 }}>
                  <i className="ri-magic-line" style={{ color:"#7c3aed" }}/>Start from report format
                </div>
                <div role="radiogroup" aria-label="Report format" style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10 }}>
                  {formatsForBank(bankIfsc).map(f => {
                    const on = formatId === f.id;
                    return (
                      <button type="button" role="radio" aria-checked={on} key={f.id} onClick={() => applyFormat(f.id)}
                        style={{ textAlign:"left", padding:"10px 12px", borderRadius:9, cursor:"pointer", border: on ? "1.5px solid #7c3aed" : "1px solid #e5e7eb", background: on ? "#f5f3ff" : "#fff" }}>
                        <span style={{ display:"block", fontSize:13, fontWeight:700, color: on ? "#7c3aed" : "#111827" }}>{f.name}</span>
                        <span style={{ display:"block", fontSize:11, color:"#9ca3af", marginTop:2 }}>{f.sections.length} sections · {f.source}</span>
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize:11, color:"#9ca3af", marginTop:8 }}>Sets section order, headings, page layout and format settings. Everything stays editable in the next steps. Changing bank or format resets them.</div>
              </div>
            )}
          </div>

          {bank && (
            <div style={CARD}>
              <CardTitle title="Mapped Offices" hint={`${getLevelPath(bankIfsc)} — select one or many offices at any level of ${bank.name}`} required/>
              <OrgUnitMultiSelect bankIfsc={bankIfsc} bankName={bank.name} value={unitCodes} onChange={setUnitCodes} templates={SEED_TEMPLATES}/>
            </div>
          )}

          <div style={CARD}>
            <CardTitle title="Template Details" hint="Give this template a clear, descriptive name"/>
            <label htmlFor="tpl-name" style={{ fontSize:11, fontWeight:700, color:"#6b7280", display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.05em" }}>Report Template Name <span style={{ color:"#dc2626" }}>*</span></label>
            <input id="tpl-name" value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="e.g. SBI Urban Branch Electrical Safety Report 2025"
              style={{ width:"100%", padding:"10px 14px", borderRadius:8, border:"1px solid #e5e7eb", fontSize:13, outline:"none", boxSizing:"border-box", marginBottom:14 }}/>
            <label htmlFor="tpl-desc" style={{ fontSize:11, fontWeight:700, color:"#6b7280", display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.05em" }}>Description</label>
            <textarea id="tpl-desc" value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={500} placeholder="Scope, applicable branch types, bank circular / work order basis…"
              style={{ width:"100%", padding:"10px 14px", borderRadius:8, border:"1px solid #e5e7eb", fontSize:13, outline:"none", resize:"vertical", boxSizing:"border-box", fontFamily:"inherit" }}/>
          </div>

          <div style={CARD}>
            <CardTitle title="Save as" hint="Draft templates are not used for report generation until activated"/>
            <div role="radiogroup" style={{ display:"flex", gap:12 }}>
              {(["Draft", "Active"] as const).map(s => {
                const sel = saveAs === s, col = s === "Active" ? "#16a34a" : "#2563eb";
                return (
                  <button type="button" role="radio" aria-checked={sel} key={s} onClick={() => setSaveAs(s)}
                    style={{ flex:1, padding:"13px 18px", borderRadius:10, border: sel ? `2px solid ${col}` : "1.5px solid #e5e7eb", background: sel ? `${col}0d` : "#fff", cursor:"pointer", display:"flex", alignItems:"center", gap:12, textAlign:"left" }}>
                    <span style={{ width:20, height:20, borderRadius:"50%", border:`2px solid ${sel ? col : "#d1d5db"}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                      {sel && <span style={{ width:10, height:10, borderRadius:"50%", background:col }}/>}
                    </span>
                    <span>
                      <span style={{ display:"block", fontSize:13, fontWeight:700, color: sel ? col : "#374151" }}>{s}</span>
                      <span style={{ display:"block", fontSize:11, color:"#9ca3af" }}>{s === "Draft" ? "Save and configure later" : "Used for report generation immediately"}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {saveAs === "Active" && conflicts.length > 0 && (
              <div style={{ marginTop:10, fontSize:12, color:"#b45309", display:"flex", gap:6 }}>
                <i className="ri-error-warning-line"/>Resolve the office overlap above before saving as Active.
              </div>
            )}
          </div>

          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <button type="button" onClick={() => router.push("/report-template")} style={{ ...BTN_GHOST, padding:"10px 22px" }}>Cancel</button>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              {blockReason && <span style={{ fontSize:11, color:"#9ca3af" }}>{blockReason} to continue</span>}
              <button type="button" onClick={() => goTo(2)} disabled={!step1Valid}
                style={{ padding:"11px 26px", borderRadius:8, border:"none", background: step1Valid ? "#2563eb" : "#e5e7eb", color: step1Valid ? "#fff" : "#9ca3af", fontWeight:700, fontSize:14, cursor: step1Valid ? "pointer" : "not-allowed", display:"flex", alignItems:"center", gap:8 }}>
                Continue to Branding & Format <i className="ri-arrow-right-line"/>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && bank && (
        <div style={{ padding:"26px 28px", maxWidth:1200, margin:"0 auto" }}>
          <FormatSettingsForm bank={bank} unitCodes={unitCodes} settings={settings} onChange={setSettings}/>
          <div style={{ display:"flex", justifyContent:"space-between", marginTop:8 }}>
            <button type="button" onClick={() => goTo(1)} style={{ ...BTN_GHOST, padding:"10px 20px" }}><i className="ri-arrow-left-line"/>Back</button>
            <button type="button" onClick={() => goTo(3)}
              style={{ padding:"11px 26px", borderRadius:8, border:"none", background:"#2563eb", color:"#fff", fontWeight:700, fontSize:14, cursor:"pointer", display:"flex", alignItems:"center", gap:8 }}>
              Continue to Report Blocks <i className="ri-arrow-right-line"/>
            </button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div style={{ padding:"26px 28px" }}>
          <BlockBuilder blocks={blocks} onChange={setBlocks} numbering={settings}/>
          <div style={{ display:"flex", justifyContent:"space-between", marginTop:18 }}>
            <button type="button" onClick={() => goTo(2)} style={{ ...BTN_GHOST, padding:"10px 20px" }}><i className="ri-arrow-left-line"/>Back</button>
            <button type="button" onClick={handleSave}
              style={{ padding:"11px 26px", borderRadius:8, border:"none", background:"#111827", color:"#fff", fontWeight:700, fontSize:14, cursor:"pointer", display:"flex", alignItems:"center", gap:8 }}>
              <i className="ri-save-line"/>Save Template
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" style={{ position:"fixed", bottom:24, right:24, background: toast.ok ? "#111827" : "#7c2d12", color:"#fff", borderRadius:10, padding:"12px 18px", fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 20px rgba(0,0,0,0.25)", zIndex:9999, maxWidth:420 }}>
          <i className={toast.ok ? "ri-checkbox-circle-line" : "ri-error-warning-line"} style={{ color: toast.ok ? "#4ade80" : "#fdba74", fontSize:15 }}/>{toast.msg}
        </div>
      )}
    </div>
  );
}
