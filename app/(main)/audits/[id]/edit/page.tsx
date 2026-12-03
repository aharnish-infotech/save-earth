"use client";
import React, { useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { AUDITS } from "@/lib/data/audits";

// ─── Types ───────────────────────────────────────────────────────────────────
type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

interface AutoRec {
  id: string;
  sNo: number;
  shortName: string;
  recommendationText: string;
  riskRating: RiskLevel;
  approxCost: string;
  visible: boolean; // show on report?
}

interface QuestionRec {
  id: string;
  step: string;
  question: string;
  answer: string;
  recommendationText: string;
  riskRating: RiskLevel;
  visible: boolean;
}

interface ManualRec {
  id: string;
  detail: string;
  riskCategory: RiskLevel;
  estimatedCost: string;
}

interface ThermoImage {
  id: string;
  title: string;
  dataUrl: string;
  fileName: string;
}

// ─── Seed data ───────────────────────────────────────────────────────────────
const SEED_AUTO: AutoRec[] = [
  {
    id: "ar1", sNo: 1, shortName: "Wire Sizing Mismatch",
    recommendationText: "Distribution cable size is smaller than incomer cable size. Upgrade distribution cables to match incomer rating to prevent overloading and fire risk.",
    riskRating: "HIGH", approxCost: "₹35,000–₹60,000", visible: true,
  },
  {
    id: "ar2", sNo: 2, shortName: "Old DB / MDB",
    recommendationText: "Main Distribution Board is more than 15 years old. Replace the MDB with a new MCB-based board with RCCB protection for improved safety.",
    riskRating: "MEDIUM", approxCost: "₹45,000–₹80,000", visible: true,
  },
  {
    id: "ar3", sNo: 3, shortName: "Busbar Required",
    recommendationText: "Branch circuit loads exceed 100A. Install a copper busbar system instead of multiple parallel conductors to reduce fault risk.",
    riskRating: "HIGH", approxCost: "₹25,000–₹45,000", visible: false,
  },
  {
    id: "ar4", sNo: 4, shortName: "UPS Earthing Not OK",
    recommendationText: "UPS output neutral-to-earth voltage is between 5V and 15V, indicating inadequate earthing. Inspect and re-establish proper earth connection at UPS output.",
    riskRating: "MEDIUM", approxCost: "₹8,000–₹20,000", visible: true,
  },
];

const SEED_QUESTION: QuestionRec[] = [
  {
    id: "qr1", step: "Step 3", question: "Is the earthing pit condition satisfactory?",
    answer: "No — pit is dry and showing >10Ω resistance",
    recommendationText: "Earth pit resistance exceeds safe limits. Add water treatment or install a maintenance-free earth electrode to bring resistance below 5Ω.",
    riskRating: "HIGH", visible: true,
  },
  {
    id: "qr2", step: "Step 5", question: "Are all cable trays properly covered?",
    answer: "Partial — 3 sections open",
    recommendationText: "Open cable tray sections expose conductors to mechanical damage. Install proper tray covers on all open sections immediately.",
    riskRating: "MEDIUM", visible: true,
  },
  {
    id: "qr3", step: "Step 7", question: "Is signage / labelling present on all panels?",
    answer: "No — DB labels missing",
    recommendationText: "Distribution boards lack proper labelling. Apply voltage warning signs and circuit identification labels as per IS:5578 and factory rules.",
    riskRating: "LOW", visible: true,
  },
  {
    id: "qr4", step: "Step 9", question: "Is fire suppression system functional?",
    answer: "Not verified — CO₂ cylinder expired",
    recommendationText: "Fire suppression CO₂ cylinders have expired. Replace immediately and schedule quarterly inspection with a licensed fire safety contractor.",
    riskRating: "CRITICAL", visible: true,
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const RISK_COLOR: Record<RiskLevel, string> = {
  LOW: "#15803d", MEDIUM: "#b45309", HIGH: "#dc2626", CRITICAL: "#7c3aed",
};
const RISK_BG: Record<RiskLevel, string> = {
  LOW: "#dcfce7", MEDIUM: "#fef3c7", HIGH: "#fee2e2", CRITICAL: "#ede9fe",
};

function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span style={{
      fontSize: 10, fontWeight: 700, letterSpacing: "0.06em",
      color: RISK_COLOR[level], background: RISK_BG[level],
      borderRadius: 6, padding: "2px 8px", textTransform: "uppercase" as const,
    }}>{level}</span>
  );
}

function uid() { return Math.random().toString(36).slice(2, 9); }

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function EditAuditStep15Page() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const auditId = params?.id ?? "AU-2024-123";
  const audit = AUDITS.find(a => a.id === auditId) ?? AUDITS[0];

  // State
  const [autoRecs, setAutoRecs] = useState<AutoRec[]>(SEED_AUTO);
  const [questionRecs, setQRecs] = useState<QuestionRec[]>(SEED_QUESTION);
  const [manualRecs, setManualRecs] = useState<ManualRec[]>([]);
  const [thermoImages, setThermoImages] = useState<ThermoImage[]>([]);
  const [remarkImages, setRemarkImages] = useState<string[]>([]); // data URLs

  // Add manual form state
  const [showManualForm, setShowManualForm] = useState(false);
  const [mDetail, setMDetail] = useState("");
  const [mRisk, setMRisk] = useState<RiskLevel>("MEDIUM");
  const [mCost, setMCost] = useState("");

  // Add thermo form state
  const [showThermoForm, setShowThermoForm] = useState(false);
  const [tTitle, setTTitle] = useState("");

  const thermoInputRef = useRef<HTMLInputElement>(null);
  const remarkInputRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(false);

  // Remark image upload
  const handleRemarkUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach(f => {
      const reader = new FileReader();
      reader.onload = ev => {
        if (ev.target?.result) {
          setRemarkImages(prev => [...prev, ev.target!.result as string]);
        }
      };
      reader.readAsDataURL(f);
    });
    e.target.value = "";
  }, []);

  // Thermographic image upload
  const handleThermoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !tTitle.trim()) return;
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) {
        setThermoImages(prev => [...prev, {
          id: uid(), title: tTitle.trim(),
          dataUrl: ev.target!.result as string, fileName: file.name,
        }]);
        setTTitle("");
        setShowThermoForm(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }, [tTitle]);

  function addManualRec() {
    if (!mDetail.trim()) return;
    setManualRecs(prev => [...prev, {
      id: uid(), detail: mDetail.trim(), riskCategory: mRisk, estimatedCost: mCost.trim(),
    }]);
    setMDetail(""); setMRisk("MEDIUM"); setMCost("");
    setShowManualForm(false);
  }

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  // ─── Shared styles ──────────────────────────────────────────────────────────
  const card: React.CSSProperties = {
    background: "var(--custom-white)", border: "1px solid var(--default-border)",
    borderRadius: 14, padding: "18px 20px", marginBottom: 16,
  };
  const sectionTitle: React.CSSProperties = {
    fontSize: 13, fontWeight: 800, color: "var(--default-text-color)",
    display: "flex", alignItems: "center", gap: 8, marginBottom: 14,
  };
  const badge = (color: string, bg: string): React.CSSProperties => ({
    fontSize: 10, fontWeight: 700, color, background: bg,
    borderRadius: 6, padding: "2px 8px", letterSpacing: "0.05em",
  });
  const inp: React.CSSProperties = {
    border: "1px solid var(--default-border)", borderRadius: 8,
    padding: "8px 12px", fontSize: 13, color: "var(--default-text-color)",
    background: "var(--default-background)", outline: "none", width: "100%",
  };
  const PB: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: "8px 16px", background: "var(--primary-color,#16a34a)", color: "#fff",
    border: "none", borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: "pointer",
  };
  const OB: React.CSSProperties = {
    display: "inline-flex", alignItems: "center", gap: 6,
    padding: "7px 14px", background: "transparent", color: "var(--default-text-color)",
    border: "1px solid var(--default-border)", borderRadius: 8, fontWeight: 600,
    fontSize: 12, cursor: "pointer",
  };

  const toggleVisible = (type: "auto" | "question", id: string) => {
    if (type === "auto") {
      setAutoRecs(prev => prev.map(r => r.id === id ? { ...r, visible: !r.visible } : r));
    } else {
      setQRecs(prev => prev.map(r => r.id === id ? { ...r, visible: !r.visible } : r));
    }
  };

  return (
    <div style={{ padding: "1.5rem 0" }}>
      {/* ── Page Header ───────────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <button onClick={() => router.back()} style={{ ...OB, padding: "5px 10px", fontSize: 11 }}>
              <i className="ri-arrow-left-line" /> Back
            </button>
            <span style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>
              All Audits / <span style={{ color: "var(--primary-color)" }}>{auditId}</span> / Edit
            </span>
          </div>
          <h4 style={{ fontSize: 20, fontWeight: 800, color: "var(--default-text-color)", margin: 0 }}>
            Step 15 — Recommendations &amp; Findings
          </h4>
          <p style={{ fontSize: 12, color: "var(--text-muted)", margin: "3px 0 0" }}>
            {audit.branch} · {audit.bank} · {audit.city}, {audit.state}
            &nbsp;|&nbsp; <span style={{ fontWeight: 600, color: "#0891b2" }}>Web-only step</span>
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => router.back()} style={OB}>
            <i className="ri-close-line" /> Cancel
          </button>
          <button onClick={handleSave} style={PB}>
            <i className="ri-save-line" /> Save Step 15
          </button>
        </div>
      </div>

      {/* Saved toast */}
      {saved && (
        <div style={{
          position: "fixed", bottom: 28, left: "50%", transform: "translateX(-50%)",
          background: "#15803d", color: "#fff", borderRadius: 10, padding: "10px 22px",
          fontSize: 13, fontWeight: 700, zIndex: 9999, display: "flex", alignItems: "center", gap: 8,
          boxShadow: "0 4px 20px rgba(0,0,0,0.18)",
        }}>
          <i className="ri-checkbox-circle-fill" /> Step 15 saved successfully
        </div>
      )}

      {/* Step 15 info banner */}
      <div style={{
        background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 10,
        padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, marginBottom: 20,
      }}>
        <i className="ri-information-line" style={{ color: "#2563eb", fontSize: 16 }} />
        <span style={{ fontSize: 12, color: "#1e40af" }}>
          <strong>Step 15 is web-only.</strong> Review triggered recommendations, toggle visibility on the final report, add manual findings, upload thermographic images, and reference the auditor's handwritten remarks from site.
        </span>
      </div>

      {/* ── Two-column layout ─────────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>

        {/* ── LEFT MAIN CONTENT ─────────────────────────────────────────── */}
        <div>

          {/* ── SECTION 1: Auto Recommendations ───────────────────────────── */}
          <div style={card}>
            <div style={sectionTitle}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="ri-flashlight-line" style={{ color: "#2563eb", fontSize: 14 }} />
              </div>
              Auto Recommendations
              <span style={badge("#2563eb", "#dbeafe")}>{autoRecs.length} triggered</span>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>
                Toggle eye icon to show / hide on report
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {autoRecs.map(r => (
                <div key={r.id} style={{
                  border: `1px solid ${r.visible ? "var(--default-border)" : "#e5e7eb"}`,
                  borderRadius: 10, padding: "12px 14px",
                  background: r.visible ? "var(--default-background)" : "#f9fafb",
                  opacity: r.visible ? 1 : 0.55, transition: "all 0.2s",
                }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", minWidth: 22, paddingTop: 1 }}>#{r.sNo}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--default-text-color)" }}>{r.shortName}</span>
                        <RiskBadge level={r.riskRating} />
                        <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.approxCost}</span>
                      </div>
                      <p style={{ fontSize: 12, color: "#4b5563", margin: 0, lineHeight: 1.6 }}>{r.recommendationText}</p>
                    </div>
                    <button
                      onClick={() => toggleVisible("auto", r.id)}
                      title={r.visible ? "Hide from report" : "Show on report"}
                      style={{
                        width: 32, height: 32, border: "1px solid var(--default-border)",
                        borderRadius: 8, background: r.visible ? "#dcfce7" : "#f3f4f6",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        color: r.visible ? "#16a34a" : "#9ca3af", flexShrink: 0,
                      }}
                    >
                      <i className={r.visible ? "ri-eye-line" : "ri-eye-off-line"} style={{ fontSize: 14 }} />
                    </button>
                  </div>
                </div>
              ))}
              {autoRecs.length === 0 && (
                <div style={{ textAlign: "center", padding: "24px 0", color: "var(--text-muted)", fontSize: 12 }}>
                  <i className="ri-checkbox-circle-line" style={{ fontSize: 28, display: "block", marginBottom: 6, color: "#16a34a" }} />
                  No auto recommendations triggered for this audit
                </div>
              )}
            </div>
          </div>

          {/* ── SECTION 2: Question-based Recommendations ─────────────────── */}
          <div style={card}>
            <div style={sectionTitle}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: "#fef9c3", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <i className="ri-questionnaire-line" style={{ color: "#b45309", fontSize: 14 }} />
              </div>
              Question-Based Recommendations
              <span style={badge("#b45309", "#fef9c3")}>{questionRecs.length} triggered</span>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)", fontWeight: 500 }}>
                Toggle to include / exclude from report
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {questionRecs.map(r => (
                <div key={r.id} style={{
                  border: `1px solid ${r.visible ? "var(--default-border)" : "#e5e7eb"}`,
                  borderRadius: 10, padding: "12px 14px",
                  background: r.visible ? "var(--default-background)" : "#f9fafb",
                  opacity: r.visible ? 1 : 0.55, transition: "all 0.2s",
                }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" as const }}>
                        <span style={{ fontSize: 10, fontWeight: 700, color: "#0891b2", background: "#ecfeff", borderRadius: 5, padding: "2px 7px" }}>{r.step}</span>
                        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--default-text-color)" }}>{r.question}</span>
                        <RiskBadge level={r.riskRating} />
                      </div>
                      <div style={{ fontSize: 11, color: "#dc2626", fontWeight: 600, marginBottom: 5, display: "flex", alignItems: "center", gap: 5 }}>
                        <i className="ri-alert-line" style={{ fontSize: 12 }} /> Answer: {r.answer}
                      </div>
                      <p style={{ fontSize: 12, color: "#4b5563", margin: 0, lineHeight: 1.6 }}>{r.recommendationText}</p>
                    </div>
                    <button
                      onClick={() => toggleVisible("question", r.id)}
                      title={r.visible ? "Hide from report" : "Show on report"}
                      style={{
                        width: 32, height: 32, border: "1px solid var(--default-border)",
                        borderRadius: 8, background: r.visible ? "#dcfce7" : "#f3f4f6",
                        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                        color: r.visible ? "#16a34a" : "#9ca3af", flexShrink: 0,
                      }}
                    >
                      <i className={r.visible ? "ri-eye-line" : "ri-eye-off-line"} style={{ fontSize: 14 }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── SECTION 3: Manual Recommendations ────────────────────────── */}
          <div style={card}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={sectionTitle}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: "#f3e8ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i className="ri-edit-box-line" style={{ color: "#7c3aed", fontSize: 14 }} />
                </div>
                Manual Recommendations
                {manualRecs.length > 0 && (
                  <span style={badge("#7c3aed", "#f3e8ff")}>{manualRecs.length} added</span>
                )}
              </div>
              <button onClick={() => setShowManualForm(v => !v)} style={PB}>
                <i className={showManualForm ? "ri-close-line" : "ri-add-line"} />
                {showManualForm ? "Cancel" : "Add Recommendation"}
              </button>
            </div>

            {/* Add form */}
            {showManualForm && (
              <div style={{
                background: "#f9fafb", border: "1px solid var(--default-border)",
                borderRadius: 10, padding: "14px 16px", marginBottom: 14,
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--default-text-color)", marginBottom: 10 }}>
                  New Manual Recommendation
                </div>
                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                    Recommendation Detail *
                  </label>
                  <textarea
                    value={mDetail}
                    onChange={e => setMDetail(e.target.value)}
                    placeholder="Describe the finding and recommended corrective action…"
                    rows={3}
                    style={{ ...inp, resize: "vertical" as const, lineHeight: 1.6 }}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                      Risk Category *
                    </label>
                    <select
                      value={mRisk}
                      onChange={e => setMRisk(e.target.value as RiskLevel)}
                      style={{ ...inp, cursor: "pointer" }}
                    >
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                      Estimated Cost
                    </label>
                    <input
                      type="text"
                      value={mCost}
                      onChange={e => setMCost(e.target.value)}
                      placeholder="e.g. ₹15,000–₹25,000"
                      style={inp}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button onClick={() => setShowManualForm(false)} style={OB}>Cancel</button>
                  <button onClick={addManualRec} disabled={!mDetail.trim()} style={{ ...PB, opacity: mDetail.trim() ? 1 : 0.5 }}>
                    <i className="ri-add-line" /> Add
                  </button>
                </div>
              </div>
            )}

            {/* Manual list */}
            {manualRecs.length === 0 && !showManualForm && (
              <div style={{ textAlign: "center", padding: "20px 0", color: "var(--text-muted)", fontSize: 12 }}>
                <i className="ri-edit-box-line" style={{ fontSize: 28, display: "block", marginBottom: 6, opacity: 0.3 }} />
                No manual recommendations added yet
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {manualRecs.map((r, i) => (
                <div key={r.id} style={{
                  border: "1px solid var(--default-border)", borderRadius: 10,
                  padding: "12px 14px", background: "var(--default-background)",
                }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#7c3aed", minWidth: 22, paddingTop: 1 }}>M{i + 1}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 5, flexWrap: "wrap" as const }}>
                        <RiskBadge level={r.riskCategory} />
                        {r.estimatedCost && (
                          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.estimatedCost}</span>
                        )}
                      </div>
                      <p style={{ fontSize: 12, color: "#374151", margin: 0, lineHeight: 1.6 }}>{r.detail}</p>
                    </div>
                    <button
                      onClick={() => setManualRecs(prev => prev.filter(x => x.id !== r.id))}
                      title="Remove"
                      style={{ width: 28, height: 28, border: "1px solid #fecaca", borderRadius: 7, background: "#fff5f5", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#dc2626", flexShrink: 0 }}
                    >
                      <i className="ri-delete-bin-line" style={{ fontSize: 13 }} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── SECTION 4: Thermographic Images ──────────────────────────── */}
          <div style={card}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={sectionTitle}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: "#fff7ed", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <i className="ri-temp-hot-line" style={{ color: "#ea580c", fontSize: 14 }} />
                </div>
                Thermographic Images
                {thermoImages.length > 0 && (
                  <span style={badge("#ea580c", "#fff7ed")}>{thermoImages.length}</span>
                )}
              </div>
              <button onClick={() => setShowThermoForm(v => !v)} style={OB}>
                <i className={showThermoForm ? "ri-close-line" : "ri-add-line"} />
                {showThermoForm ? "Cancel" : "Add Image"}
              </button>
            </div>

            {showThermoForm && (
              <div style={{
                background: "#f9fafb", border: "1px solid var(--default-border)",
                borderRadius: 10, padding: "14px 16px", marginBottom: 14,
              }}>
                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                    Image Title *
                  </label>
                  <input
                    type="text"
                    value={tTitle}
                    onChange={e => setTTitle(e.target.value)}
                    placeholder="e.g. Main LT Panel — Phase R cable joint"
                    style={inp}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                    Thermographic Image
                  </label>
                  <div
                    onClick={() => tTitle.trim() && thermoInputRef.current?.click()}
                    style={{
                      border: "2px dashed var(--default-border)", borderRadius: 10,
                      padding: "20px", textAlign: "center", cursor: tTitle.trim() ? "pointer" : "not-allowed",
                      background: tTitle.trim() ? "var(--default-background)" : "#f3f4f6",
                      opacity: tTitle.trim() ? 1 : 0.6,
                    }}
                  >
                    <i className="ri-upload-cloud-line" style={{ fontSize: 24, color: "#ea580c", display: "block", marginBottom: 6 }} />
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {tTitle.trim() ? "Click to browse thermographic image" : "Enter a title first"}
                    </span>
                    <input
                      ref={thermoInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handleThermoUpload}
                    />
                  </div>
                </div>
              </div>
            )}

            {thermoImages.length === 0 && !showThermoForm && (
              <div style={{ textAlign: "center", padding: "20px 0", color: "var(--text-muted)", fontSize: 12 }}>
                <i className="ri-temp-hot-line" style={{ fontSize: 28, display: "block", marginBottom: 6, opacity: 0.3 }} />
                No thermographic images uploaded
              </div>
            )}

            {thermoImages.length > 0 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
                {thermoImages.map(img => (
                  <div key={img.id} style={{
                    border: "1px solid var(--default-border)", borderRadius: 10, overflow: "hidden",
                    background: "var(--default-background)",
                  }}>
                    <div style={{ position: "relative", width: "100%", paddingBottom: "75%" }}>
                      <img
                        src={img.dataUrl}
                        alt={img.title}
                        style={{
                          position: "absolute", top: 0, left: 0, width: "100%", height: "100%",
                          objectFit: "cover" as const,
                        }}
                      />
                      <button
                        onClick={() => setThermoImages(prev => prev.filter(x => x.id !== img.id))}
                        style={{
                          position: "absolute", top: 6, right: 6, width: 24, height: 24,
                          borderRadius: 6, border: "none", background: "rgba(220,38,38,0.85)",
                          color: "#fff", cursor: "pointer", display: "flex",
                          alignItems: "center", justifyContent: "center",
                        }}
                      >
                        <i className="ri-delete-bin-line" style={{ fontSize: 11 }} />
                      </button>
                    </div>
                    <div style={{ padding: "8px 10px" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "var(--default-text-color)", marginBottom: 2 }}>{img.title}</div>
                      <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{img.fileName}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Summary row */}
          <div style={{
            background: "var(--custom-white)", border: "1px solid var(--default-border)",
            borderRadius: 12, padding: "14px 18px",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            flexWrap: "wrap" as const, gap: 10,
          }}>
            <div style={{ display: "flex", gap: 20 }}>
              {[
                { label: "Auto", count: autoRecs.filter(r => r.visible).length + "/" + autoRecs.length, color: "#2563eb" },
                { label: "Question", count: questionRecs.filter(r => r.visible).length + "/" + questionRecs.length, color: "#b45309" },
                { label: "Manual", count: manualRecs.length, color: "#7c3aed" },
                { label: "Thermo images", count: thermoImages.length, color: "#ea580c" },
              ].map(s => (
                <div key={s.label} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.count}</div>
                  <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 600 }}>{s.label}</div>
                </div>
              ))}
            </div>
            <button onClick={handleSave} style={PB}>
              <i className="ri-save-line" /> Save Step 15
            </button>
          </div>

        </div>{/* end left */}

        {/* ── RIGHT SIDE PANEL: Handwritten Remark ──────────────────────── */}
        <div style={{ position: "sticky", top: 80 }}>
          <div style={{
            background: "var(--custom-white)", border: "1px solid var(--default-border)",
            borderRadius: 14, overflow: "hidden",
          }}>
            <div style={{
              background: "#1e293b", padding: "14px 16px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <i className="ri-draft-line" style={{ color: "#fbbf24", fontSize: 16 }} />
                <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Site Handwritten Remarks</span>
              </div>
              <button
                onClick={() => remarkInputRef.current?.click()}
                style={{
                  fontSize: 11, fontWeight: 600, color: "#fbbf24",
                  background: "transparent", border: "1px solid #fbbf24",
                  borderRadius: 7, padding: "4px 10px", cursor: "pointer",
                  display: "flex", alignItems: "center", gap: 4,
                }}
              >
                <i className="ri-upload-line" style={{ fontSize: 12 }} /> Upload
              </button>
              <input
                ref={remarkInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: "none" }}
                onChange={handleRemarkUpload}
              />
            </div>

            <div style={{ padding: "14px" }}>
              {remarkImages.length === 0 ? (
                <div
                  onClick={() => remarkInputRef.current?.click()}
                  style={{
                    border: "2px dashed #cbd5e1", borderRadius: 10, padding: "32px 16px",
                    textAlign: "center", cursor: "pointer", background: "#f8fafc",
                  }}
                >
                  <i className="ri-image-add-line" style={{ fontSize: 32, color: "#94a3b8", display: "block", marginBottom: 8 }} />
                  <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 500 }}>
                    Upload auditor's handwritten remark images
                  </span>
                  <div style={{ fontSize: 10, color: "#cbd5e1", marginTop: 4 }}>
                    JPG, PNG — multiple allowed
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {remarkImages.map((src, i) => (
                    <div key={i} style={{ position: "relative", borderRadius: 10, overflow: "hidden", border: "1px solid #e2e8f0" }}>
                      <img
                        src={src}
                        alt={`Remark ${i + 1}`}
                        style={{ width: "100%", display: "block", maxHeight: 300, objectFit: "contain" as const, background: "#f8fafc" }}
                      />
                      <div style={{
                        position: "absolute", top: 0, left: 0, right: 0,
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "6px 8px", background: "rgba(0,0,0,0.5)",
                      }}>
                        <span style={{ fontSize: 10, color: "#fff", fontWeight: 600 }}>Remark {i + 1}</span>
                        <button
                          onClick={() => setRemarkImages(prev => prev.filter((_, idx) => idx !== i))}
                          style={{ background: "rgba(220,38,38,0.8)", border: "none", borderRadius: 5, padding: "2px 6px", color: "#fff", cursor: "pointer", fontSize: 10 }}
                        >
                          <i className="ri-delete-bin-line" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => remarkInputRef.current?.click()}
                    style={{ ...OB, width: "100%", justifyContent: "center", fontSize: 11 }}
                  >
                    <i className="ri-add-line" /> Add More
                  </button>
                </div>
              )}
            </div>

            {/* Legend */}
            <div style={{ borderTop: "1px solid var(--default-border)", padding: "12px 14px" }}>
              <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 600, marginBottom: 6 }}>HOW TO USE</div>
              <div style={{ fontSize: 11, color: "#6b7280", lineHeight: 1.7 }}>
                Upload the auditor's handwritten site observations here. Use these as a reference while reviewing and toggling which recommendations appear in the final report.
              </div>
            </div>
          </div>

          {/* Quick audit info card */}
          <div style={{
            background: "var(--custom-white)", border: "1px solid var(--default-border)",
            borderRadius: 14, padding: "14px 16px", marginTop: 14,
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 10, textTransform: "uppercase" as const, letterSpacing: "0.06em" }}>
              Audit Info
            </div>
            {[
              { label: "Audit ID", value: audit.id },
              { label: "Auditor", value: audit.auditor },
              { label: "Template", value: audit.template },
              { label: "Score", value: audit.score != null ? `${audit.score}%` : "—" },
              { label: "NCRs", value: audit.ncr },
              { label: "Photos", value: audit.photos },
            ].map(r => (
              <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--default-border)" }}>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--default-text-color)" }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>{/* end right */}

      </div>{/* end grid */}
    </div>
  );
}
