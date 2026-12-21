"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import BankLogo from "@/components/banks/BankLogo";
import { CONDITION_LABELS, PAGE_BREAK_LABELS, STATUS_CFG, TYPE_COLORS as MODEL_TYPE_COLORS, TYPE_LABELS as MODEL_TYPE_LABELS, printedBlockTitles } from "../../_shared/model";
import { blocksForFormat, settingsForFormat } from "../../_shared/formats";
import { useTemplateViews } from "../../_shared/useTemplates";
import MappedOfficesPanel from "../../_shared/MappedOfficesPanel";
import { useSaveTemplateUnits } from "../../_shared/templateStore";
import { unitLabel } from "@/lib/data/org-units";

const TYPE_LABELS = MODEL_TYPE_LABELS;
const TYPE_COLORS = MODEL_TYPE_COLORS;

export default function ViewReportTemplatePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const views = useTemplateViews();
  const tpl = views.find(s => s.id === id) ?? views[0];
  const sc  = STATUS_CFG[tpl.status];

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [toast,    setToast]    = useState<string | null>(null);
  const saveUnits = useSaveTemplateUnits();

  // DELETE /api/v1/report-templates/:id/units/:orgUnitId
  const removeOffice = (code: string) => {
    saveUnits(tpl.id, tpl.unitCodes.filter(c => c !== code));
    setToast(`${unitLabel(tpl.bankIfsc, code)} removed — now free for another template`);
    setTimeout(() => setToast(null), 2800);
  };
  const toggle = (bid: string) => setExpanded(p => ({ ...p, [bid]: !p[bid] }));

  // GET /api/v1/report-templates/:id will return the saved blocks; until then show the bank preset.
  const blocks   = blocksForFormat(tpl.formatId).filter(b => b.visible);
  const printed  = printedBlockTitles(blocks, settingsForFormat(tpl.formatId));
  const visibleBlocks = blocks.filter(b => b.visible).length;

  return (
    <div style={{ minHeight:"100%", background:"var(--default-background,#f8f9fa)" }}>

      {/* ── Top bar ── */}
      <div style={{ background:"#fff", borderBottom:"1px solid #e5e7eb", padding:"0 28px", height:56, display:"flex", alignItems:"center", gap:14, position:"sticky", top:0, zIndex:100 }}>
        <Link href="/report-template"
          style={{ width:34, height:34, borderRadius:8, border:"1px solid #e5e7eb", display:"flex", alignItems:"center", justifyContent:"center", color:"#6b7280", textDecoration:"none" }}>
          <i className="ri-arrow-left-line" style={{ fontSize:16 }}/>
        </Link>
        <span style={{ fontSize:13, color:"#9ca3af" }}>
          <Link href="/report-template" style={{ color:"#9ca3af", textDecoration:"none" }}>Report Templates</Link>
          {" / "}
          <span style={{ color:"#111827", fontWeight:600 }}>{tpl.name}</span>
        </span>
        <div style={{ flex:1 }}/>
        <span style={{ fontSize:11, fontWeight:700, borderRadius:20, padding:"4px 12px",
          color:sc.color, background:sc.bg, border:`1px solid ${sc.border}` }}>
          {tpl.status === "Active" ? "✦ Active" : tpl.status}
        </span>
        <button onClick={() => router.push(`/report-template/${tpl.id}`)}
          style={{ padding:"7px 16px", borderRadius:8, border:"1px solid #e5e7eb", background:"#fff", color:"#374151", fontWeight:600, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
          <i className="ri-pencil-line" style={{ fontSize:13 }}/>Edit Template
        </button>
        <button
          style={{ padding:"7px 16px", borderRadius:8, border:"none", background:"#111827", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
          <i className="ri-file-chart-line" style={{ fontSize:13 }}/>Generate Report
        </button>
      </div>

      <div style={{ maxWidth:1040, margin:"0 auto", padding:"28px" }}>

        {/* ── Template identity card ── */}
        <div style={{ background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", overflow:"hidden", marginBottom:20, boxShadow:"0 1px 4px rgba(0,0,0,0.05)" }}>
          <div style={{ height:4, background:tpl.bankColor }}/>
          <div style={{ padding:"24px 28px" }}>
            <div style={{ display:"flex", alignItems:"flex-start", gap:18 }}>
              <BankLogo bank={tpl.bankMaster} size={56}/>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12, flexWrap:"wrap" as const }}>
                  <div>
                    <h1 style={{ fontSize:20, fontWeight:800, color:"#111827", margin:"0 0 4px" }}>{tpl.name}</h1>
                    <div style={{ display:"flex", gap:10, fontSize:12, color:"#9ca3af", flexWrap:"wrap" as const }}>
                      <span>{tpl.bank}</span>
                      <span>·</span>
                      <span style={{ fontWeight:600, color:"#374151" }}>{tpl.id}</span>
                      <span>·</span>
                      <span>{tpl.version}</span>
                      <span>·</span>
                      <span>Created {tpl.createdOn}</span>
                    </div>
                  </div>
                </div>
                <p style={{ fontSize:13, color:"#6b7280", margin:"12px 0", lineHeight:1.6 }}>{tpl.description}</p>
                <a href="#mapped-offices" style={{ display:"inline-flex", alignItems:"center", gap:7, textDecoration:"none" }}>
                  <span style={{ width:8, height:8, borderRadius:"50%", background:tpl.bankColor, display:"inline-block", flexShrink:0 }}/>
                  <span style={{ fontSize:12, fontWeight:600, color:"#374151" }}>{tpl.unitCodes.length} mapped {tpl.unitCodes.length === 1 ? "office" : "offices"} · {tpl.circle}</span>
                </a>
              </div>
            </div>

            {/* Stats row */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginTop:20 }}>
              {[
                { icon:"ri-layout-3-line",     val:tpl.blocksCount,    label:"Report Blocks",     color:"#2563eb", bg:"#eff6ff" },
                { icon:"ri-questionnaire-line", val:tpl.questionsCount, label:"Audit Questions",   color:"#7c3aed", bg:"#f5f3ff" },
                { icon:"ri-file-chart-line",    val:tpl.timesUsed,      label:"Reports Generated", color:"#16a34a", bg:"#f0fdf4" },
                { icon:"ri-eye-line",           val:visibleBlocks,       label:"Visible Blocks",    color:"#0891b2", bg:"#ecfeff" },
              ].map(s => (
                <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:"14px 16px", display:"flex", alignItems:"center", gap:12 }}>
                  <div style={{ width:36, height:36, borderRadius:9, background:"#fff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    <i className={s.icon} style={{ fontSize:16, color:s.color }}/>
                  </div>
                  <div>
                    <div style={{ fontSize:22, fontWeight:800, color:s.color }}>{s.val}</div>
                    <div style={{ fontSize:10, color:"#6b7280", fontWeight:600 }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tags */}
            <div style={{ display:"flex", flexWrap:"wrap", gap:7, marginTop:16 }}>
              {tpl.tags.map(tag => (
                <span key={tag} style={{ fontSize:11, fontWeight:600, color:"#475569", background:"#f1f5f9", borderRadius:6, padding:"3px 10px" }}>{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {/* ── Mapped offices — capsules with × to remove a mapping ── */}
        <MappedOfficesPanel templateId={tpl.id} bankIfsc={tpl.bankIfsc} unitCodes={tpl.unitCodes} onRemove={removeOffice}/>

        {/* ── Report page order preview strip ── */}
        <div style={{ background:"#fff", borderRadius:10, border:"1px solid #e5e7eb", padding:"12px 18px", marginBottom:20, display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" as const }}>
          <span style={{ fontSize:12, fontWeight:700, color:"#374151", display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
            <i className="ri-file-pdf-line" style={{ color:"#dc2626", fontSize:14 }}/>Report Page Order
          </span>
          {blocks.filter(b=>b.visible).map((b,i) => (
            <span key={b.id} style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, fontWeight:600, color:b.color, background:b.bg, borderRadius:7, padding:"3px 10px", border:`1px solid ${b.color}22` }}>
              <span style={{ fontSize:9, fontWeight:800, opacity:0.5 }}>P{i+1}</span>{printed[b.id]}
            </span>
          ))}
        </div>

        {/* ── Blocks list ── */}
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {blocks.map((block, idx) => {
            const tc  = TYPE_COLORS[block.type];
            const isX = expanded[block.id];
            return (
              <div key={block.id} style={{ background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,0.04)", opacity:block.visible?1:0.55 }}>
                {/* Header */}
                <div style={{ display:"flex", alignItems:"center", borderLeft:`4px solid ${block.visible?block.color:"#d1d5db"}` }}>
                  <div style={{ width:48, display:"flex", alignItems:"center", justifyContent:"center", padding:"16px 0", flexShrink:0 }}>
                    <span style={{ width:24, height:24, borderRadius:6, background:block.visible?block.bg:"#f3f4f6", color:block.visible?block.color:"#9ca3af", fontSize:11, fontWeight:800, display:"flex", alignItems:"center", justifyContent:"center" }}>{idx+1}</span>
                  </div>
                  <div style={{ width:40, height:40, borderRadius:10, background:block.visible?block.bg:"#f3f4f6", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginRight:14 }}>
                    <i className={block.icon} style={{ fontSize:17, color:block.visible?block.color:"#9ca3af" }}/>
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:7, flexWrap:"wrap" as const }}>
                      <span style={{ fontSize:13, fontWeight:700, color:block.visible?"#111827":"#9ca3af" }}>{printed[block.id]}</span>
                      {block.condition !== "ALWAYS" && <span style={{ fontSize:10, fontWeight:700, color:"#b45309", background:"#fffbeb", borderRadius:20, padding:"2px 8px" }}>{CONDITION_LABELS[block.condition]}</span>}
                      {block.page.pageBreak !== "FLOW" && <span style={{ fontSize:10, fontWeight:700, color: block.page.pageBreak === "FULL_PAGE" ? "#fff" : "#1d4ed8", background: block.page.pageBreak === "FULL_PAGE" ? "#111827" : "#eff6ff", borderRadius:20, padding:"2px 8px" }}>{PAGE_BREAK_LABELS[block.page.pageBreak].label}{block.page.orientation === "LANDSCAPE" ? " · Landscape" : ""}{block.type === "images" ? ` · ${block.page.imagesPerPage}/page` : ""}</span>}
                      <span style={{ fontSize:10, fontWeight:700, borderRadius:20, padding:"2px 8px", color:tc.color, background:tc.bg }}>{TYPE_LABELS[block.type]}</span>
                      {!block.visible && <span style={{ fontSize:10, fontWeight:700, color:"#9ca3af", background:"#f3f4f6", borderRadius:20, padding:"2px 8px" }}>Hidden</span>}
                    </div>
                    <div style={{ fontSize:11, color:"#9ca3af", marginTop:1 }}>{block.subtitle}</div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:10, paddingRight:16, flexShrink:0 }}>
                    <span style={{ fontSize:11, fontWeight:600, color:"#6b7280", background:"#f3f4f6", borderRadius:20, padding:"3px 10px" }}>
                      {block.items.filter(i=>i.visible).length}/{block.items.length} items
                    </span>
                    <button onClick={() => toggle(block.id)}
                      style={{ width:28, height:28, border:"none", background:"transparent", cursor:"pointer", color:"#9ca3af", borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <i className={isX?"ri-arrow-up-s-line":"ri-arrow-down-s-line"} style={{ fontSize:17 }}/>
                    </button>
                  </div>
                </div>

                {/* Items */}
                {isX && (
                  <div style={{ borderTop:"1px solid #f3f4f6" }}>
                    {block.items.map((item, iIdx) => (
                      <div key={item.id} style={{ display:"flex", alignItems:"center", borderBottom:iIdx<block.items.length-1?"1px solid #f9fafb":"none", opacity:item.visible?1:0.4 }}>
                        <div style={{ width:66, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"flex-end", paddingRight:14 }}>
                          <span style={{ fontSize:11, color:"#d1d5db", fontWeight:600, fontFamily:"monospace" }}>{String(iIdx+1).padStart(2,"0")}</span>
                        </div>
                        <div style={{ width:8, height:8, borderRadius:"50%", background:item.visible?block.color:"#d1d5db", flexShrink:0, marginRight:12 }}/>
                        <span style={{ flex:1, fontSize:13, color:item.visible?"#374151":"#9ca3af", padding:"10px 0" }}>{item.label}</span>
                        <span style={{ paddingRight:16, flexShrink:0 }}>
                          <i className={item.visible?"ri-eye-line":"ri-eye-off-line"}
                            style={{ fontSize:13, color:item.visible?"#16a34a":"#d1d5db" }}/>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom action bar */}
        <div style={{ marginTop:24, background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", padding:"16px 20px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontSize:13, color:"#6b7280" }}>
            <strong style={{ color:"#111827" }}>{visibleBlocks}</strong> blocks · <strong style={{ color:"#111827" }}>{blocks.reduce((s,b)=>s+b.items.filter(i=>i.visible).length,0)}</strong> items visible in report
          </span>
          <div style={{ display:"flex", gap:10 }}>
            <button onClick={() => router.push("/report-template")}
              style={{ padding:"8px 18px", borderRadius:8, border:"1px solid #e5e7eb", background:"#fff", color:"#374151", fontWeight:600, fontSize:13, cursor:"pointer" }}>
              Back to List
            </button>
            <button onClick={() => router.push(`/report-template/${tpl.id}`)}
              style={{ padding:"8px 18px", borderRadius:8, border:"none", background:"#2563eb", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
              <i className="ri-pencil-line"/>Edit Template
            </button>
          </div>
        </div>
      </div>
      {toast && (
        <div role="status" style={{ position:"fixed", bottom:24, right:24, background:"#111827", color:"#fff", borderRadius:10, padding:"12px 18px", fontSize:13, fontWeight:600, display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 20px rgba(0,0,0,0.25)", zIndex:9999 }}>
          <i className="ri-checkbox-circle-line" style={{ color:"#4ade80", fontSize:15 }}/>{toast}
        </div>
      )}
    </div>
  );
}
