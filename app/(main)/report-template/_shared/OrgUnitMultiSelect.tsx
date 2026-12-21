"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { getLevelStyle } from "@/lib/bank-hierarchy-store";
import { getBankOrgUnits, getLevelPath, unitLabel } from "@/lib/data/org-units";
import { ReportTemplateRecord, findScopeConflicts } from "./model";

interface Props {
  bankIfsc: string;
  bankName: string;
  value: string[];                       // selected unit codes
  onChange: (codes: string[]) => void;
  templates: ReportTemplateRecord[];     // to find offices already mapped in other templates
  excludeTemplateId?: string;
}

const CHIP_LIMIT = 24;

/**
 * Searchable multi-select of a bank's offices at every hierarchy level.
 * Offices not yet mapped are listed first and can be selected; offices already
 * mapped in another (Active or Draft) template are listed at the bottom, locked,
 * with a link to that template — the mapping must be removed there first.
 * Selected offices show as removable capsules above the search box.
 */
export default function OrgUnitMultiSelect({ bankIfsc, bankName, value, onChange, templates, excludeTemplateId }: Props) {
  const [open,      setOpen]      = useState(false);
  const [search,    setSearch]    = useState("");
  const [showAll,   setShowAll]   = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const units  = getBankOrgUnits(bankIfsc);
  const byCode = useMemo(() => Object.fromEntries(units.map(u => [u.code, u])), [units]);

  // Close when clicking outside the control.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? units.filter(u => u.name.toLowerCase().includes(q) || u.code.toLowerCase().includes(q) || u.levelName.toLowerCase().includes(q)) : units;
  }, [units, search]);


  // Offices already mapped in another non-archived template of this bank.
  const claimedBy = useMemo(() => {
    const map: Record<string, { id: string; name: string }> = {};
    templates
      .filter(t => t.status !== "Archived" && t.bankIfsc === bankIfsc && t.id !== excludeTemplateId)
      .forEach(t => t.unitCodes.forEach(c => { map[c] = { id: t.id, name: t.name }; }));
    return map;
  }, [templates, bankIfsc, excludeTemplateId]);

  const available = useMemo(() => filtered.filter(u => !claimedBy[u.code] || value.includes(u.code)), [filtered, claimedBy, value]);
  const mapped    = useMemo(() => filtered.filter(u =>  claimedBy[u.code] && !value.includes(u.code)), [filtered, claimedBy, value]);

  const groups = useMemo(() => {
    const out: { level: string; levelName: string; items: typeof available }[] = [];
    for (const u of available) {
      const g = out.find(x => x.level === u.level);
      if (g) g.items.push(u); else out.push({ level: u.level, levelName: u.levelName, items: [u] });
    }
    return out;
  }, [available]);

  const conflicts = findScopeConflicts(templates, bankIfsc, value, excludeTemplateId);

  const toggle = (code: string) => onChange(value.includes(code) ? value.filter(c => c !== code) : [...value, code]);
  const filteredCodes = available.map(u => u.code);   // "Select all" never picks mapped offices
  const allOn  = filteredCodes.length > 0 && filteredCodes.every(c => value.includes(c));
  const someOn = filteredCodes.some(c => value.includes(c));
  const toggleAll = () => onChange(allOn
    ? value.filter(c => !filteredCodes.includes(c))
    : Array.from(new Set([...value, ...filteredCodes])));

  const visibleChips = showAll ? value : value.slice(0, CHIP_LIMIT);

  if (units.length === 0) {
    return (
      <div style={{ border:"1px dashed #fcd34d", background:"#fffbeb", borderRadius:10, padding:"14px 16px", fontSize:12, color:"#92400e" }}>
        <i className="ri-error-warning-line"/> No offices are set up for <strong>{bankName}</strong> yet. Add them in Organisation / Bank Hierarchy first.
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      {/* Capsules */}
      {value.length > 0 && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:10 }}>
          {visibleChips.map(code => {
            const u = byCode[code];
            const st = getLevelStyle(u?.level ?? "");
            return (
              <span key={code} style={{ display:"inline-flex", alignItems:"center", gap:7, background:st.bg, border:`1px solid ${st.border}`, borderRadius:8, padding:"6px 8px 6px 11px" }}>
                <i className="ri-checkbox-circle-fill" style={{ fontSize:14, color:st.color }}/>
                <span style={{ fontSize:12.5, fontWeight:700, color:st.color }}>{code}</span>
                <span style={{ fontSize:12.5, color:"#374151" }}>— {u?.name ?? code}</span>
                <button type="button" onClick={() => toggle(code)} aria-label={`Remove ${unitLabel(bankIfsc, code)}`}
                  style={{ border:"none", background:"transparent", cursor:"pointer", color:"#9ca3af", padding:0, display:"flex", marginLeft:2 }}>
                  <i className="ri-close-line" style={{ fontSize:15 }}/>
                </button>
              </span>
            );
          })}
          {value.length > CHIP_LIMIT && (
            <button type="button" onClick={() => setShowAll(v => !v)}
              style={{ fontSize:12, fontWeight:700, color:"#2563eb", background:"#eff6ff", border:"1px solid #bfdbfe", borderRadius:8, padding:"6px 11px", cursor:"pointer" }}>
              {showAll ? "Show less" : `+${value.length - CHIP_LIMIT} more`}
            </button>
          )}
          {value.length > 1 && (
            <button type="button" onClick={() => onChange([])}
              style={{ fontSize:12, fontWeight:700, color:"#dc2626", background:"transparent", border:"none", cursor:"pointer", padding:"6px 4px" }}>
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Search + dropdown */}
      <div style={{ position:"relative" }}>
        <div style={{ display:"flex", alignItems:"center", border:`1.5px solid ${open ? "#2563eb" : "#d1d5db"}`, borderRadius:8, background:"#fff" }}>
          <i className="ri-search-line" style={{ fontSize:14, color:"#9ca3af", padding:"0 12px" }}/>
          <input
            role="combobox" aria-expanded={open} aria-controls="org-unit-listbox" aria-autocomplete="list"
            value={search}
            onChange={e => { setSearch(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={e => {
              if (e.key === "Escape") setOpen(false);
              if (e.key === "Enter" && available[0]) { e.preventDefault(); toggle(available[0].code); }
            }}
            placeholder={value.length ? "Add more offices…" : `Search or select ${getLevelPath(bankIfsc)}…`}
            style={{ flex:1, padding:"10px 0", border:"none", outline:"none", fontSize:13, color:"#374151", background:"transparent" }}
          />
          <span style={{ fontSize:11, fontWeight:700, color: value.length ? "#2563eb" : "#9ca3af", padding:"0 6px", whiteSpace:"nowrap" }}>
            {value.length} selected
          </span>
          <button type="button" onClick={() => setOpen(o => !o)} aria-label={open ? "Close list" : "Open list"}
            style={{ border:"none", background:"transparent", cursor:"pointer", color:"#2563eb", padding:"0 12px", display:"flex" }}>
            <i className={open ? "ri-arrow-up-s-line" : "ri-arrow-down-s-line"} style={{ fontSize:18 }}/>
          </button>
        </div>

        {open && (
          <div id="org-unit-listbox" role="listbox" aria-multiselectable="true"
            style={{ position:"absolute", top:"calc(100% + 4px)", left:0, right:0, background:"#fff", border:"1px solid #e5e7eb", borderRadius:10, boxShadow:"0 8px 24px rgba(0,0,0,0.12)", zIndex:50, overflow:"hidden" }}>
            {/* Select all */}
            <button type="button" onClick={toggleAll} disabled={available.length === 0}
              style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 14px", border:"none", borderBottom:"1px solid #f3f4f6", background:"#fafafa", cursor:"pointer", textAlign:"left" }}>
              <span style={{ width:16, height:16, borderRadius:4, border:`1.5px solid ${someOn ? "#2563eb" : "#cbd5e1"}`, background: allOn ? "#2563eb" : "#fff", display:"flex", alignItems:"center", justifyContent:"center" }}>
                {allOn ? <i className="ri-check-line" style={{ color:"#fff", fontSize:12 }}/> : someOn ? <span style={{ width:8, height:2, background:"#2563eb" }}/> : null}
              </span>
              <span style={{ fontSize:13, fontWeight:700, color:"#111827" }}>{search ? `Select all matching (${available.length})` : `Select all available (${available.length})`}</span>
              <span style={{ marginLeft:"auto", fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.06em" }}>{getLevelPath(bankIfsc)}</span>
            </button>

            <div style={{ maxHeight:280, overflowY:"auto" }}>
              {groups.length === 0 && mapped.length === 0 && <div style={{ padding:"16px 14px", fontSize:13, color:"#9ca3af", textAlign:"center" }}>No offices match “{search}”</div>}
              {groups.length === 0 && mapped.length > 0 && <div style={{ padding:"12px 14px", fontSize:12, color:"#9ca3af", textAlign:"center" }}>No unmapped offices{search ? ` match “${search}”` : ""} — all are already in other templates.</div>}
              {groups.map(g => {
                const st = getLevelStyle(g.level);
                return (
                  <div key={g.level}>
                    <div style={{ padding:"7px 14px 5px", fontSize:10, fontWeight:700, color:st.color, textTransform:"uppercase", letterSpacing:"0.07em", background:"#fff", position:"sticky", top:0, borderBottom:"1px solid #f9fafb" }}>
                      {g.levelName} · {g.items.length}
                    </div>
                    {g.items.map(u => {
                      const on = value.includes(u.code);
                      const parent = u.parentCode ? byCode[u.parentCode] : undefined;
                      return (
                        <button type="button" role="option" aria-selected={on} key={u.code} onClick={() => toggle(u.code)}
                          style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"9px 14px", border:"none", background: on ? "#f0f9ff" : "transparent", cursor:"pointer", textAlign:"left", borderBottom:"1px solid #f9fafb" }}
                          onMouseEnter={e => { if (!on) e.currentTarget.style.background = "#f9fafb"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = on ? "#f0f9ff" : "transparent"; }}>
                          <span style={{ width:16, height:16, borderRadius:4, border:`1.5px solid ${on ? "#2563eb" : "#cbd5e1"}`, background: on ? "#2563eb" : "#fff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                            {on && <i className="ri-check-line" style={{ color:"#fff", fontSize:12 }}/>}
                          </span>
                          <span style={{ fontSize:12, fontWeight:700, color:st.color, fontFamily:"monospace", minWidth:84 }}>{u.code}</span>
                          <span style={{ fontSize:13, color:"#374151" }}>— {u.name}</span>
                          {parent && <span style={{ fontSize:11, color:"#9ca3af" }}>under {parent.level === "HO" ? "HO" : `${parent.level} ${parent.name}`}</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              {/* Already mapped elsewhere — locked until removed from that template */}
              {mapped.length > 0 && (
                <div style={{ borderTop:"2px solid #f3f4f6" }}>
                  <div style={{ padding:"8px 14px 6px", fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.07em", background:"#fafafa", position:"sticky", top:0, display:"flex", alignItems:"center", gap:6 }}>
                    <i className="ri-lock-line"/>Already mapped in other templates · {mapped.length}
                  </div>
                  {mapped.map(u => {
                    const owner = claimedBy[u.code];
                    return (
                      <div key={u.code} role="option" aria-selected={false} aria-disabled="true"
                        title={`Remove ${u.code} from ${owner.id} first, then add it here`}
                        style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 14px", borderBottom:"1px solid #f9fafb", background:"#fcfcfd", cursor:"not-allowed" }}>
                        <i className="ri-lock-line" style={{ fontSize:14, color:"#cbd5e1", width:16, textAlign:"center" }}/>
                        <span style={{ fontSize:12, fontWeight:700, color:"#9ca3af", fontFamily:"monospace", minWidth:84 }}>{u.code}</span>
                        <span style={{ fontSize:13, color:"#9ca3af" }}>— {u.name}</span>
                        <span style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
                          <span style={{ fontSize:11, color:"#6b7280" }}>in <strong style={{ color:"#b45309" }}>{owner.id}</strong> {owner.name}</span>
                          <Link href={`/report-template/${owner.id}/view#mapped-offices`} target="_blank" rel="noopener noreferrer"
                            style={{ fontSize:11, fontWeight:700, color:"#2563eb", textDecoration:"none", border:"1px solid #bfdbfe", background:"#eff6ff", borderRadius:6, padding:"2px 8px", cursor:"pointer" }}>
                            Open to remove
                          </Link>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div style={{ fontSize:11, color:"#9ca3af", marginTop:8, display:"flex", gap:5, lineHeight:1.5 }}>
        <i className="ri-information-line" style={{ marginTop:1 }}/>
        <span>Only offices not yet mapped can be selected; mapped ones are listed at the bottom of the list — remove them from their template first. An office covers every branch under it; if a branch falls under two templates, the more specific office wins (Branch → RBO → AO → LHO → HO).</span>
      </div>

      {conflicts.length > 0 && (
        <div role="alert" style={{ marginTop:10, background:"#fffbeb", border:"1px solid #fcd34d", borderRadius:10, padding:"10px 14px", display:"flex", gap:10 }}>
          <i className="ri-error-warning-line" style={{ color:"#d97706", fontSize:16, marginTop:1 }}/>
          <div style={{ fontSize:12, color:"#92400e", lineHeight:1.6 }}>
            <strong>Already mapped in other templates.</strong> An office can belong to only one template. Remove it there first, or remove it here:
            <ul style={{ margin:"4px 0 0", paddingLeft:18 }}>
              {conflicts.map(c => (
                <li key={c.templateId}><strong>{c.templateId}</strong> {c.templateName} — {c.unitCodes.map(code => unitLabel(bankIfsc, code)).join(", ")}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
