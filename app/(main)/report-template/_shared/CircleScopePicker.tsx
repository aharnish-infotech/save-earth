"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { getBankCircles, getCircleLevelLabel } from "@/lib/data/bank-circles";
import { CircleScope, ReportTemplateRecord, findScopeConflicts } from "./model";

interface Props {
  bankIfsc: string;
  bankName: string;
  accent: string;
  scope: CircleScope;
  onChange: (scope: CircleScope) => void;
  templates: ReportTemplateRecord[];
  excludeTemplateId?: string;
}

export default function CircleScopePicker({ bankIfsc, bankName, accent, scope, onChange, templates, excludeTemplateId }: Props) {
  const [search, setSearch] = useState("");
  const circles = getBankCircles(bankIfsc);
  const level   = getCircleLevelLabel(bankIfsc);
  const selected = scope.mode === "SELECTED" ? scope.circleCodes : [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? circles.filter(c => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) : circles;
  }, [circles, search]);

  // Circles already claimed by another Active circle-specific template of this bank.
  const claimedBy = useMemo(() => {
    const map: Record<string, string> = {};
    templates
      .filter(t => t.status === "Active" && t.bankIfsc === bankIfsc && t.id !== excludeTemplateId && t.scope.mode === "SELECTED")
      .forEach(t => { if (t.scope.mode === "SELECTED") t.scope.circleCodes.forEach(c => { map[c] = t.id; }); });
    return map;
  }, [templates, bankIfsc, excludeTemplateId]);

  const conflicts = findScopeConflicts(templates, bankIfsc, scope, excludeTemplateId);

  const setSelected = (codes: string[]) => onChange({ mode: "SELECTED", circleCodes: codes });
  const toggle = (code: string) =>
    setSelected(selected.includes(code) ? selected.filter(c => c !== code) : [...selected, code]);

  const filteredCodes   = filtered.map(c => c.code);
  const allFilteredOn   = filteredCodes.length > 0 && filteredCodes.every(c => selected.includes(c));
  const someFilteredOn  = filteredCodes.some(c => selected.includes(c));
  const toggleAllFiltered = () =>
    setSelected(allFilteredOn
      ? selected.filter(c => !filteredCodes.includes(c))
      : Array.from(new Set([...selected, ...filteredCodes])));

  const nameOf = (code: string) => circles.find(c => c.code === code)?.name ?? code;

  if (circles.length === 0) {
    return (
      <div style={{ border:"1px dashed #fcd34d", background:"#fffbeb", borderRadius:10, padding:"16px 18px", display:"flex", gap:10, alignItems:"flex-start" }}>
        <i className="ri-error-warning-line" style={{ color:"#d97706", fontSize:18 }}/>
        <div style={{ fontSize:12, color:"#92400e", lineHeight:1.6 }}>
          No {level.short.toLowerCase()}s are set up for <strong>{bankName}</strong> yet. You can still save this template for all {level.short.toLowerCase()}s,
          or add them first in <Link href="/hierarchy" style={{ color:"#b45309", fontWeight:700 }}>Bank Hierarchy</Link>.
        </div>
      </div>
    );
  }

  const optionCard = (mode: CircleScope["mode"], icon: string, title: string, hint: string) => {
    const on = scope.mode === mode;
    return (
      <button type="button" role="radio" aria-checked={on} key={mode}
        onClick={() => onChange(mode === "ALL" ? { mode: "ALL" } : { mode: "SELECTED", circleCodes: selected })}
        style={{ flex:1, textAlign:"left", padding:"14px 16px", borderRadius:10, cursor:"pointer", display:"flex", gap:12, alignItems:"flex-start",
          border: on ? `2px solid ${accent}` : "1.5px solid #e5e7eb", background: on ? `${accent}0d` : "#fff", transition:"all 0.15s" }}>
        <span style={{ width:18, height:18, borderRadius:"50%", border:`2px solid ${on ? accent : "#d1d5db"}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:2 }}>
          {on && <span style={{ width:9, height:9, borderRadius:"50%", background:accent }}/>}
        </span>
        <span>
          <span style={{ display:"flex", alignItems:"center", gap:6, fontSize:13, fontWeight:800, color: on ? accent : "#111827" }}>
            <i className={icon} style={{ fontSize:15 }}/>{title}
          </span>
          <span style={{ display:"block", fontSize:11, color:"#6b7280", marginTop:3, lineHeight:1.5 }}>{hint}</span>
        </span>
      </button>
    );
  };

  return (
    <div>
      <div role="radiogroup" aria-label={`${level.short} scope`} style={{ display:"flex", gap:12, marginBottom:14 }}>
        {optionCard("ALL", "ri-checkbox-multiple-line", `All ${level.short}s (${circles.length})`,
          `Every ${level.short.toLowerCase()} of ${bankName}, including ones added later. ${level.short}-specific templates still take priority.`)}
        {optionCard("SELECTED", "ri-list-check-3", `Selected ${level.short}s`,
          `Pick one or more ${level.short.toLowerCase()}s. New ${level.short.toLowerCase()}s are not added automatically.`)}
      </div>

      {scope.mode === "SELECTED" && (
        <div style={{ border:"1px solid #e5e7eb", borderRadius:10, overflow:"hidden" }}>
          {/* Toolbar */}
          <div style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", background:"#fafafa", borderBottom:"1px solid #f3f4f6" }}>
            <button type="button" onClick={toggleAllFiltered} aria-label="Select all shown"
              style={{ display:"flex", alignItems:"center", gap:7, border:"none", background:"transparent", cursor:"pointer", fontSize:12, fontWeight:700, color:"#374151", padding:0 }}>
              <span style={{ width:16, height:16, borderRadius:4, border:`1.5px solid ${someFilteredOn ? accent : "#cbd5e1"}`, background: allFilteredOn ? accent : "#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
                {allFilteredOn ? <i className="ri-check-line" style={{ color:"#fff", fontSize:12 }}/> : someFilteredOn ? <span style={{ width:8, height:2, background:accent }}/> : null}
              </span>
              {search ? `Select all matching (${filtered.length})` : `Select all (${circles.length})`}
            </button>
            {selected.length > 0 && (
              <button type="button" onClick={() => setSelected([])}
                style={{ fontSize:11, fontWeight:700, color:"#dc2626", background:"transparent", border:"none", cursor:"pointer" }}>Clear</button>
            )}
            <div style={{ flex:1 }}/>
            <div style={{ display:"flex", alignItems:"center", gap:6, background:"#fff", border:"1px solid #e5e7eb", borderRadius:8, padding:"5px 10px", width:220 }}>
              <i className="ri-search-line" style={{ color:"#9ca3af", fontSize:13 }}/>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${level.short.toLowerCase()}…`}
                style={{ border:"none", outline:"none", fontSize:12, flex:1, color:"#374151", background:"transparent" }}/>
            </div>
            <span style={{ fontSize:11, fontWeight:700, color: selected.length ? accent : "#9ca3af", whiteSpace:"nowrap" }}>
              {selected.length} of {circles.length} selected
            </span>
          </div>

          {/* Checklist */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:6, padding:10, maxHeight:260, overflowY:"auto" }}>
            {filtered.length === 0 && (
              <div style={{ gridColumn:"1 / -1", padding:16, textAlign:"center", fontSize:12, color:"#9ca3af" }}>No {level.short.toLowerCase()}s match “{search}”</div>
            )}
            {filtered.map(c => {
              const on = selected.includes(c.code);
              const owner = claimedBy[c.code];
              return (
                <button type="button" key={c.code} role="checkbox" aria-checked={on} onClick={() => toggle(c.code)}
                  style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 10px", borderRadius:8, cursor:"pointer", textAlign:"left",
                    border: on ? `1.5px solid ${accent}` : "1px solid #eef0f3", background: on ? `${accent}0f` : "#fff" }}>
                  <span style={{ width:16, height:16, borderRadius:4, border:`1.5px solid ${on ? accent : "#cbd5e1"}`, background: on ? accent : "#fff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    {on && <i className="ri-check-line" style={{ color:"#fff", fontSize:12 }}/>}
                  </span>
                  <span style={{ minWidth:0, flex:1 }}>
                    <span style={{ display:"block", fontSize:12.5, fontWeight:600, color:"#111827" }}>{c.name}</span>
                    <span style={{ display:"block", fontSize:10, color:"#9ca3af", fontFamily:"monospace" }}>{c.code}</span>
                  </span>
                  {owner && (
                    <span title={`Already mapped in active template ${owner}`} style={{ fontSize:9, fontWeight:700, color:"#b45309", background:"#fef3c7", borderRadius:4, padding:"1px 5px", flexShrink:0 }}>{owner}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected chips */}
          {selected.length > 0 && (
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, padding:"10px 12px", borderTop:"1px solid #f3f4f6" }}>
              {selected.map(code => (
                <span key={code} style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:11, fontWeight:600, color:accent, background:`${accent}12`, border:`1px solid ${accent}30`, borderRadius:20, padding:"3px 6px 3px 10px" }}>
                  {nameOf(code)}
                  <button type="button" onClick={() => toggle(code)} aria-label={`Remove ${nameOf(code)}`}
                    style={{ border:"none", background:"transparent", cursor:"pointer", color:accent, padding:0, display:"flex" }}>
                    <i className="ri-close-line" style={{ fontSize:13 }}/>
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {conflicts.length > 0 && (
        <div role="alert" style={{ marginTop:12, background:"#fffbeb", border:"1px solid #fcd34d", borderRadius:10, padding:"10px 14px", display:"flex", gap:10 }}>
          <i className="ri-error-warning-line" style={{ color:"#d97706", fontSize:16, marginTop:1 }}/>
          <div style={{ fontSize:12, color:"#92400e", lineHeight:1.6 }}>
            <strong>Overlaps with active templates.</strong> Only one active template can own a {level.short.toLowerCase()}. Save as Draft, or remove these first:
            <ul style={{ margin:"4px 0 0", paddingLeft:18 }}>
              {conflicts.map(c => (
                <li key={c.templateId}>
                  <strong>{c.templateId}</strong> {c.templateName} — {c.circleCodes === "ALL" ? `already set for all ${level.short.toLowerCase()}s` : c.circleCodes.map(nameOf).join(", ")}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
