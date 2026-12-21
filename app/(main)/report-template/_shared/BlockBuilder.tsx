"use client";

import React, { useState } from "react";
import PageLayoutPanel from "./PageLayoutPanel";
import PageMap from "./PageMap";
import {
  BlockCondition, CONDITION_LABELS, PAGE_BREAK_LABELS, PageBreak, ReportBlock, ReportFormatSettings, TYPE_COLORS, TYPE_LABELS,
  EXCLUDED_FROM_PDF, enforcePinned, planPages, printedBlockTitles,
} from "./model";

interface Props {
  blocks: ReportBlock[];
  onChange: (next: ReportBlock[]) => void;
  numbering: Pick<ReportFormatSettings, "annexureNumbering" | "numberSections">;
}

const ICON_BTN: React.CSSProperties = { width:32, height:32, border:"none", cursor:"pointer", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center" };

export default function BlockBuilder({ blocks, onChange, numbering }: Props) {
  const [dragBlockIdx, setDragBlockIdx] = useState<number | null>(null);
  const [dragOverIdx,  setDragOverIdx]  = useState<number | null>(null);
  const [dragItemKey,  setDragItemKey]  = useState<string | null>(null);
  const [dragItemOver, setDragItemOver] = useState<string | null>(null);
  const [renamingId,   setRenamingId]   = useState<string | null>(null);

  const printed = printedBlockTitles(blocks, numbering);
  const patch = (id: string, p: Partial<ReportBlock>) => onChange(blocks.map(b => b.id === id ? { ...b, ...p } : b));

  const moveBlock = (from: number, to: number) => {
    if (from === to) return;
    const next = [...blocks];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(enforcePinned(next));   // Certified Auditor always stays last
  };

  const moveItem = (blockId: string, from: number, to: number) =>
    onChange(blocks.map(b => {
      if (b.id !== blockId || from === to) return b;
      const items = [...b.items];
      const [moved] = items.splice(from, 1);
      items.splice(to, 0, moved);
      return { ...b, items };
    }));

  const setAllItems = (blockId: string, visible: boolean) =>
    onChange(blocks.map(b => b.id !== blockId ? b : { ...b, items: b.items.map(i => ({ ...i, visible })) }));

  const toggleItem = (blockId: string, itemId: string) =>
    onChange(blocks.map(b => b.id !== blockId ? b : { ...b, items: b.items.map(i => i.id === itemId ? { ...i, visible: !i.visible } : i) }));

  const visibleCount = blocks.filter(b => b.visible).length;
  const conditional  = blocks.filter(b => b.visible && b.condition !== "ALWAYS").length;
  const questions    = blocks.filter(b => b.type === "questions" && b.visible).reduce((s, b) => s + b.items.filter(i => i.visible).length, 0);

  return (
    <div>
      {/* Help */}
      <div style={{ background:"#eff6ff", border:"1px solid #bfdbfe", borderRadius:10, padding:"12px 16px", marginBottom:18, display:"flex", gap:10 }}>
        <i className="ri-information-line" style={{ fontSize:16, color:"#2563eb", marginTop:1 }}/>
        <div style={{ fontSize:12, color:"#1e40af", lineHeight:1.6 }}>
          Drag <strong>⠿</strong> to reorder. <i className="ri-eye-line"/> shows or hides a block. <i className="ri-pencil-line"/> renames the heading for this bank.
          <strong> Print when</strong> makes a block appear only for matching branches (e.g. HT annexure only for HT branches).
          <strong> Page</strong> sets whether a section continues, starts a new page, or takes a full page — expand a block for orientation and images per page.
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:12, marginBottom:18 }}>
        {[
          { label:"Total Blocks",      value:blocks.length,               icon:"ri-layout-3-line",      color:"#2563eb", bg:"#eff6ff" },
          { label:"Visible in Report", value:visibleCount,                icon:"ri-eye-line",           color:"#16a34a", bg:"#f0fdf4" },
          { label:"Conditional",       value:conditional,                 icon:"ri-git-branch-line",    color:"#d97706", bg:"#fffbeb" },
          { label:"Active Questions",  value:questions,                   icon:"ri-questionnaire-line", color:"#7c3aed", bg:"#f5f3ff" },
          { label:"Page Starts",       value:planPages(blocks).length,    icon:"ri-pages-line",         color:"#0f766e", bg:"#f0fdfa" },
        ].map(s => (
          <div key={s.label} style={{ background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", padding:"12px 16px", display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:36, height:36, borderRadius:9, background:s.bg, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <i className={s.icon} style={{ fontSize:16, color:s.color }}/>
            </div>
            <div>
              <div style={{ fontSize:20, fontWeight:800, color:s.color }}>{s.value}</div>
              <div style={{ fontSize:10, color:"#9ca3af", fontWeight:600 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Blocks */}
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {blocks.map((block, idx) => {
          const tc = TYPE_COLORS[block.type];
          const visItems = block.items.filter(i => i.visible).length;
          const isOver = dragOverIdx === idx && dragBlockIdx !== idx;
          return (
            <div key={block.id}
              onDragOver={e => { e.preventDefault(); if (dragOverIdx !== idx) setDragOverIdx(idx); }}
              onDrop={e => { e.preventDefault(); if (dragBlockIdx !== null) moveBlock(dragBlockIdx, idx); setDragBlockIdx(null); setDragOverIdx(null); }}
              style={{ background:"#fff", borderRadius:12, border: isOver ? "2px dashed #2563eb" : "1px solid #e5e7eb", overflow:"hidden",
                opacity: dragBlockIdx === idx ? 0.3 : block.visible ? 1 : 0.55, transition:"opacity 0.15s" }}>

              <div style={{ display:"flex", alignItems:"center", borderLeft:`4px solid ${block.visible ? block.color : "#d1d5db"}` }}>
                {block.pinned === "LAST" ? (
                  <div title="Always printed last" style={{ padding:"0 8px 0 12px", color:"#9ca3af", display:"flex" }}>
                    <i className="ri-lock-line" style={{ fontSize:16 }}/>
                  </div>
                ) : (
                  <div draggable onDragStart={() => setDragBlockIdx(idx)} onDragEnd={() => { setDragBlockIdx(null); setDragOverIdx(null); }}
                    title="Drag to reorder" style={{ cursor:"grab", padding:"0 8px 0 12px", color:"#c4c9d4", display:"flex" }}>
                    <i className="ri-draggable" style={{ fontSize:18 }}/>
                  </div>
                )}
                <span style={{ width:24, height:24, borderRadius:6, background: block.visible ? block.bg : "#f3f4f6", color: block.visible ? block.color : "#9ca3af", fontSize:11, fontWeight:800, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{idx + 1}</span>
                <div style={{ width:38, height:38, borderRadius:10, background: block.visible ? block.bg : "#f3f4f6", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, margin:"12px 12px 12px 10px" }}>
                  <i className={block.icon} style={{ fontSize:17, color: block.visible ? block.color : "#9ca3af" }}/>
                </div>

                <div style={{ flex:1, minWidth:0 }}>
                  {renamingId === block.id ? (
                    <input autoFocus defaultValue={block.customTitle || block.title} maxLength={80} aria-label="Block heading"
                      onBlur={e => { const v = e.target.value.trim(); patch(block.id, { customTitle: v && v !== block.title ? v : undefined }); setRenamingId(null); }}
                      onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setRenamingId(null); }}
                      style={{ fontSize:13, fontWeight:700, border:"1.5px solid #2563eb", borderRadius:6, padding:"4px 8px", width:"70%", outline:"none" }}/>
                  ) : (
                    <div style={{ display:"flex", alignItems:"center", gap:7, flexWrap:"wrap" }}>
                      <span style={{ fontSize:13, fontWeight:700, color: block.visible ? "#111827" : "#9ca3af" }}>{printed[block.id]}</span>
                      <button type="button" onClick={() => setRenamingId(block.id)} aria-label="Rename heading" title="Rename heading for this bank"
                        style={{ border:"none", background:"transparent", cursor:"pointer", color:"#9ca3af", padding:0, display:"flex" }}>
                        <i className="ri-pencil-line" style={{ fontSize:13 }}/>
                      </button>
                      <span style={{ fontSize:10, fontWeight:700, borderRadius:20, padding:"2px 8px", color:tc.color, background:tc.bg }}>{TYPE_LABELS[block.type]}</span>
                      {block.customTitle && <span style={{ fontSize:10, fontWeight:700, color:"#2563eb", background:"#eff6ff", borderRadius:20, padding:"2px 8px" }}>Renamed</span>}
                      {block.pinned === "LAST" && <span style={{ fontSize:10, fontWeight:700, color:"#374151", background:"#f3f4f6", borderRadius:20, padding:"2px 8px" }}>Always last</span>}
                      {!block.visible && <span style={{ fontSize:10, fontWeight:700, color:"#9ca3af", background:"#f3f4f6", borderRadius:20, padding:"2px 8px" }}>Hidden</span>}
                    </div>
                  )}
                  <div style={{ fontSize:11, color:"#9ca3af", marginTop:1 }}>{block.subtitle}</div>
                </div>

                <label style={{ display:"flex", alignItems:"center", gap:6, marginRight:10, flexShrink:0 }}>
                  <span style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase" }}>Page</span>
                  <select value={block.page.pageBreak} onChange={e => patch(block.id, { page: { ...block.page, pageBreak: e.target.value as PageBreak } })}
                    title={PAGE_BREAK_LABELS[block.page.pageBreak].hint}
                    style={{ fontSize:11, fontWeight:600, border:"1px solid #e5e7eb", borderRadius:6, padding:"4px 6px", cursor:"pointer",
                      background: block.page.pageBreak === "FULL_PAGE" ? "#111827" : block.page.pageBreak === "NEW_PAGE" ? "#eff6ff" : "#fff",
                      color: block.page.pageBreak === "FULL_PAGE" ? "#fff" : block.page.pageBreak === "NEW_PAGE" ? "#1d4ed8" : "#374151" }}>
                    {(Object.keys(PAGE_BREAK_LABELS) as PageBreak[]).map(m => <option key={m} value={m}>{PAGE_BREAK_LABELS[m].label}</option>)}
                  </select>
                  {block.page.orientation === "LANDSCAPE" && <span title="Landscape" style={{ fontSize:10, fontWeight:700, color:"#7c3aed", background:"#f5f3ff", borderRadius:5, padding:"2px 6px" }}>⟷ Landscape</span>}
                </label>

                <label style={{ display:"flex", alignItems:"center", gap:6, marginRight:10, flexShrink:0 }}>
                  <span style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase" }}>Print when</span>
                  <select value={block.condition} onChange={e => patch(block.id, { condition: e.target.value as BlockCondition })}
                    style={{ fontSize:11, fontWeight:600, border:"1px solid #e5e7eb", borderRadius:6, padding:"4px 6px", background: block.condition === "ALWAYS" ? "#fff" : "#fffbeb", color: block.condition === "ALWAYS" ? "#374151" : "#b45309", cursor:"pointer" }}>
                    {(Object.keys(CONDITION_LABELS) as BlockCondition[]).map(c => <option key={c} value={c}>{CONDITION_LABELS[c]}</option>)}
                  </select>
                </label>

                <span style={{ fontSize:11, fontWeight:600, color:"#6b7280", background:"#f3f4f6", borderRadius:20, padding:"3px 10px", marginRight:8, flexShrink:0 }}>{visItems}/{block.items.length}</span>
                <div style={{ display:"flex", gap:4, paddingRight:12, flexShrink:0 }}>
                  <button type="button" onClick={() => patch(block.id, { visible: !block.visible })} aria-label={block.visible ? "Hide block" : "Show block"}
                    style={{ ...ICON_BTN, background: block.visible ? "#f0fdf4" : "#f9fafb", color: block.visible ? "#16a34a" : "#9ca3af" }}>
                    <i className={block.visible ? "ri-eye-line" : "ri-eye-off-line"} style={{ fontSize:15 }}/>
                  </button>
                  <button type="button" onClick={() => patch(block.id, { expanded: !block.expanded })} aria-label={block.expanded ? "Collapse" : "Expand items"} aria-expanded={block.expanded}
                    style={{ ...ICON_BTN, background: block.expanded ? "#eff6ff" : "#f9fafb", color: block.expanded ? "#2563eb" : "#6b7280" }}>
                    <i className={block.expanded ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"} style={{ fontSize:18 }}/>
                  </button>
                </div>
              </div>

              {block.expanded && (
                <div style={{ borderTop:"1px solid #f3f4f6" }}>
                  <PageLayoutPanel block={block} onChange={page => patch(block.id, { page })}/>
                  <div style={{ padding:"8px 16px", background:"#fafafa", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                    <span style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.06em" }}>Drag to reorder · {TYPE_LABELS[block.type]}</span>
                    <div style={{ display:"flex", gap:6 }}>
                      <button type="button" onClick={() => setAllItems(block.id, true)}  style={{ fontSize:11, fontWeight:700, color:"#16a34a", background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:6, padding:"3px 10px", cursor:"pointer" }}>Show all</button>
                      <button type="button" onClick={() => setAllItems(block.id, false)} style={{ fontSize:11, fontWeight:700, color:"#dc2626", background:"#fef2f2", border:"1px solid #fecaca", borderRadius:6, padding:"3px 10px", cursor:"pointer" }}>Hide all</button>
                    </div>
                  </div>
                  <div style={{ padding:"10px 12px", display:"flex", flexDirection:"column", gap:6 }}>
                    {block.items.map((item, iIdx) => {
                      const key = `${block.id}__${iIdx}`;
                      const over = dragItemOver === key && dragItemKey !== key;
                      return (
                        <div key={item.id}
                          onDragOver={e => { e.preventDefault(); e.stopPropagation(); if (dragItemOver !== key) setDragItemOver(key); }}
                          onDrop={e => {
                            e.preventDefault(); e.stopPropagation();
                            if (dragItemKey) {
                              const [fromBlock, fromIdx] = dragItemKey.split("__");
                              if (fromBlock === block.id) moveItem(block.id, Number(fromIdx), iIdx);
                            }
                            setDragItemKey(null); setDragItemOver(null);
                          }}
                          style={{ display:"flex", alignItems:"center", borderRadius:8, border: over ? "1.5px dashed #2563eb" : "1px solid #e8eaed",
                            background: over ? "#eff6ff" : item.visible ? "#fff" : "#fafafa", opacity: dragItemKey === key ? 0.3 : item.visible ? 1 : 0.5 }}>
                          <div draggable onDragStart={e => { e.stopPropagation(); setDragItemKey(key); }} onDragEnd={() => { setDragItemKey(null); setDragItemOver(null); }}
                            style={{ cursor:"grab", padding:"10px", color:"#c4c9d4" }}>
                            <i className="ri-draggable" style={{ fontSize:15 }}/>
                          </div>
                          <span style={{ fontSize:11, color:"#c4c9d4", fontWeight:700, fontFamily:"monospace", minWidth:24 }}>{String(iIdx + 1).padStart(2, "0")}</span>
                          <span style={{ width:7, height:7, borderRadius:"50%", background: item.visible ? block.color : "#d1d5db", margin:"0 12px" }}/>
                          <span style={{ flex:1, fontSize:13, color: item.visible ? "#1f2937" : "#9ca3af", padding:"10px 0" }}>{item.label}</span>
                          <button type="button" onClick={() => toggleItem(block.id, item.id)} aria-label={item.visible ? `Hide ${item.label}` : `Show ${item.label}`}
                            style={{ ...ICON_BTN, width:30, height:30, marginRight:8, background: item.visible ? "#f0fdf4" : "transparent", color: item.visible ? "#16a34a" : "#d1d5db" }}>
                            <i className={item.visible ? "ri-eye-line" : "ri-eye-off-line"} style={{ fontSize:14 }}/>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PageMap blocks={blocks} titles={printed}/>

      {/* Pages the report must never contain */}
      <div style={{ marginTop:14, background:"#fafafa", border:"1px dashed #e5e7eb", borderRadius:12, padding:"12px 16px" }}>
        <div style={{ fontSize:12, fontWeight:700, color:"#374151", marginBottom:6, display:"flex", alignItems:"center", gap:6 }}>
          <i className="ri-forbid-line" style={{ color:"#9ca3af" }}/>Never printed in any report
        </div>
        <ul style={{ margin:0, paddingLeft:18, fontSize:11.5, color:"#6b7280", lineHeight:1.7 }}>
          {EXCLUDED_FROM_PDF.map(x => <li key={x.name}><strong style={{ color:"#374151" }}>{x.name}</strong> — {x.reason}</li>)}
        </ul>
      </div>
    </div>
  );
}
