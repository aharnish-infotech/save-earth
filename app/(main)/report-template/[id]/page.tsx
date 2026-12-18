"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import BankLogo from "@/components/banks/BankLogo";
import { getCircleLevelLabel } from "@/lib/data/bank-circles";
import BlockBuilder from "../_shared/BlockBuilder";
import CircleScopePicker from "../_shared/CircleScopePicker";
import FormatSettingsForm from "../_shared/FormatSettingsForm";
import { CircleScope, ReportBlock, ReportFormatSettings, SEED_TEMPLATES, STATUS_CFG, TemplateStatus, blocksForBank, findScopeConflicts, settingsForBank } from "../_shared/model";
import { useTemplateViews } from "../_shared/useTemplates";

type Tab = "scope" | "format" | "blocks";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "scope",  label: "Scope & Details",   icon: "ri-map-pin-range-line" },
  { id: "format", label: "Branding & Format", icon: "ri-palette-line"       },
  { id: "blocks", label: "Report Blocks",     icon: "ri-layout-3-line"      },
];

const INP: React.CSSProperties = { width:"100%", padding:"10px 14px", borderRadius:8, border:"1px solid #e5e7eb", fontSize:13, outline:"none", boxSizing:"border-box", fontFamily:"inherit" };
const LBL: React.CSSProperties = { fontSize:11, fontWeight:700, color:"#6b7280", display:"block", marginBottom:6, textTransform:"uppercase", letterSpacing:"0.05em" };

