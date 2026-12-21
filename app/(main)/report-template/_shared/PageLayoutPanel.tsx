"use client";

import React from "react";
import {
  BlockPageLayout, IMAGES_PER_PAGE_OPTIONS, IMAGE_FIT_LABELS, ImageFit, ImagesPerPage, ORIENTATION_LABELS,
  Orientation, PAGE_BREAK_LABELS, PageBreak, ReportBlock,
} from "./model";

interface Props {
  block: ReportBlock;
  onChange: (page: BlockPageLayout) => void;
}

const LBL: React.CSSProperties = { fontSize:10, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6, display:"block" };

/** Tiny A4 sheet illustrating each page-break mode. */
function BreakIllustration({ mode, color }: { mode: PageBreak; color: string }) {
  const sheet: React.CSSProperties = { width:22, height:30, border:"1.5px solid #cbd5e1", borderRadius:2, background:"#fff", display:"flex", flexDirection:"column", gap:2, padding:2, boxSizing:"border-box" };
  const bar = (c: string, h = 4): React.CSSProperties => ({ height:h, borderRadius:1, background:c });
  if (mode === "FLOW") return (
    <div style={sheet}><div style={bar("#cbd5e1")}/><div style={bar("#cbd5e1")}/><div style={bar(color, 8)}/></div>
  );
  if (mode === "NEW_PAGE") return (
    <div style={{ display:"flex", gap:3 }}>
      <div style={sheet}><div style={bar("#cbd5e1")}/></div>
      <div style={sheet}><div style={bar(color, 10)}/><div style={bar("#cbd5e1")}/></div>
    </div>
  );
  return (
    <div style={{ display:"flex", gap:3 }}>
      <div style={sheet}><div style={bar("#cbd5e1")}/></div>
      <div style={{ ...sheet, borderColor:color }}><div style={{ ...bar(color), flex:1 }}/></div>
      <div style={sheet}><div style={bar("#cbd5e1")}/></div>
    </div>
  );
}

/** Mini grid showing how many images print per page. */
function GridIcon({ n, active }: { n: ImagesPerPage; active: boolean }) {
  const cols = n === 1 ? 1 : 2;
  const c = active ? "#2563eb" : "#cbd5e1";
  return (
    <div style={{ width:18, height:24, display:"grid", gridTemplateColumns:`repeat(${cols},1fr)`, gap:1.5, border:`1.5px solid ${c}`, borderRadius:2, padding:1.5, boxSizing:"border-box" }}>
      {Array.from({ length: n }, (_, i) => <span key={i} style={{ background:c, borderRadius:1 }}/>)}
    </div>
  );
}

