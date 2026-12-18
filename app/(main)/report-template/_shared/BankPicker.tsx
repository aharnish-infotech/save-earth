"use client";

import React, { useMemo, useState } from "react";
import BankLogo from "@/components/banks/BankLogo";
import type { BankMaster } from "@/lib/data/banks";
import { getBankCircles, getCircleLevelLabel } from "@/lib/data/bank-circles";

interface Props {
  banks: BankMaster[];
  value: string;                    // selected IFSC code
  onChange: (ifscCode: string) => void;
}

/** Active banks from the Bank Master, with their uploaded logos. */
export default function BankPicker({ banks, value, onChange }: Props) {
  const [search, setSearch] = useState("");
  const active = useMemo(() => {
    const q = search.trim().toLowerCase();
    return banks
      .filter(b => b.status === "Active")
      .filter(b => !q || b.name.toLowerCase().includes(q) || b.shortName.toLowerCase().includes(q) || b.ifscCode.toLowerCase().includes(q));
  }, [banks, search]);

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:8, border:"1px solid #e5e7eb", borderRadius:8, padding:"7px 12px", marginBottom:12, maxWidth:320 }}>
        <i className="ri-search-line" style={{ color:"#9ca3af", fontSize:14 }}/>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search bank…" aria-label="Search bank"
          style={{ border:"none", outline:"none", fontSize:13, flex:1, color:"#374151" }}/>
      </div>
      <div role="radiogroup" aria-label="Bank" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, maxHeight:340, overflowY:"auto", padding:2 }}>
        {active.length === 0 && <div style={{ gridColumn:"1 / -1", fontSize:12, color:"#9ca3af", padding:12 }}>No active banks match “{search}”.</div>}
        {active.map(b => {
          const sel = value === b.ifscCode;
          const count = getBankCircles(b.ifscCode).length;
          return (
            <button type="button" role="radio" aria-checked={sel} key={b.id} onClick={() => onChange(b.ifscCode)}
              style={{ padding:"12px 14px", borderRadius:10, border: sel ? `2px solid ${b.brandColor}` : "1.5px solid #e5e7eb", background: sel ? `${b.brandColor}0d` : "#fff",
                cursor:"pointer", display:"flex", alignItems:"center", gap:12, textAlign:"left", transition:"all 0.15s" }}>
              <BankLogo bank={b} size={40}/>
              <span style={{ minWidth:0 }}>
                <span style={{ display:"block", fontSize:13, fontWeight:700, color: sel ? b.brandColor : "#111827" }}>{b.name}</span>
                <span style={{ display:"block", fontSize:10.5, color:"#9ca3af", marginTop:1 }}>
                  {count ? `${count} ${getCircleLevelLabel(b.ifscCode).short}s` : "No circles set up"}{!b.logoUrl && " · logo missing"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
