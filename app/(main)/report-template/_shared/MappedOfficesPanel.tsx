"use client";

import React, { useState } from "react";
import Link from "next/link";
import { getLevelStyle } from "@/lib/bank-hierarchy-store";
import { getBankOrgUnits, unitLabel } from "@/lib/data/org-units";

interface Props {
  templateId: string;
  bankIfsc: string;
  unitCodes: string[];
  onRemove: (unitCode: string) => void;
}

/**
 * Mapped offices of a template as capsules with × to remove a mapping.
 * Removing frees the office for other templates. A template must keep at least
 * one office — to stop using it entirely, archive it instead.
 */
export default function MappedOfficesPanel({ templateId, bankIfsc, unitCodes, onRemove }: Props) {
  const [pending, setPending] = useState<string | null>(null);
  const byCode = Object.fromEntries(getBankOrgUnits(bankIfsc).map(u => [u.code, u]));
  const branchesUnder = (code: string) => {
    const units = getBankOrgUnits(bankIfsc);
    const isUnder = (c: string | null): boolean => !!c && (c === code || isUnder(byCode[c]?.parentCode ?? null));
    return units.filter(u => u.level === "BRANCH" && isUnder(u.code)).length;
  };
  const lastOne = unitCodes.length <= 1;

  return (
    <div id="mapped-offices" style={{ background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", padding:"16px 20px", marginBottom:20, scrollMarginTop:80 }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
        <div style={{ width:32, height:32, borderRadius:9, background:"#eff6ff", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <i className="ri-map-pin-range-line" style={{ color:"#2563eb", fontSize:16 }}/>
        </div>
        <div>
          <div style={{ fontSize:14, fontWeight:800, color:"#111827" }}>
            Mapped Offices <span style={{ fontSize:12, fontWeight:700, color:"#2563eb", background:"#eff6ff", borderRadius:20, padding:"2px 9px", marginLeft:4 }}>{unitCodes.length}</span>
          </div>
          <div style={{ fontSize:11, color:"#9ca3af" }}>Every branch under these offices uses this template. Click × to remove a mapping and free the office for another template.</div>
        </div>
        <Link href={`/report-template/${templateId}`} style={{ marginLeft:"auto", fontSize:12, fontWeight:700, color:"#2563eb", textDecoration:"none", border:"1px solid #bfdbfe", background:"#eff6ff", borderRadius:7, padding:"6px 12px", display:"flex", alignItems:"center", gap:5, flexShrink:0 }}>
          <i className="ri-add-line"/>Add offices
        </Link>
      </div>

      {unitCodes.length === 0 ? (
        <div style={{ fontSize:12, color:"#b45309", background:"#fffbeb", border:"1px solid #fcd34d", borderRadius:8, padding:"10px 12px" }}>
          <i className="ri-error-warning-line"/> No office mapped — this template is not used for any branch.
        </div>
      ) : (
        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
          {unitCodes.map(code => {
            const u = byCode[code];
            const st = getLevelStyle(u?.level ?? "");
            return (
              <span key={code} style={{ display:"inline-flex", alignItems:"center", gap:7, background:st.bg, border:`1px solid ${st.border}`, borderRadius:8, padding:"6px 8px 6px 11px" }}>
                <i className="ri-checkbox-circle-fill" style={{ fontSize:14, color:st.color }}/>
                <span style={{ fontSize:12.5, fontWeight:700, color:st.color }}>{code}</span>
                <span style={{ fontSize:12.5, color:"#374151" }}>— {u?.name ?? code}</span>
                <button type="button" onClick={() => !lastOne && setPending(code)} disabled={lastOne}
                  aria-label={`Remove mapping ${unitLabel(bankIfsc, code)}`}
                  title={lastOne ? "A template needs at least one office — archive the template instead" : "Remove mapping"}
                  style={{ border:"none", background:"transparent", cursor: lastOne ? "not-allowed" : "pointer", color: lastOne ? "#d1d5db" : "#9ca3af", padding:0, display:"flex", marginLeft:2 }}>
                  <i className="ri-close-line" style={{ fontSize:15 }}/>
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Confirm removal */}
      {pending && (
        <div role="dialog" aria-modal="true" aria-labelledby="unmap-title"
          style={{ position:"fixed", inset:0, background:"rgba(15,23,42,0.45)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center" }}
          onClick={() => setPending(null)}>
          <div onClick={e => e.stopPropagation()} style={{ background:"#fff", borderRadius:14, width:420, padding:"20px 22px", boxShadow:"0 20px 50px rgba(0,0,0,0.2)" }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
              <div style={{ width:36, height:36, borderRadius:10, background:"#fef2f2", display:"flex", alignItems:"center", justifyContent:"center" }}>
                <i className="ri-link-unlink" style={{ color:"#dc2626", fontSize:18 }}/>
              </div>
              <div id="unmap-title" style={{ fontSize:15, fontWeight:800, color:"#111827" }}>Remove {unitLabel(bankIfsc, pending)}?</div>
            </div>
            <p style={{ fontSize:13, color:"#4b5563", lineHeight:1.6, margin:"0 0 16px" }}>
              Branches under this office ({branchesUnder(pending)} in the system) will stop using this template and fall back to a template mapped to a higher office, if any.
              The office becomes available for another template.
            </p>
            <div style={{ display:"flex", justifyContent:"flex-end", gap:8 }}>
              <button type="button" onClick={() => setPending(null)} style={{ padding:"8px 16px", borderRadius:8, border:"1px solid #e5e7eb", background:"#fff", color:"#374151", fontWeight:600, fontSize:13, cursor:"pointer" }}>Cancel</button>
              <button type="button" autoFocus onClick={() => { onRemove(pending); setPending(null); }}
                style={{ padding:"8px 16px", borderRadius:8, border:"none", background:"#dc2626", color:"#fff", fontWeight:700, fontSize:13, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
                <i className="ri-close-line"/>Remove mapping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