export default function PageLayoutPanel({ block, onChange }: Props) {
  const p = block.page;
  const set = <K extends keyof BlockPageLayout>(k: K, v: BlockPageLayout[K]) => onChange({ ...p, [k]: v });
  const isImages = block.type === "images";

  return (
    <div style={{ padding:"12px 16px 14px", borderBottom:"1px solid #f3f4f6", background:"#fcfcfd" }}>
      <div style={{ fontSize:11, fontWeight:800, color:"#111827", marginBottom:10, display:"flex", alignItems:"center", gap:6 }}>
        <i className="ri-pages-line" style={{ color:"#2563eb" }}/>Page Layout
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1.6fr 0.8fr", gap:16 }}>
        {/* Page break */}
        <div>
          <span style={LBL}>Placement</span>
          <div role="radiogroup" aria-label="Page placement" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
            {(Object.keys(PAGE_BREAK_LABELS) as PageBreak[]).map(mode => {
              const on = p.pageBreak === mode;
              const info = PAGE_BREAK_LABELS[mode];
              return (
                <button type="button" role="radio" aria-checked={on} key={mode} onClick={() => set("pageBreak", mode)} title={info.hint}
                  style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 10px", borderRadius:9, cursor:"pointer", textAlign:"left",
                    border: on ? `1.5px solid ${block.color}` : "1px solid #e5e7eb", background: on ? `${block.color}0d` : "#fff" }}>
                  <BreakIllustration mode={mode} color={on ? block.color : "#94a3b8"}/>
                  <span>
                    <span style={{ display:"block", fontSize:12, fontWeight:700, color: on ? block.color : "#374151" }}>{info.label}</span>
                    <span style={{ display:"block", fontSize:10, color:"#9ca3af", lineHeight:1.35 }}>{info.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Orientation */}
        <div>
          <span style={LBL}>Orientation</span>
          <div style={{ display:"flex", gap:8 }}>
            {(Object.keys(ORIENTATION_LABELS) as Orientation[]).map(o => {
              const on = p.orientation === o;
              return (
                <button type="button" key={o} aria-pressed={on} onClick={() => set("orientation", o)}
                  style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:7, padding:"10px 8px", borderRadius:9, cursor:"pointer",
                    border: on ? "1.5px solid #2563eb" : "1px solid #e5e7eb", background: on ? "#eff6ff" : "#fff", color: on ? "#2563eb" : "#374151", fontSize:12, fontWeight:700 }}>
                  <span style={{ width: o === "PORTRAIT" ? 12 : 16, height: o === "PORTRAIT" ? 16 : 12, border:`1.5px solid ${on ? "#2563eb" : "#94a3b8"}`, borderRadius:2 }}/>
                  {ORIENTATION_LABELS[o]}
                </button>
              );
            })}
          </div>
          {p.orientation === "LANDSCAPE" && (
            <div style={{ fontSize:10, color:"#9ca3af", marginTop:6 }}>Landscape always starts on its own page.</div>
          )}
        </div>
      </div>

      {!isImages && (
        <label style={{ display:"flex", alignItems:"center", gap:8, marginTop:12, fontSize:12, color:"#374151", cursor:"pointer" }}>
          <input type="checkbox" checked={p.keepTogether} onChange={e => set("keepTogether", e.target.checked)}/>
          <span><strong>Keep together</strong> — don’t split this section across two pages (moves it to the next page if it doesn’t fit)</span>
        </label>
      )}

      {/* Image options */}
      {isImages && (
        <div style={{ display:"grid", gridTemplateColumns:"1.6fr 0.8fr", gap:16, marginTop:14 }}>
          <div>
            <span style={LBL}>Images per page</span>
            <div style={{ display:"flex", gap:8 }}>
              {IMAGES_PER_PAGE_OPTIONS.map(n => {
                const on = p.imagesPerPage === n;
                return (
                  <button type="button" key={n} aria-pressed={on} onClick={() => set("imagesPerPage", n as ImagesPerPage)}
                    style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:8, padding:"8px", borderRadius:9, cursor:"pointer",
                      border: on ? "1.5px solid #2563eb" : "1px solid #e5e7eb", background: on ? "#eff6ff" : "#fff", color: on ? "#2563eb" : "#374151", fontSize:12, fontWeight:700 }}>
                    <GridIcon n={n} active={on}/>{n === 1 ? "1 · Full page" : n}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <span style={LBL}>Image fit</span>
            <select value={p.imageFit} onChange={e => set("imageFit", e.target.value as ImageFit)}
              style={{ width:"100%", fontSize:12, fontWeight:600, border:"1px solid #e5e7eb", borderRadius:8, padding:"9px 8px", background:"#fff", cursor:"pointer" }}>
              {(Object.keys(IMAGE_FIT_LABELS) as ImageFit[]).map(f => <option key={f} value={f}>{IMAGE_FIT_LABELS[f]}</option>)}
            </select>
            <label style={{ display:"flex", alignItems:"center", gap:6, marginTop:8, fontSize:12, color:"#374151", cursor:"pointer" }}>
              <input type="checkbox" checked={p.showCaption} onChange={e => set("showCaption", e.target.checked)}/>
              Print caption under each image
            </label>
            <label style={{ display:"flex", alignItems:"center", gap:6, marginTop:6, fontSize:12, color:"#374151", cursor:"pointer" }}>
              <input type="checkbox" checked={p.naWhenMissing} onChange={e => set("naWhenMissing", e.target.checked)}/>
              Print “NA” in empty photo slots
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
