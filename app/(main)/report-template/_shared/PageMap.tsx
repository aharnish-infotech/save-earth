"use client";

import React from "react";
import { CONDITION_LABELS, ReportBlock, planPages } from "./model";

interface Props {
  blocks: ReportBlock[];
  titles: Record<string, string>;   // printed headings
}

/** Visual page plan — which sections start a page, which share one, which take a full page. */
export default function PageMap({ blocks, titles }: Props) {
  const pages = planPages(blocks);
  const byId = Object.fromEntries(blocks.map(b => [b.id, b]));

  return (
    <div style={{ marginTop:20, background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", padding:"14px 18px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
        <i className="ri-file-pdf-line" style={{ color:"#dc2626", fontSize:15 }}/>
        <span style={{ fontSize:13, fontWeight:700, color:"#111827" }}>Page Map</span>
        <span style={{ fontSize:11, color:"#9ca3af" }}>· {pages.length} page starts</span>
      </div>
      <div style={{ fontSize:11, color:"#9ca3af", marginBottom:12 }}>
        Approximate — tables and photo grids may run onto extra pages depending on the audit data.
      </div>

      <div style={{ display:"flex", gap:12, overflowX:"auto", paddingBottom:6, alignItems:"flex-end" }}>
        {pages.map((pg, i) => {
          const landscape = pg.orientation === "LANDSCAPE";
          const first = byId[pg.blockIds[0]];
          return (
            <div key={pg.blockIds[0]} style={{ flexShrink:0, display:"flex", flexDirection:"column", alignItems:"center", gap:5 }}>
              <div style={{ position:"relative" }}>
                {pg.mayRepeat && (
                  <div aria-hidden style={{ position:"absolute", inset:0, transform:"translate(4px,-4px)", border:"1px dashed #cbd5e1", borderRadius:4, background:"#f8fafc" }}/>
                )}
                <div style={{ position:"relative", width: landscape ? 118 : 84, height: landscape ? 84 : 118, background:"#fff", borderRadius:4,
                  border: pg.fullPage ? `2px solid ${first.color}` : "1px solid #d1d5db", boxShadow:"0 2px 6px rgba(0,0,0,0.06)", padding:5, boxSizing:"border-box",
                  display:"flex", flexDirection:"column", gap:3, overflow:"hidden" }}>
                  {pg.blockIds.map(id => {
                    const b = byId[id];
                    return (
                      <div key={id} title={titles[id]} style={{ background:b.bg, borderLeft:`2px solid ${b.color}`, borderRadius:2, padding:"2px 3px", flex: pg.fullPage ? 1 : undefined }}>
                        <div style={{ fontSize:7.5, fontWeight:700, color:b.color, lineHeight:1.2, overflow:"hidden", display:"-webkit-box", WebkitLineClamp: pg.fullPage ? 4 : 2, WebkitBoxOrient:"vertical" }}>
                          {titles[id]}
                        </div>
                        {b.type === "images" && (
                          <div style={{ fontSize:6.5, color:"#6b7280" }}>{b.page.imagesPerPage === 1 ? "1 image / page" : `${b.page.imagesPerPage} images / page`}</div>
                        )}
                        {b.condition !== "ALWAYS" && (
                          <div style={{ fontSize:6.5, color:"#b45309" }}>{CONDITION_LABELS[b.condition]}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <span style={{ fontSize:10, fontWeight:700, color:"#6b7280" }}>
                P{i + 1}{pg.fullPage ? " · Full" : ""}{landscape ? " · ⟷" : ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
