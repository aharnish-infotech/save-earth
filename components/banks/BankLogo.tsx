import React from "react";
import type { BankMaster } from "@/lib/data/banks";

interface BankLogoProps {
  bank: Pick<BankMaster, "name" | "shortName" | "brandColor" | "logoUrl">;
  /** Height in px. Width grows to fit the logo's aspect ratio (max 2.6×). */
  size?: number;
}

/**
 * Renders the bank's uploaded logo, or a brand-coloured initials tile when no
 * logo has been uploaded yet. Use everywhere a bank identity is shown so the
 * Bank Master stays the single source of truth.
 */
export default function BankLogo({ bank, size = 40 }: BankLogoProps) {
  const radius = Math.round(size * 0.22);

  if (bank.logoUrl) {
    return (
      <div style={{
        height: size, minWidth: size, maxWidth: size * 2.6, padding: Math.round(size * 0.1),
        borderRadius: radius, background: "#fff", border: "1px solid #e5e7eb",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxSizing: "border-box",
      }}>
        <img src={bank.logoUrl} alt={`${bank.name} logo`} style={{ maxHeight: "100%", maxWidth: "100%", objectFit: "contain", display: "block" }}/>
      </div>
    );
  }

  const label = bank.shortName.slice(0, 6);
  return (
    <div title={`${bank.name} — no logo uploaded`} style={{
      width: size, height: size, borderRadius: radius, background: bank.brandColor, color: "#fff",
      fontSize: Math.max(8, Math.round(size * (label.length > 4 ? 0.2 : 0.27))), fontWeight: 800, letterSpacing: "0.02em",
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
    }}>
      {label}
    </div>
  );
}