export default function EditReportTemplatePage() {
  const { id }   = useParams<{ id: string }>();
  const router   = useRouter();
  const views    = useTemplateViews();
  const tpl      = views.find(t => t.id === id) ?? views[0];
  const bank     = tpl.bankMaster;
  const level    = getCircleLevelLabel(tpl.bankIfsc);

  // GET /api/v1/report-templates/:id returns settings + blocks; until then start from the bank preset.
  const [tab,         setTab]         = useState<Tab>("blocks");
  const [scope,       setScope]       = useState<CircleScope>(tpl.scope);
  const [name,        setName]        = useState(tpl.name);
  const [description, setDescription] = useState(tpl.description);
  const [status,      setStatus]      = useState<TemplateStatus>(tpl.status);
  const [settings,    setSettings]    = useState<ReportFormatSettings>(() => settingsForBank(tpl.bankIfsc));
  const [blocks,      setBlocks]      = useState<ReportBlock[]>(() => blocksForBank(tpl.bankIfsc));
  const [toast,       setToast]       = useState<{ msg: string; ok: boolean } | null>(null);

  const conflicts = findScopeConflicts(SEED_TEMPLATES, tpl.bankIfsc, scope, tpl.id);
  const scopeOk   = scope.mode === "ALL" || scope.circleCodes.length > 0;
  const sc        = STATUS_CFG[status];

  const showToast = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 2800); };

  const handleSave = () => {
    if (!name.trim())  { setTab("scope"); showToast("Template name is required.", false); return; }
    if (!scopeOk)      { setTab("scope"); showToast(`Select at least one ${level.short.toLowerCase()}.`, false); return; }
    if (status === "Active" && conflicts.length) { setTab("scope"); showToast(`Overlaps with ${conflicts.map(c => c.templateId).join(", ")}.`, false); return; }
    // PATCH /api/v1/report-templates/:id — bumps version, keeps previous version for reprints
    showToast("Template updated");
    setTimeout(() => router.push(`/report-template/${tpl.id}/view`), 1400);
  };

  return (
    <div style={{ minHeight:"100%", background:"var(--default-background,#f8f9fa)" }}>

      {/* Top bar */}
      <div style={{ background:"#fff", borderBottom:"1px solid #e5e7eb", padding:"0 28px", height:56, display:"flex", alignItems:"center", gap:14, position:"sticky", top:0, zIndex:100 }}>
        <Link href="/report-template" aria-label="Back to report templates" style={{ width:34, height:34, borderRadius:8, border:"1px solid #e5e7eb", display:"flex", alignItems:"center", justifyContent:"center", color:"#6b7280", textDecoration:"none" }}>
          <i className="ri-arrow-left-line" style={{ fontSize:16 }}/>
        </Link>
        <span style={{ fontSize:13, color:"#9ca3af" }}>
          <Link href="/report-template" style={{ color:"#9ca3af", textDecoration:"none" }}>Report Templates</Link>{" / "}
          <Link href={`/report-template/${tpl.id}/view`} style={{ color:"#9ca3af", textDecoration:"none" }}>{tpl.name}</Link>{" / "}
          <span style={{ color:"#111827", fontWeight:600 }}>Edit</span>
        </span>
        <div style={{ flex:1 }}/>
        <span style={{ fontSize:11, fontWeight:700, borderRadius:20, padding:"4px 12px", color:sc.color, background:sc.bg, border:`1px solid ${sc.border}` }}>{status}</span>
        <Link href={`/report-template/${tpl.id}/view`} style={{ padding:"7px 16px", borderRadius:8, border:"1px solid #e5e7eb", background:"#fff", color:"#374151", fontWeight:600, fontSize:13, textDecoration:"none", display:"flex", alignItems:"center", gap:5 }}>
          <i className="ri-eye-line"/>View
        </Link>
        <button type="button" onClick={handleSave} style={{ padding:"7px 20px", borderRadius:8, border:"none", background:"#16a34a", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
          <i className="ri-save-line"/>Update Template
        </button>
      </div>

      {/* Identity + tabs */}
      <div style={{ background:"#fff", borderBottom:"1px solid #e5e7eb", padding:"12px 28px 0" }}>
        <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom:10 }}>
          <BankLogo bank={bank} size={40}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:14, fontWeight:700, color:"#111827" }}>{name || tpl.name}</div>
            <div style={{ fontSize:12, color:"#9ca3af", display:"flex", gap:8, marginTop:2, flexWrap:"wrap" }}>
              <span>{bank.name}</span><span>·</span><span style={{ color:"#374151", fontWeight:600 }}>{tpl.circle}</span><span>·</span><span>{tpl.id} · {tpl.version}</span>
            </div>
          </div>
        </div>
        <div role="tablist" style={{ display:"flex", gap:4 }}>
          {TABS.map(t => {
            const on = tab === t.id;
            const warn = t.id === "scope" && (conflicts.length > 0 || !scopeOk);
            return (
              <button type="button" role="tab" aria-selected={on} key={t.id} onClick={() => setTab(t.id)}
                style={{ display:"flex", alignItems:"center", gap:6, padding:"10px 16px", border:"none", background:"transparent", cursor:"pointer", fontSize:13, fontWeight:700,
                  color: on ? "#2563eb" : "#6b7280", borderBottom: on ? "2.5px solid #2563eb" : "2.5px solid transparent" }}>
                <i className={t.icon}/>{t.label}
                {warn && <i className="ri-error-warning-fill" style={{ color:"#d97706" }} aria-label="Needs attention"/>}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ padding:"24px 28px", maxWidth: tab === "scope" ? 960 : 1200, margin:"0 auto" }}>
        {tab === "scope" && (
          <>
            <div style={{ background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", padding:"22px 26px", marginBottom:18 }}>
              <div style={{ fontSize:15, fontWeight:800, color:"#111827", marginBottom:3 }}>Mapped {level.short}s <span style={{ color:"#dc2626" }}>*</span></div>
              <div style={{ fontSize:12, color:"#9ca3af", marginBottom:16 }}>{level.long} of {bank.name} that use this template</div>
              <CircleScopePicker bankIfsc={tpl.bankIfsc} bankName={bank.name} accent={bank.brandColor} scope={scope} onChange={setScope} templates={SEED_TEMPLATES} excludeTemplateId={tpl.id}/>
            </div>
            <div style={{ background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", padding:"22px 26px" }}>
              <label htmlFor="tpl-name" style={LBL}>Report Template Name <span style={{ color:"#dc2626" }}>*</span></label>
              <input id="tpl-name" value={name} onChange={e => setName(e.target.value)} maxLength={120} style={{ ...INP, marginBottom:14 }}/>
              <label htmlFor="tpl-desc" style={LBL}>Description</label>
              <textarea id="tpl-desc" value={description} onChange={e => setDescription(e.target.value)} rows={3} maxLength={500} style={{ ...INP, resize:"vertical", marginBottom:14 }}/>
              <span style={LBL}>Status</span>
              <div style={{ display:"flex", gap:8 }}>
                {(["Draft", "Active", "Archived"] as TemplateStatus[]).map(s => (
                  <button type="button" key={s} aria-pressed={status === s} onClick={() => setStatus(s)}
                    style={{ padding:"7px 16px", borderRadius:8, fontSize:12, fontWeight:700, cursor:"pointer",
                      border: status === s ? `1.5px solid ${STATUS_CFG[s].color}` : "1px solid #e5e7eb", background: status === s ? STATUS_CFG[s].bg : "#fff", color: status === s ? STATUS_CFG[s].color : "#6b7280" }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {tab === "format" && <FormatSettingsForm bank={bank} scope={scope} settings={settings} onChange={setSettings}/>}
        {tab === "blocks" && <BlockBuilder blocks={blocks} onChange={setBlocks} annexureNumbering={settings.annexureNumbering}/>}
      </div>

      {toast && (
        <div role="status" style={{ position:"fixed", bottom:24, right:24, background: toast.ok ? "#111827" : "#7c2d12", color:"#fff", borderRadius:10, padding:"12px 18px", fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 20px rgba(0,0,0,0.25)", zIndex:9999 }}>
          <i className={toast.ok ? "ri-checkbox-circle-line" : "ri-error-warning-line"} style={{ color: toast.ok ? "#4ade80" : "#fdba74", fontSize:15 }}/>{toast.msg}
        </div>
      )}
    </div>
  );
}
