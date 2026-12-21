"use client";
import React, { useState, useRef, useCallback } from "react";

// ─── STEP DEFINITIONS ─────────────────────────────────────────────────────────
type Step = "capture-branch" | "branch-photo" | "ups-parameters" | "ups-sld" | "ups-questionnaire" | "electrical-parameters" | "elec-sld" | "questionnaire" | "load-sheet" | "onsite-atm" | "dg-solar" | "meter-details" | "final-submit" | "attendance-sheet" | "recommendations";

const STEPS: { id: Step; label: string; shortLabel: string; icon: string; color: string; desc: string }[] = [
  { id: "capture-branch",  label: "Capture Branch",     shortLabel: "Branch",    icon: "ri-building-2-line",    color: "#2563eb", desc: "Bank, IFSC, GPS & Classification" },
  { id: "branch-photo",    label: "Branch Photo",        shortLabel: "Photo",     icon: "ri-camera-line",        color: "#0d9488", desc: "Location verification photo" },
  { id: "ups-parameters",        label: "UPS Parameters",        shortLabel: "UPS",       icon: "ri-battery-charge-line", color: "#6d28d9", desc: "Voltage, current & earthing readings" },
  { id: "ups-sld",               label: "UPS SLD Data",          shortLabel: "SLD",       icon: "ri-flow-chart",          color: "#4c1d95", desc: "MCBs, MCCB, RCCB & distribution boards" },
  { id: "ups-questionnaire",     label: "UPS Questionnaire",     shortLabel: "UPS Q",     icon: "ri-questionnaire-line",  color: "#0e7490", desc: "UPS room safety & compliance checklist" },
  { id: "electrical-parameters", label: "Electrical Parameters", shortLabel: "Electrical",icon: "ri-plug-line",           color: "#166534", desc: "Panel-wise voltage, current, PF & earthing" },
  { id: "elec-sld",              label: "Electrical SLD Data",   shortLabel: "Elec SLD",  icon: "ri-node-tree",           color: "#14532d", desc: "MDB busbar, cables, MCCBs, ACDB, LDB & earthing" },
  { id: "questionnaire",  label: "Questionnaire",   shortLabel: "Questions",     icon: "ri-questionnaire-line",    color: "#0891b2", desc: "All active audit questions" },
  { id: "load-sheet",     label: "Load Sheet",       shortLabel: "Load Sheet",    icon: "ri-lightbulb-line",        color: "#16a34a", desc: "Equipment & power load details" },
  { id: "onsite-atm",    label: "Onsite ATM",       shortLabel: "ATM",           icon: "ri-bank-card-line",        color: "#7c3aed", desc: "ATM safety & compliance checklist" },
  { id: "dg-solar",      label: "DG & Solar Details", shortLabel: "DG & Solar",  icon: "ri-sun-line",              color: "#b45309", desc: "DG set details & solar installation" },
  { id: "meter-details", label: "Meter Details",      shortLabel: "Meters",        icon: "ri-flashlight-line",       color: "#b45309", desc: "Electricity meters & billing" },
  { id: "final-submit",    label: "Submit & Email",        shortLabel: "Submit",     icon: "ri-send-plane-line",    color: "#0f172a", desc: "Additional photos & email draft report" },
  { id: "attendance-sheet", label: "Attendance Sheet",     shortLabel: "Attendance", icon: "ri-file-list-3-line",   color: "#0369a1", desc: "Attendance sheet, handwritten note & branch layout" },
  { id: "recommendations", label: "Recommendations",      shortLabel: "Recs",       icon: "ri-lightbulb-flash-line", color: "#7c3aed", desc: "Review & manage all recommendations (Web only)" },
];

// ─── BANK MASTER ──────────────────────────────────────────────────────────────
const BANK_LIST = [
  { name: "State Bank of India",   code: "SBIN" },
  { name: "HDFC Bank",             code: "HDFC" },
  { name: "ICICI Bank",            code: "ICIC" },
  { name: "Axis Bank",             code: "UTIB" },
  { name: "Bank of Baroda",        code: "BARB" },
  { name: "Punjab National Bank",  code: "PUNB" },
  { name: "Canara Bank",           code: "CNRB" },
  { name: "Union Bank of India",   code: "UBIN" },
  { name: "Bank of India",         code: "BKID" },
  { name: "Bank of Maharashtra",   code: "MAHB" },
  { name: "Central Bank of India", code: "CBIN" },
  { name: "Indian Bank",           code: "IDIB" },
  { name: "IDBI Bank",             code: "IBKL" },
  { name: "Kotak Mahindra Bank",   code: "KKBK" },
  { name: "IndusInd Bank",         code: "INDB" },
  { name: "Yes Bank",              code: "YESB" },
];

interface IFSCData {
  STATE: string; DISTRICT: string; BRANCH: string; CENTRE: string;
  ADDRESS: string; CITY: string; MICR: string; ISO3166: string;
  CONTACT: string; BANK: string; BANKCODE: string; IFSC: string;
}

// ─── SHARED UTILITIES ─────────────────────────────────────────────────────────
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;

// ─── BRANCH LOAD SHEET TYPES ──────────────────────────────────────────────────
interface LoadRow { id: string; type: string; nos: string; watt: string; tons?: string; }
interface LoadGroup {
  id: string; label: string; icon: string; color: string; hasAC?: boolean;
  typeOptions: string[]; defaultWatts: Record<string, string>; rows: LoadRow[];
}

const newLoadRow = (hasAC?: boolean): LoadRow => ({
  id: uid(), type: "", nos: "", watt: "", ...(hasAC ? { tons: "" } : {}),
});

const LOAD_GROUPS_DEF: Omit<LoadGroup, "rows">[] = [
  { id: "lighting", label: "Lighting Load", icon: "ri-lightbulb-flash-line", color: "#f59e0b",
    typeOptions: ["Flush Lights 2×2","Down Lights","LED Tube Light (4ft)","LED Tube Light (2ft)","LED Bulbs","CFL / PL Lights","LED Panel Lights","Spotlights","Emergency Lights","T5 / T8 Batten","Ceiling Light","Other Lighting"],
    defaultWatts: { "Flush Lights 2×2":"36","Down Lights":"12","LED Tube Light (4ft)":"18","LED Tube Light (2ft)":"9","LED Bulbs":"9","CFL / PL Lights":"23","LED Panel Lights":"18","Spotlights":"7","Emergency Lights":"8","T5 / T8 Batten":"28","Ceiling Light":"40" },
  },
  { id: "fans", label: "Fans", icon: "ri-windy-line", color: "#06b6d4",
    typeOptions: [
      "Ceiling Fan","BLDC Ceiling Fan",
      "Wall Fan","BLDC Wall Fan",
      "Table Fan","BLDC Table Fan",
      "Pedestal Fan","BLDC Pedestal Fan",
      "Exhaust Fan","BLDC Exhaust Fan",
      "Air Circulator","Blower","Other Fan",
    ],
    defaultWatts: {
      "Ceiling Fan":"75","BLDC Ceiling Fan":"28",
      "Wall Fan":"50","BLDC Wall Fan":"25",
      "Table Fan":"50","BLDC Table Fan":"25",
      "Pedestal Fan":"60","BLDC Pedestal Fan":"35",
      "Exhaust Fan":"30","BLDC Exhaust Fan":"18",
      "Air Circulator":"55","Blower":"100",
    },
  },
  { id: "ac", label: "AC / Air Conditioning", icon: "ri-temp-cold-line", color: "#0284c7", hasAC: true,
    typeOptions: [
      "Split AC — Inverter","Split AC — Non-Inverter",
      "Cassette AC — Inverter","Cassette AC — Non-Inverter",
      "Window AC — Inverter","Window AC — Non-Inverter",
      "VRF / VRV AC (Inverter)",
      "Floor Standing AC — Inverter","Floor Standing AC — Non-Inverter",
      "Precision AC (PAC)",
      "Tower AC — Inverter","Tower AC — Non-Inverter",
      "Other AC",
    ],
    defaultWatts: {
      "Split AC — Inverter":"900","Split AC — Non-Inverter":"1500",
      "Cassette AC — Inverter":"1200","Cassette AC — Non-Inverter":"2000",
      "Window AC — Inverter":"800","Window AC — Non-Inverter":"1100",
      "VRF / VRV AC (Inverter)":"1800",
      "Floor Standing AC — Inverter":"2000","Floor Standing AC — Non-Inverter":"3000",
      "Precision AC (PAC)":"2200",
      "Tower AC — Inverter":"1400","Tower AC — Non-Inverter":"2200",
    },
  },
  { id: "computers", label: "Computer / IT Equipment", icon: "ri-computer-line", color: "#6366f1",
    typeOptions: ["Desktop Computer","Laptop","Monitor","Printer / Scanner","Server / NAS","Network Switch / Router","Firewall / UTM","Cash Counting Machine","POS Terminal","Biometric Device","DVR / NVR","CCTV Camera","Other IT Equipment"],
    defaultWatts: { "Desktop Computer":"200","Laptop":"65","Monitor":"30","Printer / Scanner":"150","Server / NAS":"400","Network Switch / Router":"20","Firewall / UTM":"50","Cash Counting Machine":"40","POS Terminal":"35","Biometric Device":"5","DVR / NVR":"25","CCTV Camera":"8" },
  },
  { id: "other", label: "Other Equipment", icon: "ri-plug-line", color: "#8b5cf6",
    typeOptions: ["Water Cooler / Machine","Microwave / OTG","Electric Kettle","Water Heater / Geyser","Refrigerator","PA System","Projector","Photocopier","Shredder","LED Display Board","Air Purifier","Other Equipment"],
    defaultWatts: { "Water Cooler / Machine":"150","Microwave / OTG":"1000","Electric Kettle":"1500","Water Heater / Geyser":"2000","Refrigerator":"150","PA System":"100","Projector":"300","Photocopier":"800","Shredder":"200","LED Display Board":"100","Air Purifier":"50" },
  },
];

const INITIAL_LOAD_GROUPS: LoadGroup[] = LOAD_GROUPS_DEF.map(g => ({ ...g, rows: [newLoadRow(g.hasAC)] }));

// ─── METER TYPES ──────────────────────────────────────────────────────────────
interface Meter {
  id: string;
  provider: string;
  meterRR: string;           // NOT MANDATORY
  sanctionedLoad: string;
  sanctionedUnit: "KW" | "KVA";
  contractDemand: string;    // auto-fill from sanctionedLoad
  billingDemand: string;     // non mandatory
  maxDemand: string;         // non mandatory
  avgBill: string;
  avgConsumption: string;
  penalty: "YES" | "NO" | "";
  billPhotos: (string | null)[];  // up to 6, min 1
}
const newMeter = (): Meter => ({
  id: uid(), provider:"", meterRR:"",
  sanctionedLoad:"", sanctionedUnit:"KW",
  contractDemand:"", billingDemand:"", maxDemand:"",
  avgBill:"", avgConsumption:"", penalty:"",
  billPhotos: [null],
});

// ─── DG TYPES & DATA ──────────────────────────────────────────────────────────
type RiskLevel = "Low" | "Medium" | "High" | "Critical" | "";
interface DGQuestion {
  id: string; no: number; label: string; badge: string;
  inputType: "select" | "text" | "number" | "yesno";
  options?: string[];
  value: string; obs: string; recommendation: string; risk: RiskLevel;
}
const INITIAL_DG: DGQuestion[] = [
  { id:"dg1", no:1, label:"Is the DG set on hiring or owned by the Bank?", badge:"Hired / Owned / Not Installed", inputType:"select", options:["Hired","Owned","Not Installed"], value:"", obs:"", recommendation:"", risk:"" },
  { id:"dg2", no:2, label:"DG set capacity",                               badge:"KVA",        inputType:"number", value:"", obs:"", recommendation:"", risk:"" },
  { id:"dg3", no:3, label:"DG set make",                                   badge:"OEM",        inputType:"text",   value:"", obs:"", recommendation:"", risk:"" },
  { id:"dg4", no:4, label:"Is the DG set with Acoustic enclosure?",        badge:"YES / NO",   inputType:"yesno",  value:"", obs:"", recommendation:"", risk:"" },
  { id:"dg5", no:5, label:"DG set model / year of manufacture",            badge:"Year",       inputType:"text",   value:"", obs:"", recommendation:"", risk:"" },
  { id:"dg6", no:6, label:"No. of DG set Batteries",                       badge:"Nos.",       inputType:"number", value:"", obs:"", recommendation:"", risk:"" },
  { id:"dg7", no:7, label:"DG set Battery rating",                         badge:"AH",         inputType:"number", value:"", obs:"", recommendation:"", risk:"" },
];
const RISK_COLORS: Record<RiskLevel, { bg: string; text: string }> = {
  "Low":      { bg:"#f0fdf4", text:"#16a34a" },
  "Medium":   { bg:"#fffbeb", text:"#d97706" },
  "High":     { bg:"#fff7ed", text:"#ea580c" },
  "Critical": { bg:"#fef2f2", text:"#dc2626" },
  "":         { bg:"#f9fafb", text:"#6b7280" },
};

// ─── SHARED STYLES ────────────────────────────────────────────────────────────
const card: React.CSSProperties = { background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", overflow:"hidden", boxShadow:"0 1px 4px rgba(0,0,0,0.06)", marginBottom:14 };
const INP: React.CSSProperties  = { width:"100%", border:"1px solid #e5e7eb", borderRadius:8, padding:"9px 12px", fontSize:13, color:"#111827", outline:"none", background:"#fff", boxSizing:"border-box" };
const LBL: React.CSSProperties  = { fontSize:11, fontWeight:700, color:"#6b7280", marginBottom:5, display:"block", textTransform:"uppercase", letterSpacing:"0.04em" };
const TH_S: React.CSSProperties  = { padding:"8px 10px", fontSize:10, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.05em", background:"#f9fafb", borderBottom:"1px solid #e5e7eb", textAlign:"left", whiteSpace:"nowrap" };
const TD_S: React.CSSProperties  = { padding:"8px 10px", fontSize:13, color:"#374151", borderBottom:"1px solid #f3f4f6", verticalAlign:"middle" };
const NI: React.CSSProperties   = { width:"100%", border:"1px solid #e5e7eb", borderRadius:7, padding:"6px 8px", fontSize:13, fontWeight:700, color:"#111827", textAlign:"center", outline:"none", background:"#fff", boxSizing:"border-box" };

// ─── SECTION CARD ─────────────────────────────────────────────────────────────
function SectionCard({ icon, iconBg, iconColor, title, children }: {
  icon: string; iconBg: string; iconColor: string; title: string; children: React.ReactNode;
}) {
  return (
    <div style={{ background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,0.05)", marginBottom:12 }}>
      <div style={{ padding:"12px 16px", borderBottom:"1px solid #f3f4f6", display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:32, height:32, borderRadius:9, background:iconBg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <i className={icon} style={{ fontSize:16, color:iconColor }}/>
        </div>
        <span style={{ fontSize:13, fontWeight:800, color:"#111827" }}>{title}</span>
      </div>
      <div style={{ padding:"14px 16px" }}>{children}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 1 — Capture Branch
// ═══════════════════════════════════════════════════════════════════════════════
interface BranchData {
  bankCode: string; ifscSuffix: string; ifscData: IFSCData | null;
  gps: { lat: number; lng: number } | null;
  htlt: "HT" | "LT" | ""; sld: string;
  circle: string; rbo: string; branchType: string;
  openingYear: string; floors: string; branchStatus: string;
}

function CaptureBranchStep({
  onComplete,
}: {
  onComplete: (data: BranchData) => void;
}) {
  // ── Prefilled / mock data — replace with real audit data when wired to API ──
  const MOCK_BANK      = BANK_LIST[0]; // e.g. SBI
  const MOCK_IFSC      = "SBIN0000519";
  const MOCK_BRANCH    = "HET BHOPAL";
  const MOCK_ADDRESS   = "H.E.T. BHOPAL, PIPLANI BHOPAL, MADHYA PRADESH, PIN 462021";
  const MOCK_CITY      = "BHOPAL";
  const MOCK_DISTRICT  = "BHOPAL";
  const MOCK_STATE     = "MADHYA PRADESH";
  const MOCK_MICR      = "462002011";
  const MOCK_CONTACT   = "";
  const MOCK_LAT       = 23.2286;
  const MOCK_LNG       = 77.4087;
  const MOCK_HTLT: "HT" | "LT" = "LT";

  const [address,      setAddress]      = useState(MOCK_ADDRESS);
  const [circle,       setCircle]       = useState("");
  const [rbo,          setRbo]          = useState("");
  const [branchType]   = useState("Urban");
  const [openingYear]  = useState("");
  const [floors]       = useState("");
  const [branchStatus, setBranchStatus] = useState("Active");
  const [saved,        setSaved]        = useState(false);

  const RO: React.CSSProperties = {
    width:"100%", border:"1px solid #e5e7eb", borderRadius:9,
    padding:"10px 12px", fontSize:13, color:"#374151",
    background:"#f9fafb", outline:"none", boxSizing:"border-box",
    cursor:"default", pointerEvents:"none",
  };
  const LBL: React.CSSProperties = {
    display:"block", fontSize:10, fontWeight:700, color:"#6b7280",
    marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em",
  };
  const ROW = ({ label, value }: { label: string; value: string }) => (
    <div style={{ display:"flex", gap:10 }}>
      <span style={{ fontSize:10, fontWeight:700, color:"#6b7280", minWidth:66, textTransform:"uppercase", paddingTop:1 }}>{label}</span>
      <span style={{ fontSize:12, color:"#111827", fontWeight:600, flex:1 }}>{value}</span>
    </div>
  );

  const handleProceed = () => {
    onComplete({
      bankCode: MOCK_BANK.code, ifscSuffix: MOCK_IFSC.slice(4),
      ifscData: { BRANCH:MOCK_BRANCH, ADDRESS:address, CITY:MOCK_CITY, DISTRICT:MOCK_DISTRICT, STATE:MOCK_STATE, MICR:MOCK_MICR, CONTACT:MOCK_CONTACT, BANK:MOCK_BANK.name, BANKCODE:MOCK_BANK.code, IFSC:MOCK_IFSC, CENTRE:"", ISO3166:"" },
      gps: { lat: MOCK_LAT, lng: MOCK_LNG },
      htlt: MOCK_HTLT, sld: "Yes", circle, rbo, branchType, openingYear, floors, branchStatus,
    });
  };

  return (
    <div style={{ maxWidth:680, margin:"0 auto" }}>

      {/* 1. Bank — view only */}
      <SectionCard icon="ri-bank-line" iconBg="#dbeafe" iconColor="#2563eb" title="Bank">
        <label style={LBL}>BANK NAME</label>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ flexShrink:0, background:"#111827", color:"#fff", borderRadius:8, padding:"9px 13px", fontSize:13, fontWeight:900, letterSpacing:"0.08em", fontFamily:"monospace" }}>
            {MOCK_BANK.code}
          </div>
          <div style={{ flex:1, border:"1px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#374151", background:"#f9fafb", fontWeight:600 }}>
            {MOCK_BANK.name}
          </div>
          <div style={{ flexShrink:0, background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:7, padding:"4px 10px", fontSize:11, fontWeight:700, color:"#15803d", display:"flex", alignItems:"center", gap:4 }}>
            <i className="ri-lock-line" style={{ fontSize:12 }}/>View Only
          </div>
        </div>
      </SectionCard>

      {/* 2. IFSC — view only */}
      <SectionCard icon="ri-barcode-line" iconBg="#dcfce7" iconColor="#16a34a" title="IFSC Code">
        <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:10 }}>
          <div style={{ flexShrink:0, background:"#111827", color:"#fff", borderRadius:8, padding:"10px 14px", fontSize:14, fontWeight:900, letterSpacing:"0.08em", fontFamily:"monospace" }}>
            {MOCK_IFSC.slice(0,4)}
          </div>
          <div style={{ flex:1, border:"1.5px solid #16a34a", borderRadius:9, padding:"10px 12px", fontSize:15, color:"#111827", fontFamily:"monospace", letterSpacing:"0.1em", fontWeight:700, background:"#f9fafb" }}>
            {MOCK_IFSC.slice(4)}
          </div>
          <i className="ri-checkbox-circle-fill" style={{ color:"#16a34a", fontSize:20, flexShrink:0 }}/>
        </div>
        <div style={{ fontSize:12, color:"#6b7280", marginBottom:10 }}>
          Full IFSC: <strong style={{ color:"#111827", fontFamily:"monospace", letterSpacing:"0.06em" }}>{MOCK_IFSC}</strong>
        </div>

        {/* Branch details — Address editable, rest read-only */}
        <div style={{ background:"#f8fafc", border:"1px solid #e2e8f0", borderRadius:10, padding:"12px" }}>
          <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:10 }}>Branch Details</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            <ROW label="Branch"   value={MOCK_BRANCH}   />
            <ROW label="City"     value={MOCK_CITY}     />
            <ROW label="District" value={MOCK_DISTRICT} />
            <ROW label="State"    value={MOCK_STATE}    />
            <ROW label="MICR"     value={MOCK_MICR}     />
            {/* Address — editable */}
            <div>
              <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:5 }}>
                <span style={{ fontSize:10, fontWeight:700, color:"#2563eb", textTransform:"uppercase", letterSpacing:"0.05em" }}>Address</span>
                <span style={{ fontSize:10, background:"#eff6ff", color:"#2563eb", border:"1px solid #bfdbfe", borderRadius:4, padding:"1px 6px", fontWeight:700 }}>Editable</span>
              </div>
              <textarea value={address} onChange={e => setAddress(e.target.value)} rows={2}
                style={{ width:"100%", border:"1.5px solid #2563eb", borderRadius:9, padding:"9px 12px", fontSize:12, color:"#111827", outline:"none", background:"#fff", boxSizing:"border-box", resize:"vertical", fontFamily:"inherit" }}/>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 3. GPS — read-only display */}
      <SectionCard icon="ri-map-pin-2-line" iconBg="#fef9c3" iconColor="#ca8a04" title="GPS Co-ordinates">
        <div style={{ background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:9, padding:"12px 16px" }}>
          <div style={{ display:"flex", gap:24, alignItems:"center" }}>
            <div>
              <div style={{ fontSize:9, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Latitude</div>
              <div style={{ fontSize:15, fontWeight:800, color:"#15803d", fontFamily:"monospace" }}>{MOCK_LAT.toFixed(7)}</div>
            </div>
            <div>
              <div style={{ fontSize:9, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Longitude</div>
              <div style={{ fontSize:15, fontWeight:800, color:"#15803d", fontFamily:"monospace" }}>{MOCK_LNG.toFixed(7)}</div>
            </div>
            <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:5 }}>
              <i className="ri-lock-line" style={{ color:"#9ca3af", fontSize:13 }}/>
              <span style={{ fontSize:11, color:"#9ca3af", fontWeight:600 }}>Locked</span>
            </div>
          </div>
        </div>
        <p style={{ fontSize:11, color:"#9ca3af", marginTop:8 }}>GPS was captured during the original audit and cannot be changed.</p>
      </SectionCard>

      {/* 4. HT / LT — view only badge */}
      <SectionCard icon="ri-flashlight-line" iconBg="#fee2e2" iconColor="#dc2626" title="Is this branch HT or LT?">
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          {(["HT","LT"] as Array<"HT"|"LT">).map(type => {
            const selected = MOCK_HTLT === type;
            const isHT = type === "HT";
            return (
              <div key={type} style={{
                flex:1, padding:"13px", borderRadius:10, textAlign:"center",
                border: selected ? `2px solid ${isHT?"#dc2626":"#16a34a"}` : "2px solid #e5e7eb",
                background: selected ? (isHT?"#fef2f2":"#f0fdf4") : "#fafafa",
                color: selected ? (isHT?"#dc2626":"#16a34a") : "#d1d5db",
                fontWeight:900, fontSize:16, letterSpacing:"0.05em",
                cursor:"not-allowed", userSelect:"none",
                position:"relative",
              }}>
                {type}
                {selected && <i className="ri-checkbox-circle-fill" style={{ position:"absolute", top:6, right:8, fontSize:14, color:isHT?"#dc2626":"#16a34a" }}/>}
              </div>
            );
          })}
          <div style={{ flexShrink:0, display:"flex", alignItems:"center", gap:5, background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:8, padding:"8px 12px" }}>
            <i className="ri-lock-line" style={{ color:"#9ca3af", fontSize:13 }}/>
            <span style={{ fontSize:11, color:"#9ca3af", fontWeight:600 }}>Non-editable</span>
          </div>
        </div>
        <div style={{ marginTop:10, background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:8, padding:"9px 12px", display:"flex", alignItems:"center", gap:7, fontSize:12, color:"#15803d", fontWeight:700 }}>
          <i className="ri-checkbox-circle-fill"/>
          {MOCK_HTLT === "LT" ? "LT — Single Line Diagram (SLD) required" : "HT — High Tension supply"}
        </div>
      </SectionCard>

      {/* 5. Branch Classification */}
      <SectionCard icon="ri-links-line" iconBg="#f5f3ff" iconColor="#7c3aed" title="Branch Classification">
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <div>
            <label style={{ display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>Circle / Zone / AO</label>
            <input value={circle} onChange={e => setCircle(e.target.value)} placeholder="e.g. SBI Gujarat Circle"
              style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#111827", outline:"none", boxSizing:"border-box", background:"#fafafa" }}/>
          </div>
          <div>
            <label style={{ display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>RBO / CO / Region / ZO</label>
            <input value={rbo} onChange={e => setRbo(e.target.value)} placeholder="e.g. Ahmedabad RBO"
              style={{ width:"100%", border:"1px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#111827", outline:"none", boxSizing:"border-box", background:"#fafafa" }}/>
          </div>
          <div>
            <label style={{ display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>Branch Type</label>
            <div style={{ border:"1px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#374151", background:"#f9fafb", fontWeight:600, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <span>{branchType || "—"}</span>
              <i className="ri-lock-line" style={{ color:"#d1d5db", fontSize:13 }}/>
            </div>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            <div>
              <label style={{ display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>Branch Opening Year</label>
              <div style={{ border:"1px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#374151", background:"#f9fafb", fontWeight:600, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <span>{openingYear || "—"}</span>
                <i className="ri-lock-line" style={{ color:"#d1d5db", fontSize:13 }}/>
              </div>
            </div>
            <div>
              <label style={{ display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" }}>No. of Floors</label>
              <div style={{ border:"1px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#374151", background:"#f9fafb", fontWeight:600, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <span>{floors || "—"}</span>
                <i className="ri-lock-line" style={{ color:"#d1d5db", fontSize:13 }}/>
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 6. Status */}
      <div style={{ background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", padding:"14px 16px", marginBottom:16, boxShadow:"0 1px 3px rgba(0,0,0,0.05)" }}>
        <div style={{ fontSize:10, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:10 }}>STATUS</div>
        <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden" }}>
          {(["Active","Inactive"] as const).map((s, i) => {
            const sel = branchStatus === s;
            const col = s === "Active" ? "#16a34a" : "#dc2626";
            return (
              <button key={s} onClick={() => setBranchStatus(s)}
                style={{ flex:1, padding:"7px 10px", border:"none", borderRight:i<1?"1px solid #e5e7eb":"none", cursor:"pointer", fontSize:12, fontWeight:700,
                  background:sel?col:"#fff", color:sel?"#fff":col, transition:"all 0.15s", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                <i className={s==="Active"?"ri-checkbox-circle-line":"ri-close-circle-line"} style={{ fontSize:14 }}/>{s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Save Changes + Proceed */}
      <div style={{ display:"flex", gap:10, marginBottom:8 }}>
        <button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2500); }}
          style={{ flex:1, padding:"14px", borderRadius:12, border:"none", background:saved?"#16a34a":"#f1f5f9", color:saved?"#fff":"#475569", cursor:"pointer", fontWeight:800, fontSize:13, display:"flex", alignItems:"center", justifyContent:"center", gap:8, transition:"all 0.2s" }}>
          {saved ? <><i className="ri-checkbox-circle-fill"/>Changes Saved</> : <><i className="ri-save-line"/>Save Changes</>}
        </button>
        <button onClick={handleProceed}
          style={{ flex:2, padding:"14px", borderRadius:12, border:"none", background:"#2563eb", color:"#fff", cursor:"pointer", fontWeight:900, fontSize:13, letterSpacing:"0.06em", boxShadow:"0 4px 14px rgba(37,99,235,0.35)", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          <i className="ri-arrow-right-line"/>NEXT STEP
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 9 — Branch Load Sheet
// ═══════════════════════════════════════════════════════════════════════════════
function LoadSheetSection({ branchName }: { branchName: string }) {
  const [groups, setGroups] = useState<LoadGroup[]>(() =>
    LOAD_GROUPS_DEF.map(g => ({ ...g, rows: [newLoadRow(g.hasAC)] }))
  );
  const [open, setOpen] = useState<Record<string, boolean>>(
    Object.fromEntries(LOAD_GROUPS_DEF.map((g, i) => [g.id, i < 3]))
  );
  const [saved, setSaved] = useState(false);

  const addRow = (gid: string) =>
    setGroups(gs => gs.map(g => g.id !== gid ? g : { ...g, rows: [...g.rows, newLoadRow(g.hasAC)] }));

  const delRow = (gid: string, rid: string) =>
    setGroups(gs => gs.map(g => g.id !== gid ? g : { ...g, rows: g.rows.filter(r => r.id !== rid) }));

  const updRow = useCallback((gid: string, rid: string, field: keyof LoadRow, val: string) =>
    setGroups(gs => gs.map(g => {
      if (g.id !== gid) return g;
      return {
        ...g,
        rows: g.rows.map(r => {
          if (r.id !== rid) return r;
          const updated = { ...r, [field]: val };
          // Auto-fill wattage when type is selected
          if (field === "type" && val && g.defaultWatts[val]) {
            updated.watt = g.defaultWatts[val];
          }
          return updated;
        }),
      };
    })), []);

  const grand = groups.reduce((s, g) =>
    s + g.rows.reduce((a, r) => a + (parseFloat(r.nos) || 0) * (parseFloat(r.watt) || 0), 0), 0);
  const filledRows = groups.reduce((s, g) =>
    s + g.rows.filter(r => r.type && parseFloat(r.nos) > 0).length, 0);
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:"#16a34a", fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:"#15803d" }}>Load Sheet saved successfully</span>
        </div>
      )}

      {/* Summary header */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"13px 18px", background:"linear-gradient(135deg,#16a34a,#15803d)", display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:38, height:38, borderRadius:10, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-lightbulb-line" style={{ color:"#fff", fontSize:18 }}/>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:14, fontWeight:800, color:"#fff" }}>{branchName}</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)" }}>Branch Load Sheet — add equipment rows per section</div>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr" }}>
          {[
            { l:"Total (W)",    v: grand.toFixed(0),          c:"#16a34a" },
            { l:"Total (kW)",   v: (grand/1000).toFixed(2),   c:"#2563eb" },
            { l:"Filled Rows",  v: String(filledRows),         c:"#d97706" },
          ].map((s, i) => (
            <div key={s.l} style={{ padding:"13px 18px", borderRight:i<2?"1px solid #f3f4f6":"none", textAlign:"center" }}>
              <div style={{ fontSize:22, fontWeight:900, color:s.c, lineHeight:1 }}>{s.v}</div>
              <div style={{ fontSize:10, color:"#9ca3af", fontWeight:600, marginTop:3, textTransform:"uppercase", letterSpacing:"0.04em" }}>{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Equipment groups */}
      {groups.map((group, gi) => {
        const gt = group.rows.reduce((a, r) => a + (parseFloat(r.nos) || 0) * (parseFloat(r.watt) || 0), 0);
        const isOpen = open[group.id] !== false;
        return (
          <div key={group.id} style={{ ...card, overflow:"hidden", marginBottom:12 }}>
            {/* Group header — click to collapse */}
            <button
              onClick={() => setOpen(o => ({ ...o, [group.id]: !o[group.id] }))}
              style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"11px 16px", background:"#f9fafb", border:"none", borderBottom: isOpen ? "1px solid #e5e7eb" : "none", cursor:"pointer", outline:"none" }}>
              <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                <div style={{ width:30, height:30, borderRadius:8, background:group.color, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <i className={group.icon} style={{ color:"#fff", fontSize:14 }}/>
                </div>
                <span style={{ fontSize:13, fontWeight:800, color:"#111827" }}>{group.label}</span>
                <span style={{ fontSize:11, color:"#9ca3af" }}>{group.rows.length} row{group.rows.length !== 1 ? "s" : ""}</span>
                {group.hasAC && (
                  <span style={{ fontSize:10, fontWeight:700, color:"#0284c7", background:"#e0f2fe", borderRadius:20, padding:"2px 8px" }}>Tons field</span>
                )}
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                {gt > 0 && <span style={{ fontSize:12, fontWeight:800, color:group.color }}>{gt.toFixed(0)} W</span>}
                <i className={`ri-arrow-${isOpen ? "up" : "down"}-s-line`} style={{ color:"#9ca3af", fontSize:16 }}/>
              </div>
            </button>

            {isOpen && (
              <div style={{ padding:"12px 14px" }}>
                {/* Column labels */}
                <div style={{ display:"grid", gridTemplateColumns:group.hasAC ? "1fr 72px 72px 72px 72px 32px" : "1fr 80px 90px 80px 32px", gap:8, marginBottom:6, padding:"0 4px" }}>
                  <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:"0.06em" }}>Equipment Type</div>
                  {group.hasAC && <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"center" }}>Tons</div>}
                  <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"center" }}>Nos.</div>
                  <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"center" }}>Watt (W)</div>
                  <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"right" }}>Total W</div>
                  <div/>
                </div>

                {/* Rows */}
                {group.rows.map((row, ri) => {
                  const tw = (parseFloat(row.nos) || 0) * (parseFloat(row.watt) || 0);
                  return (
                    <div key={row.id} style={{ display:"grid", gridTemplateColumns:group.hasAC ? "1fr 72px 72px 72px 72px 32px" : "1fr 80px 90px 80px 32px", gap:8, alignItems:"center", marginBottom:7, padding:"8px 10px", background: tw > 0 ? "#f0fdf4" : "#fafafa", borderRadius:9, border:`1px solid ${tw > 0 ? "#bbf7d0" : "#f3f4f6"}` }}>
                      {/* Type dropdown */}
                      <select
                        value={row.type}
                        onChange={e => updRow(group.id, row.id, "type", e.target.value)}
                        style={{ border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 8px", fontSize:12, color:row.type ? "#111827" : "#9ca3af", outline:"none", background:"#fff", fontWeight:600, width:"100%" }}>
                        <option value="">— Select type —</option>
                        {group.typeOptions.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>

                      {/* Tons (AC only) */}
                      {group.hasAC && (
                        <input
                          type="number" min="0" step="0.5"
                          value={row.tons ?? ""}
                          placeholder="Tons"
                          onChange={e => updRow(group.id, row.id, "tons", e.target.value)}
                          style={{ border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 6px", fontSize:12, color:"#7c3aed", outline:"none", textAlign:"center", width:"100%", boxSizing:"border-box" }}/>
                      )}

                      {/* Nos */}
                      <input
                        type="number" min="0"
                        value={row.nos}
                        placeholder="0"
                        onChange={e => updRow(group.id, row.id, "nos", e.target.value)}
                        style={{ border:`1px solid ${parseFloat(row.nos) > 0 ? "#86efac" : "#e5e7eb"}`, borderRadius:7, padding:"7px 6px", fontSize:12, color: parseFloat(row.nos) > 0 ? "#16a34a" : "#9ca3af", outline:"none", textAlign:"center", width:"100%", boxSizing:"border-box", background: parseFloat(row.nos) > 0 ? "#f0fdf4" : "#fff" }}/>

                      {/* Watt */}
                      <input
                        type="number" min="0"
                        value={row.watt}
                        placeholder="W"
                        onChange={e => updRow(group.id, row.id, "watt", e.target.value)}
                        style={{ border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 6px", fontSize:12, color:"#2563eb", outline:"none", textAlign:"center", width:"100%", boxSizing:"border-box", fontWeight:600 }}/>

                      {/* Total W */}
                      <div style={{ fontSize:13, fontWeight: tw > 0 ? 800 : 400, color: tw > 0 ? "#16a34a" : "#d1d5db", textAlign:"right", paddingRight:4 }}>
                        {tw > 0 ? tw.toFixed(0) : "—"}
                      </div>

                      {/* Delete row */}
                      <button
                        onClick={() => delRow(group.id, row.id)}
                        disabled={group.rows.length === 1}
                        title="Remove row"
                        style={{ width:28, height:28, borderRadius:7, border:"1px solid #fecaca", background: group.rows.length === 1 ? "#f9fafb" : "#fff5f5", color: group.rows.length === 1 ? "#d1d5db" : "#ef4444", cursor: group.rows.length === 1 ? "not-allowed" : "pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, flexShrink:0 }}>
                        <i className="ri-delete-bin-line"/>
                      </button>
                    </div>
                  );
                })}

                {/* Section Total */}
                <div style={{ display:"flex", alignItems:"center", justifyContent:"flex-end", marginTop:6 }}>
                  {gt > 0 && (
                    <div style={{ display:"flex", alignItems:"center", gap:8, background:group.color, borderRadius:8, padding:"6px 14px" }}>
                      <span style={{ fontSize:12, fontWeight:700, color:"#fff" }}>{group.label} Total</span>
                      <span style={{ fontSize:14, fontWeight:900, color:"#fff" }}>{gt.toFixed(0)} W</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}

      {/* Grand Total */}
      <div style={{ background: grand > 0 ? "linear-gradient(135deg,#16a34a,#15803d)" : "#374151", borderRadius:14, padding:"16px 20px", display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <div>
          <div style={{ fontSize:12, fontWeight:700, color:"rgba(255,255,255,0.8)", textTransform:"uppercase", letterSpacing:"0.05em" }}>Grand Total Wattage</div>
          <div style={{ fontSize:11, color:"rgba(255,255,255,0.6)", marginTop:2 }}>All equipment combined</div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:28, fontWeight:900, color:"#fff", lineHeight:1 }}>{grand.toFixed(0)} W</div>
          <div style={{ fontSize:12, color:"rgba(255,255,255,0.7)", marginTop:3 }}>{(grand / 1000).toFixed(2)} kW</div>
        </div>
      </div>

      <div style={{ display:"flex", justifyContent:"flex-end" }}>
        <button onClick={save} style={{ padding:"12px 28px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#16a34a,#15803d)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(22,163,74,0.35)" }}>
          <i className="ri-save-line"/>Save Load Sheet
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 12 — Meter Details
// ═══════════════════════════════════════════════════════════════════════════════
const MOCK_METERS: Meter[] = [
  { id:"m1", provider:"TORRENT", meterRR:"27001760", sanctionedLoad:"21.780", sanctionedUnit:"KVA", contractDemand:"21.780", billingDemand:"18", maxDemand:"20", avgBill:"24500", avgConsumption:"2400", penalty:"NO", billPhotos:[null] },
];

function MeterDetailsSection({ branchName }: { branchName: string }) {
  const [branchArea,   setBranchArea]   = useState("1200");
  const [meters,       setMeters]       = useState<Meter[]>(MOCK_METERS);
  // Previous audit report
  const [prevPhotos,   setPrevPhotos]   = useState<(string|null)[]>([null]);
  const [prevDate,     setPrevDate]     = useState("15/03/24");
  const [prevAuditor,  setPrevAuditor]  = useState("Rajesh Kumar");
  // AMC
  const [amcAvail,     setAmcAvail]     = useState<"YES"|"NO"|"">("YES");
  const [amcPhotos,    setAmcPhotos]    = useState<(string|null)[]>([null]);
  const [saved,        setSaved]        = useState(false);

  const amber = "#b45309"; const amberDark = "#92400e";

  // ── Meter helpers ──────────────────────────────────────────────────────────
  const updMeter = (id: string, field: keyof Meter, val: string) =>
    setMeters(ms => ms.map(m => {
      if (m.id !== id) return m;
      const upd: Meter = { ...m, [field]: val };
      // Auto-fill contract demand from sanctioned load
      if (field === "sanctionedLoad") upd.contractDemand = val;
      return upd;
    }));

  const setMeterUnit = (id: string, unit: "KW" | "KVA") =>
    setMeters(ms => ms.map(m => m.id !== id ? m : { ...m, sanctionedUnit: unit }));

  const setPenalty = (id: string, val: "YES" | "NO") =>
    setMeters(ms => ms.map(m => m.id !== id ? m : { ...m, penalty: val }));

  // Bill photos per meter
  const setBillPhoto = (mid: string, idx: number, val: string | null) =>
    setMeters(ms => ms.map(m => {
      if (m.id !== mid) return m;
      const photos = [...m.billPhotos];
      photos[idx] = val;
      return { ...m, billPhotos: photos };
    }));
  const addBillPhoto = (mid: string) =>
    setMeters(ms => ms.map(m => m.id !== mid ? m : { ...m, billPhotos: [...m.billPhotos, null] }));

  // Generic photo helpers for prev audit & AMC
  const setPhoto = (setter: React.Dispatch<React.SetStateAction<(string|null)[]>>, idx: number, val: string | null) =>
    setter(ps => { const n = [...ps]; n[idx] = val; return n; });
  const addPhoto = (setter: React.Dispatch<React.SetStateAction<(string|null)[]>>) =>
    setter(ps => [...ps, null]);

  const readFile = (file: File, cb: (b64: string) => void) => {
    const r = new FileReader(); r.onload = e => cb(e.target?.result as string); r.readAsDataURL(file);
  };

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const L: React.CSSProperties = { display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.05em" };
  const I: React.CSSProperties = { border:"1px solid #e5e7eb", borderRadius:8, padding:"8px 10px", fontSize:12, color:"#111827", outline:"none", width:"100%", boxSizing:"border-box", background:"#fff" };

  // ── Photo strip (edit mode — static placeholder) ──────────────────────────
  const PhotoStrip = ({ maxN }: { photos: (string|null)[]; maxN: number; accentColor: string; onSet: (idx: number, val: string|null) => void; onAdd: () => void; }) => (
    <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:8 }}>
      {Array.from({ length: Math.min(1, maxN) }).map((_, i) => (
        <div key={i} style={{ width:80, height:80, borderRadius:8, border:"1.5px solid #e2e8f0", background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4, flexShrink:0 }}>
          <i className="ri-image-line" style={{ fontSize:20, color:"#94a3b8" }}/>
          <span style={{ fontSize:9, color:"#94a3b8", fontWeight:600 }}>Photo will appear here</span>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#fffbeb", border:"1px solid #fde68a", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:amber, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:amberDark }}>Meter details saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#b45309,#92400e)", borderRadius:14, padding:"16px 18px", marginBottom:14, boxShadow:"0 4px 12px rgba(180,83,9,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-flashlight-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName} — Meter Details</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)", marginTop:2 }}>Electricity bills, sanctioned load, audit report & AMC</div>
          </div>
        </div>
      </div>

      {/* Approx area of branch */}
      <div style={{ ...card, padding:"14px 16px", marginBottom:14 }}>
        <div style={{ display:"grid", gridTemplateColumns:"220px 1fr", gap:14, alignItems:"flex-end" }}>
          <div>
            <label style={L}>Approx Area of Branch (SqFt)</label>
            <input type="number" min="0" value={branchArea} onChange={e => setBranchArea(e.target.value)} placeholder="e.g. 1200" style={I}/>
          </div>
        </div>
      </div>

      {/* ── Electricity Bill meters ── */}
      {meters.map((m, idx) => (
        <div key={m.id} style={{ ...card, overflow:"hidden", marginBottom:14 }}>
          {/* Meter header */}
          <div style={{ padding:"10px 16px", background:"#fef3c7", borderBottom:"1px solid #fde68a", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ width:28, height:28, borderRadius:7, background:amber, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <span style={{ fontSize:13, fontWeight:900, color:"#fff" }}>{idx+1}</span>
              </div>
              <span style={{ fontSize:13, fontWeight:800, color:amberDark }}>Electricity Bill / Meter {idx+1}</span>
            </div>
            {/* Remove button hidden in edit mode */}
          </div>

          <div style={{ padding:"14px 16px", display:"flex", flexDirection:"column", gap:12 }}>
            {/* Bill photo prompt */}
            <div style={{ background:"#fefce8", border:"2px solid #fbbf24", borderRadius:10, padding:"10px 14px" }}>
              <div style={{ fontSize:12, fontWeight:800, color:"#92400e", marginBottom:4, display:"flex", alignItems:"center", gap:6 }}>
                <i className="ri-camera-line" style={{ fontSize:14 }}/>
                PROMPT — Bill / Payment Voucher Photos
                <span style={{ fontSize:10, fontWeight:600, color:"#b45309" }}>(Min 1, Max 6)</span>
              </div>
              <PhotoStrip
                photos={m.billPhotos} maxN={6} accentColor={amber}
                onSet={(i, v) => setBillPhoto(m.id, i, v)}
                onAdd={() => addBillPhoto(m.id)}/>
            </div>

            {/* Service Provider + Meter/RR No */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div><label style={L}>Service Provider</label><input value={m.provider} onChange={e => updMeter(m.id,"provider",e.target.value)} placeholder="e.g. TORRENT, MSEDCL" style={I}/></div>
              <div>
                <label style={L}>Meter / RR No. <span style={{ color:"#9ca3af", fontWeight:400, textTransform:"none" }}>(not mandatory)</span></label>
                <input value={m.meterRR} onChange={e => updMeter(m.id,"meterRR",e.target.value)} placeholder="e.g. 27001760" style={I}/>
              </div>
            </div>

            {/* Sanctioned Load + unit */}
            <div>
              <label style={L}>Sanctioned Load</label>
              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                <input type="number" min="0" step="0.001" value={m.sanctionedLoad}
                  onChange={e => updMeter(m.id,"sanctionedLoad",e.target.value)}
                  placeholder="e.g. 21.780" style={{ ...I, flex:1 }}/>
                <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden", flexShrink:0 }}>
                  {(["KW","KVA"] as const).map((u, i) => (
                    <button key={u} onClick={() => setMeterUnit(m.id, u)}
                      style={{ padding:"8px 14px", border:"none", borderRight:i===0?"1px solid #e5e7eb":"none", cursor:"pointer", fontSize:12, fontWeight:700, background:m.sanctionedUnit===u?amber:"#fff", color:m.sanctionedUnit===u?"#fff":amber, transition:"all 0.15s" }}>
                      {u}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Contract Demand (auto-fill, KVA) */}
            <div>
              <label style={L}>
                Contract Demand (KVA)
                <span style={{ color:"#9ca3af", fontWeight:400, textTransform:"none", marginLeft:6 }}>auto-filled from sanctioned load — edit if different</span>
              </label>
              <input type="number" min="0" step="0.001" value={m.contractDemand}
                onChange={e => updMeter(m.id,"contractDemand",e.target.value)}
                placeholder="e.g. 21.780" style={{ ...I, borderColor: m.contractDemand ? "#fbbf24" : "#e5e7eb" }}/>
            </div>

            {/* Billing Demand + Max Demand */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div>
                <label style={L}>Billing Demand (KW) <span style={{ color:"#9ca3af", fontWeight:400 }}>(optional)</span></label>
                <input type="number" min="0" value={m.billingDemand} onChange={e => updMeter(m.id,"billingDemand",e.target.value)} placeholder="e.g. 18" style={I}/>
              </div>
              <div>
                <label style={L}>Maximum Demand (KW) <span style={{ color:"#9ca3af", fontWeight:400 }}>(optional)</span></label>
                <input type="number" min="0" value={m.maxDemand} onChange={e => updMeter(m.id,"maxDemand",e.target.value)} placeholder="e.g. 20" style={I}/>
              </div>
            </div>

            {/* Avg Bill + Avg Consumption */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div><label style={L}>Avg. Bill / Month (₹)</label><input type="number" min="0" value={m.avgBill} onChange={e => updMeter(m.id,"avgBill",e.target.value)} placeholder="e.g. 25000" style={I}/></div>
              <div><label style={L}>Avg. Consumption (units/month)</label><input type="number" min="0" value={m.avgConsumption} onChange={e => updMeter(m.id,"avgConsumption",e.target.value)} placeholder="e.g. 2500" style={I}/></div>
            </div>

            {/* Penalty */}
            <div>
              <label style={L}>Any Penalty?</label>
              <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden", width:"fit-content" }}>
                {(["YES","NO"] as const).map((opt, i) => (
                  <button key={opt} onClick={() => setPenalty(m.id, opt)}
                    style={{ padding:"8px 24px", border:"none", borderRight:i===0?"1px solid #e5e7eb":"none", cursor:"pointer", fontSize:12, fontWeight:700, background:m.penalty===opt?(opt==="YES"?"#dc2626":"#16a34a"):"#fff", color:m.penalty===opt?"#fff":(opt==="YES"?"#dc2626":"#16a34a"), transition:"all 0.15s" }}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Add Meter — removed in Edit mode */}

      {/* ── Previous Electrical Audit Report ── */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:"#eff6ff", borderBottom:"1px solid #bfdbfe", display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-file-text-line" style={{ color:"#2563eb", fontSize:15 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#1e3a8a" }}>Previous Electrical Audit Report</span>
        </div>
        <div style={{ padding:"14px 16px" }}>
          {/* Photo prompt */}
          <div style={{ background:"#fefce8", border:"2px solid #fbbf24", borderRadius:10, padding:"10px 14px", marginBottom:14 }}>
            <div style={{ fontSize:12, fontWeight:800, color:"#92400e", marginBottom:4, display:"flex", alignItems:"center", gap:6 }}>
              <i className="ri-camera-line" style={{ fontSize:14 }}/>PROMPT — Audit Report Photos
              <span style={{ fontSize:10, fontWeight:600, color:"#b45309" }}>(Max 3)</span>
            </div>
            <PhotoStrip photos={prevPhotos} maxN={3} accentColor="#2563eb"
              onSet={(i,v) => setPhoto(setPrevPhotos, i, v)}
              onAdd={() => addPhoto(setPrevPhotos)}/>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <div>
              <label style={L}>Date of Previous Audit (DD/MM/YY)</label>
              <input type="text" value={prevDate} onChange={e => setPrevDate(e.target.value)} placeholder="e.g. 15/03/24" style={I}/>
            </div>
            <div>
              <label style={L}>Previous Auditor Name</label>
              <input list="auditor-list" value={prevAuditor} onChange={e => setPrevAuditor(e.target.value)} placeholder="Type to search…" style={I}/>
              <datalist id="auditor-list">
                {["Rajesh Kumar","Sunil Sharma","Amit Patel","Deepak Verma","Vikram Singh","Priya Nair","Sanjay Gupta"].map(n => (
                  <option key={n} value={n}/>
                ))}
              </datalist>
            </div>
          </div>
        </div>
      </div>

      {/* ── AMC Available ── */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:"#f0fdf4", borderBottom:"1px solid #bbf7d0", display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-shield-check-line" style={{ color:"#16a34a", fontSize:15 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#14532d" }}>AMC (Annual Maintenance Contract) Available?</span>
        </div>
        <div style={{ padding:"14px 16px" }}>
          <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden", width:"fit-content", marginBottom:14 }}>
            {(["YES","NO"] as const).map((opt, i) => (
              <button key={opt} onClick={() => setAmcAvail(opt)}
                style={{ padding:"9px 28px", border:"none", borderRight:i===0?"1px solid #e5e7eb":"none", cursor:"pointer", fontSize:13, fontWeight:700, background:amcAvail===opt?(opt==="YES"?"#16a34a":"#dc2626"):"#fff", color:amcAvail===opt?"#fff":(opt==="YES"?"#16a34a":"#dc2626"), transition:"all 0.15s" }}>
                {opt}
              </button>
            ))}
          </div>
          {amcAvail === "YES" && (
            <div style={{ background:"#fefce8", border:"2px solid #fbbf24", borderRadius:10, padding:"10px 14px" }}>
              <div style={{ fontSize:12, fontWeight:800, color:"#92400e", marginBottom:4, display:"flex", alignItems:"center", gap:6 }}>
                <i className="ri-camera-line" style={{ fontSize:14 }}/>PROMPT — AMC Document Photos
                <span style={{ fontSize:10, fontWeight:600, color:"#b45309" }}>(Max 3)</span>
              </div>
              <PhotoStrip photos={amcPhotos} maxN={3} accentColor="#16a34a"
                onSet={(i,v) => setPhoto(setAmcPhotos, i, v)}
                onAdd={() => addPhoto(setAmcPhotos)}/>
            </div>
          )}
        </div>
      </div>

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#b45309,#92400e)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(180,83,9,0.35)" }}>
          <i className="ri-save-line"/>Save Meter Details
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 9 — DG Set  (questions sourced from Question Library — "DG Set / Generator" section)
// ═══════════════════════════════════════════════════════════════════════════════
// Edit-mode: pre-filled DG specs
const MOCK_DG_SPECS: DGQuestion[] = [
  { id:"dg1", no:1, label:"Is the DG set on hiring or owned by the Bank?", badge:"Hired / Owned / Not Installed", inputType:"select", options:["Hired","Owned","Not Installed"], value:"Hired",        obs:"", recommendation:"COMPLIED", risk:"Low" },
  { id:"dg2", no:2, label:"DG set capacity",                               badge:"KVA",       inputType:"number", value:"62.5",       obs:"", recommendation:"COMPLIED", risk:"Low" },
  { id:"dg3", no:3, label:"DG set make",                                   badge:"OEM",       inputType:"text",   value:"Cummins",    obs:"", recommendation:"COMPLIED", risk:"Low" },
  { id:"dg4", no:4, label:"Is the DG set with Acoustic enclosure?",        badge:"YES / NO",  inputType:"yesno",  value:"Yes",        obs:"", recommendation:"COMPLIED", risk:"Low" },
  { id:"dg5", no:5, label:"DG set model / year of manufacture",            badge:"Year",      inputType:"text",   value:"C62.5D5 / 2019", obs:"", recommendation:"COMPLIED", risk:"Low" },
  { id:"dg6", no:6, label:"No. of DG set Batteries",                       badge:"Nos.",      inputType:"number", value:"2",          obs:"", recommendation:"COMPLIED", risk:"Low" },
  { id:"dg7", no:7, label:"DG set Battery rating",                         badge:"AH",        inputType:"number", value:"150",        obs:"", recommendation:"COMPLIED", risk:"Low" },
];
// Edit-mode: pre-filled DG library question answers
const MOCK_DG_ANSWERS: Record<string, { answer: string; remarks: string }> = {
  q031: { answer:"YES", remarks:"Cummins 62.5 KVA DG set installed at branch premises" },
  q032: { answer:"YES", remarks:"Two 6 Kg ABC extinguishers placed near DG set — accessible" },
  q033: { answer:"YES", remarks:"Electrical safety and energy saving awareness meeting conducted with staff" },
};

function DGSetSection({ branchName }: { branchName: string }) {
  // Spec fields (7 operational items)
  const [specs, setSpecs]     = useState<DGQuestion[]>(MOCK_DG_SPECS);
  // Library questions (Q-031–Q-033)
  const DG_LIB = AUDIT_QUESTIONS.filter(q => q.section === "DG Set / Generator");
  const initAnswers = () => Object.fromEntries(DG_LIB.map(q => [q.id, {
    answer:  MOCK_DG_ANSWERS[q.id]?.answer  ?? "",
    remarks: MOCK_DG_ANSWERS[q.id]?.remarks ?? "",
    photo: null,
  } as AuditAnswer]));
  const [answers, setAnswers] = useState<Record<string, AuditAnswer>>(initAnswers);
  const [saved, setSaved]     = useState(false);

  const updSpec  = (id: string, field: keyof DGQuestion, val: string) =>
    setSpecs(qs => qs.map(q => q.id !== id ? q : { ...q, [field]: val }));
  const onAnswer = (id: string, field: keyof AuditAnswer, val: string | null) =>
    setAnswers(prev => ({ ...prev, [id]: { ...prev[id], [field]: val } }));

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };
  const red = "#b91c1c"; const redBg = "#fef2f2"; const redDark = "#7f1d1d";

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:redBg, border:"1px solid #fecaca", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:red, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:redDark }}>DG Set details saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ ...card, overflow:"hidden" }}>
        <div style={{ padding:"12px 18px", background:"linear-gradient(135deg,#b91c1c,#7f1d1d)", display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:34, height:34, borderRadius:10, background:"rgba(255,255,255,0.2)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-settings-3-line" style={{ color:"#fff", fontSize:16 }}/>
          </div>
          <div>
            <div style={{ fontSize:14, fontWeight:800, color:"#fff" }}>{branchName}</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)" }}>DG specs, batteries, acoustic enclosure &amp; risk level</div>
          </div>
        </div>
      </div>

      {/* ── Section A: DG Specifications ── */}
      <div style={{ fontSize:11, fontWeight:800, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8, marginTop:4 }}>
        A — DG Set Specifications
      </div>
      {specs.map(q => {
        const rCol = RISK_COLORS[q.risk];
        return (
          <div key={q.id} style={card}>
            <div style={{ padding:"12px 16px", background:redBg, borderBottom:"1px solid #fecaca", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ minWidth:28, height:28, borderRadius:8, background:red, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <span style={{ fontSize:12, fontWeight:900, color:"#fff" }}>{q.no}</span>
                </div>
                <span style={{ fontSize:13, fontWeight:800, color:"#1f2937" }}>{q.label}</span>
              </div>
              <span style={{ fontSize:10, fontWeight:700, color:"#6b7280", background:"#fff", border:"1px solid #e5e7eb", borderRadius:20, padding:"2px 10px", whiteSpace:"nowrap" }}>{q.badge}</span>
            </div>
            <div style={{ padding:16, display:"flex", flexDirection:"column", gap:12 }}>
              {q.inputType === "select" && (
                <div><label style={LBL}>Observations / Remarks</label>
                  <select value={q.value} onChange={e => updSpec(q.id, "value", e.target.value)} style={INP}>
                    <option value="">— Select —</option>
                    {q.options?.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              )}
              {(q.inputType === "text" || q.inputType === "number") && (
                <div><label style={LBL}>Observations / Remarks</label>
                  <input type={q.inputType} placeholder={`Enter ${q.badge}`} value={q.value} onChange={e => updSpec(q.id, "value", e.target.value)} style={INP}/>
                </div>
              )}
              {q.inputType === "yesno" && (
                <div><label style={LBL}>Observations / Remarks</label>
                  <div style={{ display:"flex", gap:10 }}>
                    {["Yes","No"].map(opt => (
                      <button key={opt} onClick={() => updSpec(q.id, "value", opt)}
                        style={{ flex:1, padding:"9px", borderRadius:8, border:`2px solid ${q.value===opt ? red : "#e5e7eb"}`, background:q.value===opt ? redBg : "#fff", color:q.value===opt ? red : "#374151", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div>
                  <label style={LBL}>Recommendation (Safety)</label>
                  <input placeholder="Enter recommendation" value={q.recommendation} onChange={e => updSpec(q.id, "recommendation", e.target.value)} style={INP}/>
                </div>
                <div>
                  <label style={LBL}>Risk Level</label>
                  <select value={q.risk} onChange={e => updSpec(q.id, "risk", e.target.value as RiskLevel)}
                    style={{ ...INP, background:rCol.bg, color:rCol.text, fontWeight:700 }}>
                    <option value="">— Select —</option>
                    {(["Low","Medium","High","Critical"] as RiskLevel[]).map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* ── Section B: Question Library ── */}
      <div style={{ fontSize:11, fontWeight:800, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8, marginTop:6 }}>
        B — Audit Checklist (Question Library)
      </div>
      {DG_LIB.map(q => (
        <QuestionCard key={q.id} q={q} ans={answers[q.id]} onAnswer={onAnswer} />
      ))}

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
        <button onClick={save}
          style={{ padding:"12px 28px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#b91c1c,#7f1d1d)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(185,28,28,0.35)" }}>
          <i className="ri-save-line"/>Save DG Set Details
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 2 — Branch Photo
// ═══════════════════════════════════════════════════════════════════════════════
function BranchPhotoSection({ branchName, onContinue }: { branchName: string; onContinue: () => void }) {
  return (
    <div style={{ maxWidth:600, margin:"0 auto" }}>

      {/* Photo placeholder */}
      <div style={{ background:"#fff", borderRadius:16, border:"1px solid #e5e7eb", overflow:"hidden", marginBottom:16, boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}>
        {/* Title bar */}
        <div style={{ background:"#f8fafc", borderBottom:"1px solid #e5e7eb", padding:"12px 16px", display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-camera-line" style={{ color:"#0d9488", fontSize:16 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#111827", textTransform:"uppercase", letterSpacing:"0.04em" }}>Branch Photograph From Outside</span>
        </div>
        {/* Placeholder area */}
        <div style={{ height:280, background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12 }}>
          <div style={{ width:64, height:64, borderRadius:16, background:"#e2e8f0", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-image-line" style={{ fontSize:32, color:"#94a3b8" }}/>
          </div>
          <div style={{ fontSize:13, color:"#94a3b8", fontWeight:600 }}>Photo will appear here</div>
        </div>
      </div>

      <button onClick={onContinue}
        style={{ width:"100%", padding:"15px", borderRadius:12, border:"none", background:"#0d9488", color:"#fff", cursor:"pointer", fontWeight:900, fontSize:13, letterSpacing:"0.06em", boxShadow:"0 4px 14px rgba(13,148,136,0.3)", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
        <i className="ri-arrow-right-line"/>NEXT STEP
      </button>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 3 — UPS Parameters  (multi-UPS, phase-conditional readings)
// ═══════════════════════════════════════════════════════════════════════════════
interface MCBEntry { id: string; amp: string; pole: string; nos: string; }
const newMCB = (): MCBEntry => ({ id: uid(), amp: "", pole: "", nos: "" });

interface UPSUnit {
  id: string; name: string;
  type: "Branch" | "ATM" | "";
  isInverter: "UPS" | "Inverter" | "";
  // Spec table
  make: string; kva: string; phase: "1-Phase" | "3-Phase" | "";
  batteryMake: string; batteryAh: string; batteryCount: string;
  specPhoto: string | null;
  // Readings
  r_inputPN: string; r_inputRN: string; r_inputYN: string; r_inputBN: string;
  r_inputNE: string; r_outputPN: string; r_outputNEPhoto: string | null;
  r_current: string; r_currentR: string; r_currentY: string; r_currentB: string;
  r_frequency: string;
  // Distribution / SLD data
  changeoverSwitch: "Yes" | "No" | "";
  cosRating: string;
  inputMCBs: MCBEntry[];
  outputMCBs: MCBEntry[];
  cdbMCBs: MCBEntry[];
  securityDBMCBs: MCBEntry[];
  eldbMCBs: MCBEntry[];
  rccbA: string;
  rccbMA: string;
  mcbPhotos: (string | null)[];
}

const newUPS = (idx: number): UPSUnit => ({
  id: uid(), name: `UPS ${idx + 1}`,
  type: idx === 0 ? "Branch" : "",
  isInverter: "",
  make: "", kva: "", phase: "", batteryMake: "", batteryAh: "", batteryCount: "",
  specPhoto: null,
  r_inputPN: "", r_inputRN: "", r_inputYN: "", r_inputBN: "", r_inputNE: "",
  r_outputPN: "", r_outputNEPhoto: null,
  r_current: "", r_currentR: "", r_currentY: "", r_currentB: "", r_frequency: "",
  changeoverSwitch: "", cosRating: "",
  inputMCBs:      [newMCB()],
  outputMCBs:     [newMCB()],
  cdbMCBs:        [newMCB()],
  securityDBMCBs: [newMCB()],
  eldbMCBs:       [newMCB()],
  rccbA: "", rccbMA: "",
  mcbPhotos: [null, null, null, null],
});

// ── MCB Photo Grid — 4 slots, each with its own ref (hooks-compliant) ────────
function MCBPhotoSlot({ idx, photo, violet, onSet }: {
  idx: number; photo: string | null; violet: string;
  onSet: (val: string | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      {photo ? (
        <div style={{ position:"relative", borderRadius:9, overflow:"hidden", border:"1.5px solid #ddd6fe" }}>
          <img src={photo} alt={`MCB ${idx+1}`} style={{ width:"100%", height:100, objectFit:"cover", display:"block" }}/>
          <button onClick={() => onSet(null)}
            style={{ position:"absolute", top:4, right:4, background:"rgba(0,0,0,0.6)", border:"none", borderRadius:5, padding:"2px 7px", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer" }}>✕</button>
          <div style={{ position:"absolute", bottom:4, left:6, fontSize:10, fontWeight:800, color:"#fff", background:"rgba(0,0,0,0.5)", borderRadius:4, padding:"1px 6px" }}>Photo {idx+1}</div>
        </div>
      ) : (
        <button onClick={() => ref.current?.click()}
          style={{ width:"100%", height:100, borderRadius:9, border:"2px dashed #c4b5fd", background:"#faf9ff", color:"#9ca3af", fontSize:12, fontWeight:600, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4 }}>
          <i className="ri-camera-line" style={{ fontSize:20, color:violet }}/>
          <span>Photo {idx+1}</span>
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" capture="environment" style={{ display:"none" }}
        onChange={e => {
          const f = e.target.files?.[0]; if (!f) return;
          const reader = new FileReader();
          reader.onload = ev => onSet(ev.target?.result as string);
          reader.readAsDataURL(f);
        }}/>
    </div>
  );
}
function MCBPhotoGrid({ photos, violet, onSet, onAdd }: {
  photos: (string | null)[]; violet: string;
  onSet: (idx: number, val: string | null) => void;
  onAdd?: () => void;
}) {
  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
        {photos.map((p, i) => (
          <MCBPhotoSlot key={i} idx={i} photo={p} violet={violet} onSet={val => onSet(i, val)}/>
        ))}
      </div>
      {onAdd && (
        <button onClick={onAdd}
          style={{ fontSize:11, fontWeight:700, color:violet, background:"#f5f3ff", border:`1.5px dashed ${violet}`, borderRadius:8, padding:"6px 14px", cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
          <i className="ri-add-line"/>Add Photo {photos.length + 1}
        </button>
      )}
      {!onAdd && photos.length >= 4 && (
        <div style={{ fontSize:11, color:"#9ca3af", fontStyle:"italic", marginTop:4 }}>Maximum 4 photos reached</div>
      )}
    </div>
  );
}

// ── Single UPS card ───────────────────────────────────────────────────────────
function UPSCard({
  ups, idx, isFirst, onChange, onRemove,
}: {
  ups: UPSUnit; idx: number; isFirst: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (id: string, field: keyof UPSUnit, val: any) => void;
  onRemove: (id: string) => void;
}) {
  const violet = "#6d28d9"; const violetBg = "#f5f3ff"; const violetDark = "#4c1d95";
  const specRef = useRef<HTMLInputElement>(null);
  const nePhotoRef = useRef<HTMLInputElement>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const upd = (field: keyof UPSUnit, val: any) => onChange(ups.id, field, val);

  const readFile = (file: File, field: keyof UPSUnit) => {
    const reader = new FileReader();
    reader.onload = e => upd(field, e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const ROW_STYLE: React.CSSProperties = {
    display:"grid", gridTemplateColumns:"1.6fr 1.4fr 1.2fr",
    borderTop:"1px solid #f3f4f6",
  };
  const TH: React.CSSProperties = {
    padding:"9px 12px", fontSize:10, fontWeight:800, color:violet,
    textTransform:"uppercase", letterSpacing:"0.06em",
    background: violetBg, borderBottom:`2px solid #ddd6fe`,
  };
  const PARAM: React.CSSProperties = {
    padding:"10px 12px", fontSize:12, fontWeight:800, color:"#374151",
    background:"#faf9ff", display:"flex", alignItems:"center",
  };
  const TP: React.CSSProperties = {
    padding:"10px 12px", fontSize:12, color:"#6b7280", display:"flex", alignItems:"center",
  };

  const ReadingCell = ({ field, unit, autoVal }: { field: keyof UPSUnit; unit: string; autoVal?: string }) => {
    const isAuto = autoVal !== undefined;
    const val = isAuto ? autoVal : (ups[field] as string);
    return (
      <div style={{ padding:"6px 10px", display:"flex", alignItems:"center", gap:6 }}>
        {isAuto ? (
          <div style={{ flex:1, padding:"7px 10px", borderRadius:8, background:"#f0fdf4", border:"1.5px solid #bbf7d0", fontSize:13, fontWeight:700, color:"#16a34a" }}>
            {val || <span style={{ color:"#9ca3af", fontWeight:400 }}>auto</span>}
          </div>
        ) : (
          <input type="number" value={ups[field] as string}
            onChange={e => upd(field, e.target.value)}
            placeholder="—"
            style={{ flex:1, border:`1.5px solid ${ups[field] ? violet : "#e5e7eb"}`, borderRadius:8, padding:"7px 10px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background: ups[field] ? violetBg : "#fff", boxSizing:"border-box" }}/>
        )}
        <span style={{ fontSize:11, fontWeight:700, color:"#9ca3af", flexShrink:0 }}>{unit}</span>
      </div>
    );
  };

  const PhotoPrompt = ({ field, label }: { field: keyof UPSUnit; label: string }) => {
    const ref = field === "specPhoto" ? specRef : nePhotoRef;
    const val = ups[field] as string | null;
    return (
      <div style={{ margin:"10px 12px" }}>
        {val ? (
          <div style={{ position:"relative", borderRadius:9, overflow:"hidden", border:"1.5px solid #ddd6fe" }}>
            <img src={val} alt={label} style={{ width:"100%", maxHeight:140, objectFit:"cover", display:"block" }}/>
            <button onClick={() => upd(field, null)}
              style={{ position:"absolute", top:6, right:6, background:"rgba(0,0,0,0.6)", border:"none", borderRadius:6, padding:"3px 8px", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer" }}>
              ✕
            </button>
          </div>
        ) : (
          <button onClick={() => ref.current?.click()}
            style={{ width:"100%", padding:"10px", borderRadius:9, border:"2px dashed #c4b5fd", background:"#faf9ff", color:violet, fontSize:12, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
            <i className="ri-camera-line" style={{ fontSize:16 }}/>{label}
          </button>
        )}
        <input ref={ref} type="file" accept="image/*" capture="environment" style={{ display:"none" }}
          onChange={e => { const f = e.target.files?.[0]; if (f) readFile(f, field); }}/>
      </div>
    );
  };

  return (
    <div style={{ background:"#fff", borderRadius:14, border:`1.5px solid ${violetBg}`, overflow:"hidden", boxShadow:"0 2px 8px rgba(109,40,217,0.08)", marginBottom:16 }}>

      {/* UPS Card Header */}
      <div style={{ padding:"12px 16px", background:`linear-gradient(135deg,${violet},${violetDark})`, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:32, height:32, borderRadius:9, background:"rgba(255,255,255,0.18)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-battery-charge-line" style={{ color:"#fff", fontSize:16 }}/>
          </div>
          <input
            value={ups.name}
            onChange={e => upd("name", e.target.value)}
            style={{ fontSize:15, fontWeight:900, color:"#fff", background:"transparent", border:"none", outline:"none", width:120 }}
          />
        </div>
        {!isFirst && (
          <button onClick={() => onRemove(ups.id)}
            style={{ background:"rgba(255,255,255,0.15)", border:"none", borderRadius:8, padding:"5px 12px", color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", gap:6 }}>
            <i className="ri-delete-bin-line"/>Remove
          </button>
        )}
      </div>

      <div style={{ padding:"14px 16px", display:"flex", flexDirection:"column", gap:12 }}>

        {/* TYPE + IS IT UPS/INVERTER */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label style={LBL}>TYPE</label>
            {isFirst ? (
              <div style={{ ...INP, background:"#f3f4f6", color:"#6b7280", fontWeight:700 }}>Branch (Bank Only)</div>
            ) : (
              <select value={ups.type} onChange={e => upd("type", e.target.value)} style={INP}>
                <option value="">— Select —</option>
                <option>Branch</option>
                <option>ATM</option>
              </select>
            )}
            {isFirst && <p style={{ fontSize:10, color:"#9ca3af", margin:"4px 0 0", lineHeight:1.4 }}>1st UPS is Bank Only. ATM UPS can be added from UPS 2 onwards.</p>}
          </div>
          <div>
            <label style={LBL}>Is it UPS / Inverter?</label>
            <select value={ups.isInverter} onChange={e => upd("isInverter", e.target.value)} style={INP}>
              <option value="">— Select —</option>
              <option>UPS</option>
              <option>Inverter</option>
            </select>
          </div>
        </div>

        {/* Spec Table */}
        <div style={{ borderRadius:10, border:"1px solid #e5e7eb", overflow:"hidden" }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr 1fr 1fr", background:violetBg, borderBottom:"2px solid #ddd6fe" }}>
            {["UPS/Inverter Make","Capacity (KVA)","1-Ph or 3-Ph","Battery Make","Battery (Ah)","No. of Batteries"].map(h => (
              <div key={h} style={{ padding:"8px 10px", fontSize:9, fontWeight:800, color:violet, textTransform:"uppercase", letterSpacing:"0.05em" }}>{h}</div>
            ))}
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 1fr 1fr 1fr" }}>
            {[
              { field:"make" as keyof UPSUnit, placeholder:"e.g. APC", type:"text" },
              { field:"kva"  as keyof UPSUnit, placeholder:"e.g. 10", type:"number" },
            ].map(({ field, placeholder, type }) => (
              <input key={field} type={type} value={ups[field] as string} onChange={e => upd(field, e.target.value)}
                placeholder={placeholder}
                style={{ margin:8, border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 9px", fontSize:12, color:"#111827", outline:"none", background:"#fff", boxSizing:"border-box" }}/>
            ))}
            <select value={ups.phase} onChange={e => upd("phase", e.target.value)}
              style={{ margin:8, border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 9px", fontSize:12, color:"#111827", outline:"none", background:"#fff", boxSizing:"border-box" }}>
              <option value="">—</option>
              <option>1-Phase</option>
              <option>3-Phase</option>
            </select>
            {[
              { field:"batteryMake"  as keyof UPSUnit, placeholder:"e.g. Exide", type:"text" },
              { field:"batteryAh"    as keyof UPSUnit, placeholder:"e.g. 42", type:"number" },
              { field:"batteryCount" as keyof UPSUnit, placeholder:"e.g. 8", type:"number" },
            ].map(({ field, placeholder, type }) => (
              <input key={field} type={type} value={ups[field] as string} onChange={e => upd(field, e.target.value)}
                placeholder={placeholder}
                style={{ margin:8, border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 9px", fontSize:12, color:"#111827", outline:"none", background:"#fff", boxSizing:"border-box" }}/>
            ))}
          </div>
        </div>

        {/* UPS Photo */}
        <PhotoPrompt field="specPhoto" label="Capture UPS Photo" />

        {/* Reading table — conditional on phase */}
        {ups.phase && (
          <div style={{ borderRadius:10, border:"1px solid #e5e7eb", overflow:"hidden" }}>
            {/* Column headers */}
            <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1.4fr 1.2fr" }}>
              {["Parameters","Test Point","Actual Reading"].map(h => (
                <div key={h} style={TH}>{h}</div>
              ))}
            </div>

            {ups.phase === "1-Phase" && (<>
              {/* Input Voltage */}
              <div style={ROW_STYLE}><div style={PARAM}>INPUT VOLTAGE (V)</div><div style={TP}>P-N</div><ReadingCell field="r_inputPN" unit="V"/></div>
              <div style={ROW_STYLE}><div style={{ ...PARAM, background:"#fff" }}></div><div style={TP}>Input N-E Earthing</div><ReadingCell field="r_inputNE" unit="V"/></div>
              {/* Output Voltage */}
              <div style={{ ...ROW_STYLE, borderTop:"2px solid #f3f4f6" }}><div style={PARAM}>OUTPUT VOLTAGE (V)</div><div style={TP}>P-N</div><ReadingCell field="r_outputPN" unit="V"/></div>
              <div style={ROW_STYLE}>
                <div style={{ ...PARAM, background:"#fff" }}></div>
                <div style={{ ...TP, flexDirection:"column", alignItems:"flex-start", gap:4 }}>
                  <span>Output N-E Earthing</span>
                  <span style={{ fontSize:9, color:"#9ca3af" }}>auto from Input N-E</span>
                </div>
                <ReadingCell field="r_inputNE" unit="V" autoVal={ups.r_inputNE}/>
              </div>
              {/* N-E photo */}
              <div style={{ ...ROW_STYLE, display:"block" }}>
                <PhotoPrompt field="r_outputNEPhoto" label="Capture Output N-E Earthing Photo" />
              </div>
              {/* Current & Frequency */}
              <div style={{ ...ROW_STYLE, borderTop:"2px solid #f3f4f6" }}><div style={PARAM}>CURRENT READING (A)</div><div style={TP}></div><ReadingCell field="r_current" unit="A"/></div>
              <div style={{ ...ROW_STYLE, borderTop:"1px solid #f3f4f6" }}><div style={PARAM}>Frequency (Hz)</div><div style={TP}></div><ReadingCell field="r_frequency" unit="Hz"/></div>
            </>)}

            {ups.phase === "3-Phase" && (<>
              {/* Input Voltage */}
              <div style={ROW_STYLE}><div style={PARAM}>INPUT VOLTAGE (V)</div><div style={TP}>R-N</div><ReadingCell field="r_inputRN" unit="V"/></div>
              <div style={ROW_STYLE}><div style={{ ...PARAM, background:"#fff" }}></div><div style={TP}>Y-N</div><ReadingCell field="r_inputYN" unit="V"/></div>
              <div style={ROW_STYLE}><div style={{ ...PARAM, background:"#fff" }}></div><div style={TP}>B-N</div><ReadingCell field="r_inputBN" unit="V"/></div>
              <div style={ROW_STYLE}><div style={{ ...PARAM, background:"#fff" }}></div><div style={TP}>Input N-E Earthing</div><ReadingCell field="r_inputNE" unit="V"/></div>
              {/* Output Voltage */}
              <div style={{ ...ROW_STYLE, borderTop:"2px solid #f3f4f6" }}><div style={PARAM}>OUTPUT VOLTAGE (V)</div><div style={TP}>P-N</div><ReadingCell field="r_outputPN" unit="V"/></div>
              <div style={ROW_STYLE}>
                <div style={{ ...PARAM, background:"#fff" }}></div>
                <div style={{ ...TP, flexDirection:"column", alignItems:"flex-start", gap:4 }}>
                  <span>Output N-E Earthing</span>
                  <span style={{ fontSize:9, color:"#9ca3af" }}>auto from Input N-E</span>
                </div>
                <ReadingCell field="r_inputNE" unit="V" autoVal={ups.r_inputNE}/>
              </div>
              {/* N-E photo */}
              <div style={{ ...ROW_STYLE, display:"block" }}>
                <PhotoPrompt field="r_outputNEPhoto" label="Capture Output N-E Earthing Photo" />
              </div>
              {/* Current */}
              <div style={{ ...ROW_STYLE, borderTop:"2px solid #f3f4f6" }}><div style={PARAM}>CURRENT READING (A)</div><div style={TP}>R Phase</div><ReadingCell field="r_currentR" unit="A"/></div>
              <div style={ROW_STYLE}><div style={{ ...PARAM, background:"#fff" }}></div><div style={TP}>Y Phase</div><ReadingCell field="r_currentY" unit="A"/></div>
              <div style={ROW_STYLE}><div style={{ ...PARAM, background:"#fff" }}></div><div style={TP}>B Phase</div><ReadingCell field="r_currentB" unit="A"/></div>
              {/* Frequency */}
              <div style={{ ...ROW_STYLE, borderTop:"2px solid #f3f4f6" }}><div style={PARAM}>Frequency (Hz)</div><div style={TP}>Output current freq</div><ReadingCell field="r_frequency" unit="Hz"/></div>
            </>)}
          </div>
        )}

        {!ups.phase && (
          <div style={{ padding:"16px", textAlign:"center", background:"#faf9ff", borderRadius:10, border:"1px dashed #ddd6fe", color:"#9ca3af", fontSize:13 }}>
            Select 1-Phase or 3-Phase in the spec table above to see reading fields
          </div>
        )}

      </div>
    </div>
  );
}

// ── Edit-mode UPS Parameters state ───────────────────────────────────────────
interface EditUPSReadings {
  id: string;
  batteryMake: string; batteryAh: string; batteryCount: string;
  r_inputPN: string; r_inputNE: string;
  r_outputPN: string;
  r_current: string; r_frequency: string;
}
const MOCK_UPS_SPECS = [
  { id:"u1", name:"UPS 1", type:"Branch" as const, isInverter:"UPS" as const,     make:"APC",      kva:"10", phase:"1-Phase" as const },
  { id:"u2", name:"UPS 2", type:"ATM"    as const, isInverter:"UPS" as const,     make:"Luminous", kva:"3",  phase:"1-Phase" as const },
  { id:"u3", name:"UPS 3", type:"ATM"    as const, isInverter:"Inverter" as const, make:"Microtek", kva:"5",  phase:"1-Phase" as const },
];
const MOCK_READINGS_INIT: EditUPSReadings[] = [
  { id:"u1", batteryMake:"Exide",  batteryAh:"42", batteryCount:"8", r_inputPN:"238", r_inputNE:"0.8", r_outputPN:"230", r_current:"18", r_frequency:"50" },
  { id:"u2", batteryMake:"Amaron", batteryAh:"26", batteryCount:"4", r_inputPN:"235", r_inputNE:"1.2", r_outputPN:"228", r_current:"8",  r_frequency:"50" },
  { id:"u3", batteryMake:"Amaron", batteryAh:"42", batteryCount:"6", r_inputPN:"236", r_inputNE:"0.9", r_outputPN:"229", r_current:"11", r_frequency:"50" },
];

function UPSParametersSection({ branchName }: { branchName: string }) {
  const [readings, setReadings] = useState<EditUPSReadings[]>(MOCK_READINGS_INIT);
  const [saved, setSaved]       = useState(false);

  const violet = "#6d28d9"; const violetDark = "#4c1d95"; const violetBg = "#f5f3ff";
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const upd = (id: string, field: keyof EditUPSReadings, val: string) =>
    setReadings(rs => rs.map(r => r.id !== id ? r : { ...r, [field]: val }));

  const LockedBadge = () => (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, background:"#f1f5f9", border:"1px solid #e2e8f0", borderRadius:6, padding:"2px 8px", fontSize:10, fontWeight:700, color:"#64748b" }}>
      <i className="ri-lock-line" style={{ fontSize:10 }}/>Locked
    </span>
  );

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#f5f3ff", border:"1px solid #c4b5fd", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:violet, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:violetDark }}>UPS Parameters saved successfully</span>
        </div>
      )}

      {/* Section header */}
      <div style={{ padding:"14px 18px", background:`linear-gradient(135deg,${violet},${violetDark})`, borderRadius:14, marginBottom:16, display:"flex", alignItems:"center", justifyContent:"space-between", boxShadow:"0 4px 12px rgba(109,40,217,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-battery-charge-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName}</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)", marginTop:2 }}>UPS Room — {MOCK_UPS_SPECS.length} UPS unit{MOCK_UPS_SPECS.length > 1 ? "s" : ""}</div>
          </div>
        </div>
        <div style={{ background:"rgba(255,255,255,0.2)", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:700, color:"#fff" }}>
          Step 3
        </div>
      </div>

      {MOCK_UPS_SPECS.map((spec, idx) => {
        const r = readings.find(x => x.id === spec.id)!;
        return (
          <div key={spec.id} style={{ background:"#fff", borderRadius:14, border:`2px solid #ddd6fe`, overflow:"hidden", boxShadow:"0 2px 10px rgba(109,40,217,0.08)", marginBottom:16 }}>

            {/* UPS Card header */}
            <div style={{ background:`linear-gradient(135deg,${violetBg},#ede9fe)`, borderBottom:"2px solid #ddd6fe", padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:13, fontWeight:900, color:violet, background:"#fff", borderRadius:8, padding:"4px 12px", border:"1px solid #ddd6fe" }}>
                  {spec.name}
                </span>
                <span style={{ fontSize:11, fontWeight:700, color:"#7c3aed", background:"#ede9fe", borderRadius:6, padding:"2px 8px", border:"1px solid #ddd6fe" }}>
                  {spec.type}
                </span>
                <span style={{ fontSize:11, fontWeight:700, color:"#059669", background:"#d1fae5", borderRadius:6, padding:"2px 8px", border:"1px solid #a7f3d0" }}>
                  {spec.isInverter}
                </span>
              </div>
              <span style={{ fontSize:11, color:"#94a3b8", fontWeight:600 }}>UPS {idx + 1} of {MOCK_UPS_SPECS.length}</span>
            </div>

            <div style={{ padding:16 }}>

              {/* ── Hardware Specs — VIEW ONLY ── */}
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, fontWeight:800, color:"#64748b", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8, display:"flex", alignItems:"center", gap:6 }}>
                  <i className="ri-lock-2-line" style={{ fontSize:12 }}/>Hardware Specifications
                  <span style={{ fontWeight:600, color:"#94a3b8", textTransform:"none", fontSize:10 }}>(read-only)</span>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
                  {[
                    { label:"Make / Brand", value:spec.make },
                    { label:"Capacity (KVA)", value:spec.kva },
                    { label:"Phase", value:spec.phase },
                  ].map(f => (
                    <div key={f.label} style={{ background:"#f8fafc", borderRadius:9, border:"1px solid #e2e8f0", padding:"10px 12px" }}>
                      <div style={{ fontSize:9.5, fontWeight:700, color:"#94a3b8", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                        {f.label}<LockedBadge/>
                      </div>
                      <div style={{ fontSize:13, fontWeight:800, color:"#374151" }}>{f.value || "—"}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── UPS Photo placeholder ── */}
              <div style={{ marginBottom:14, borderRadius:10, border:"1px solid #e5e7eb", overflow:"hidden" }}>
                <div style={{ background:"#f8fafc", borderBottom:"1px solid #e5e7eb", padding:"8px 12px", display:"flex", alignItems:"center", gap:6 }}>
                  <i className="ri-camera-line" style={{ color:violet, fontSize:13 }}/>
                  <span style={{ fontSize:11, fontWeight:800, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em" }}>UPS Photo</span>
                </div>
                <div style={{ height:120, background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8 }}>
                  <div style={{ width:40, height:40, borderRadius:10, background:"#e2e8f0", display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <i className="ri-image-line" style={{ fontSize:22, color:"#94a3b8" }}/>
                  </div>
                  <div style={{ fontSize:11, color:"#94a3b8", fontWeight:600 }}>Photo will appear here</div>
                </div>
              </div>

              {/* ── Battery Specs — EDITABLE ── */}
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, fontWeight:800, color:"#6d28d9", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8, display:"flex", alignItems:"center", gap:6 }}>
                  <i className="ri-battery-line" style={{ fontSize:12 }}/>Battery Details
                  <span style={{ fontWeight:600, color:"#7c3aed", textTransform:"none", fontSize:10 }}>(editable)</span>
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
                  {[
                    { field:"batteryMake" as keyof EditUPSReadings,  label:"Battery Make",  type:"text" },
                    { field:"batteryAh"   as keyof EditUPSReadings,  label:"Battery Ah",    type:"number" },
                    { field:"batteryCount"as keyof EditUPSReadings,  label:"Battery Count", type:"number" },
                  ].map(f => (
                    <div key={f.field}>
                      <div style={{ fontSize:9.5, fontWeight:700, color:"#7c3aed", textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:4 }}>{f.label}</div>
                      <input type={f.type} value={r[f.field]} onChange={e => upd(spec.id, f.field, e.target.value)}
                        style={{ width:"100%", border:`1.5px solid ${r[f.field] ? violet : "#e5e7eb"}`, borderRadius:8, padding:"8px 10px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background: r[f.field] ? violetBg : "#fff", boxSizing:"border-box" }}/>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Readings Table — EDITABLE ── */}
              <div style={{ borderRadius:10, border:"1px solid #e5e7eb", overflow:"hidden" }}>
                <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1.4fr 1.2fr", background:violetBg, borderBottom:"2px solid #ddd6fe" }}>
                  {["Parameters","Test Point","Actual Reading"].map(h => (
                    <div key={h} style={{ padding:"9px 12px", fontSize:10, fontWeight:800, color:violet, textTransform:"uppercase", letterSpacing:"0.06em" }}>{h}</div>
                  ))}
                </div>

                {[
                  { label:"INPUT VOLTAGE (V)",  tp:"P-N",   field:"r_inputPN"   as keyof EditUPSReadings, unit:"V" },
                  { label:"",                   tp:"N-E",   field:"r_inputNE"   as keyof EditUPSReadings, unit:"V" },
                  { label:"OUTPUT VOLTAGE (V)", tp:"P-N",   field:"r_outputPN"  as keyof EditUPSReadings, unit:"V" },
                  { label:"CURRENT (A)",         tp:"—",     field:"r_current"   as keyof EditUPSReadings, unit:"A" },
                  { label:"FREQUENCY (Hz)",      tp:"—",     field:"r_frequency" as keyof EditUPSReadings, unit:"Hz" },
                ].map((row, ri) => (
                  <div key={row.field} style={{ display:"grid", gridTemplateColumns:"1.6fr 1.4fr 1.2fr", borderTop: ri === 0 ? "none" : "1px solid #f3f4f6" }}>
                    <div style={{ padding:"10px 12px", fontSize:12, fontWeight:800, color:"#374151", background:"#faf9ff", display:"flex", alignItems:"center" }}>{row.label}</div>
                    <div style={{ padding:"10px 12px", fontSize:12, color:"#6b7280", display:"flex", alignItems:"center" }}>{row.tp}</div>
                    <div style={{ padding:"6px 10px", display:"flex", alignItems:"center", gap:6 }}>
                      <input type="number" value={r[row.field]} onChange={e => upd(spec.id, row.field, e.target.value)}
                        style={{ flex:1, border:`1.5px solid ${r[row.field] ? violet : "#e5e7eb"}`, borderRadius:8, padding:"7px 10px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background: r[row.field] ? violetBg : "#fff", boxSizing:"border-box" }}/>
                      <span style={{ fontSize:11, fontWeight:700, color:"#9ca3af", flexShrink:0 }}>{row.unit}</span>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        );
      })}

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:8 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:`linear-gradient(135deg,${violet},${violetDark})`, color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(109,40,217,0.35)" }}>
          <i className="ri-save-line"/>Save UPS Parameters
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 4 — UPS SLD Data  (standalone step, one card per UPS unit)
// ═══════════════════════════════════════════════════════════════════════════════
interface SLDUnit {
  id: string; name: string;
  changeoverSwitch: "Yes" | "No" | "";
  cosRating: string;
  inputMCBs: MCBEntry[]; outputMCBs: MCBEntry[];
  cdbMCBs: MCBEntry[]; securityDBMCBs: MCBEntry[]; eldbMCBs: MCBEntry[];
  rccbA: string; rccbMA: string;
  mcbPhotos: (string | null)[];
}

const newSLD = (idx: number): SLDUnit => ({
  id: uid(), name: `UPS ${idx + 1}`,
  changeoverSwitch: "", cosRating: "",
  inputMCBs: [newMCB()], outputMCBs: [newMCB()],
  cdbMCBs: [newMCB()], securityDBMCBs: [newMCB()], eldbMCBs: [newMCB()],
  rccbA: "", rccbMA: "",
  mcbPhotos: [null],
});

function SLDCard({ sld, onChange }: {
  sld: SLDUnit;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (id: string, field: keyof SLDUnit, val: any) => void;
}) {
  const violet = "#4c1d95"; const violetLight = "#6d28d9";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const upd = (field: keyof SLDUnit, val: any) => onChange(sld.id, field, val);

  const MCBRows = ({ label, sublabel, withPole, entries, fieldKey }: {
    label: string; sublabel: string; withPole: boolean;
    entries: MCBEntry[]; fieldKey: keyof SLDUnit;
  }) => {
    const addRow    = () => upd(fieldKey, [...entries, newMCB()]);
    const removeRow = (id: string) => upd(fieldKey, entries.filter(e => e.id !== id));
    const updRow    = (id: string, f: keyof MCBEntry, v: string) =>
      upd(fieldKey, entries.map(e => e.id !== id ? e : { ...e, [f]: v }));

    return (
      <div>
        <div style={{ marginBottom:8 }}>
          {label && <span style={{ fontSize:12, fontWeight:900, color:violet, fontStyle:"italic" }}>{label} </span>}
          <span style={{ fontSize:13, fontWeight:800, color:"#1f2937" }}>{sublabel}</span>
        </div>
        {entries.map(entry => (
          <div key={entry.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, flex:1, flexWrap:"wrap" }}>
              <input type="number" value={entry.amp} onChange={e => updRow(entry.id,"amp",e.target.value)}
                placeholder="Amp" style={{ width:72, border:"1.5px solid #e5e7eb", borderRadius:8, padding:"8px 9px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background:"#fff" }}/>
              <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>A</span>
              {withPole && <>
                <input type="number" value={entry.pole} onChange={e => updRow(entry.id,"pole",e.target.value)}
                  placeholder="Pole" style={{ width:56, border:"1.5px solid #e5e7eb", borderRadius:8, padding:"8px 9px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background:"#fff" }}/>
                <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>pole ×</span>
              </>}
              {!withPole && <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>×</span>}
              <input type="number" value={entry.nos} onChange={e => updRow(entry.id,"nos",e.target.value)}
                placeholder="Nos." style={{ width:56, border:"1.5px solid #e5e7eb", borderRadius:8, padding:"8px 9px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background:"#fff" }}/>
              <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>nos.</span>
            </div>
            {entries.length > 1 && (
              <button onClick={() => removeRow(entry.id)}
                style={{ border:"none", background:"transparent", color:"#ef4444", cursor:"pointer", fontSize:18, padding:"2px", lineHeight:1, flexShrink:0 }}>
                <i className="ri-close-circle-line"/>
              </button>
            )}
          </div>
        ))}
      </div>
    );
  };

  const Divider = ({ label }: { label: string }) => (
    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
      <div style={{ flex:1, height:1, background:"#ede9fe" }}/>
      <span style={{ fontSize:10, fontWeight:800, color:violetLight, textTransform:"uppercase", letterSpacing:"0.07em" }}>{label}</span>
      <div style={{ flex:1, height:1, background:"#ede9fe" }}/>
    </div>
  );

  return (
    <div style={{ background:"#fff", borderRadius:14, border:"1.5px solid #ddd6fe", overflow:"hidden", boxShadow:"0 2px 10px rgba(76,29,149,0.1)", marginBottom:16 }}>
      {/* Card header */}
      <div style={{ padding:"13px 18px", background:"linear-gradient(135deg,#4c1d95,#3b0764)", display:"flex", alignItems:"center", gap:12 }}>
        <div style={{ width:34, height:34, borderRadius:10, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <i className="ri-flow-chart" style={{ color:"#c4b5fd", fontSize:17 }}/>
        </div>
        <div>
          <div style={{ fontSize:14, fontWeight:900, color:"#fff" }}>{sld.name} — SLD Distribution Data</div>
          <div style={{ fontSize:11, color:"#c4b5fd", marginTop:2 }}>MCBs, MCCB, RCCB &amp; Distribution Boards</div>
        </div>
      </div>

      <div style={{ padding:"18px", display:"flex", flexDirection:"column", gap:14 }}>

        {/* Changeover + COS */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label style={LBL}>Changeover / Switch</label>
            <select value={sld.changeoverSwitch} onChange={e => upd("changeoverSwitch", e.target.value)} style={INP}>
              <option value="">— Select —</option>
              <option>Yes</option>
              <option>No</option>
            </select>
          </div>
          <div>
            <label style={LBL}>COS Rating</label>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <input type="number" value={sld.cosRating} onChange={e => upd("cosRating", e.target.value)} placeholder="e.g. 63" style={{ ...INP, flex:1 }}/>
              <span style={{ fontSize:13, fontWeight:800, color:"#374151" }}>AMP</span>
            </div>
          </div>
        </div>

        <Divider label="Input"/>
        <MCBRows label="INPUT:" sublabel="UPS MAIN input MCB/MCCB" withPole entries={sld.inputMCBs} fieldKey="inputMCBs"/>

        <Divider label="Output"/>
        <MCBRows label="OUTPUT:" sublabel="UPS MAIN output MCB/MCCB" withPole entries={sld.outputMCBs} fieldKey="outputMCBs"/>

        {/* DB group */}
        <div style={{ background:"#faf9ff", borderRadius:12, padding:"14px", display:"flex", flexDirection:"column", gap:14, border:"1px solid #ede9fe" }}>
          <MCBRows label="" sublabel="CDB:" withPole={false} entries={sld.cdbMCBs} fieldKey="cdbMCBs"/>
          <div style={{ height:1, background:"#ede9fe" }}/>
          <MCBRows label="" sublabel="SECURITY DB:" withPole={false} entries={sld.securityDBMCBs} fieldKey="securityDBMCBs"/>
          <div style={{ height:1, background:"#ede9fe" }}/>
          <MCBRows label="" sublabel="ELDB:" withPole={false} entries={sld.eldbMCBs} fieldKey="eldbMCBs"/>
        </div>

        {/* RCCB Rating */}
        <div style={{ background:"#f5f3ff", borderRadius:12, padding:"14px 16px", border:"1.5px solid #ddd6fe" }}>
          <label style={{ ...LBL, color:violet, marginBottom:10 }}>UPS MAIN INPUT / OUTPUT RCCB RATING</label>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <input type="number" value={sld.rccbA} onChange={e => upd("rccbA", e.target.value)}
              placeholder="—" style={{ width:90, border:"2px solid #7c3aed", borderRadius:9, padding:"10px", fontSize:15, fontWeight:900, color:"#111827", outline:"none", textAlign:"center", background:"#fff" }}/>
            <span style={{ fontSize:13, fontWeight:900, color:violet }}>Amp</span>
            <div style={{ width:1, height:28, background:"#ddd6fe" }}/>
            <input type="number" value={sld.rccbMA} onChange={e => upd("rccbMA", e.target.value)}
              placeholder="—" style={{ width:90, border:"2px solid #7c3aed", borderRadius:9, padding:"10px", fontSize:15, fontWeight:900, color:"#111827", outline:"none", textAlign:"center", background:"#fff" }}/>
            <span style={{ fontSize:13, fontWeight:900, color:violet }}>mA</span>
          </div>
        </div>

        {/* MCB Photos */}
        <div>
          <label style={{ ...LBL, display:"flex", alignItems:"center", gap:6, marginBottom:10 }}>
            <i className="ri-camera-fill" style={{ color:violetLight, fontSize:14 }}/>Photos of MCBs
          </label>
          <MCBPhotoGrid photos={sld.mcbPhotos} violet={violetLight}
            onSet={(pi, val) => { const u = [...sld.mcbPhotos]; u[pi] = val; upd("mcbPhotos", u); }}
            onAdd={sld.mcbPhotos.length < 4 ? () => upd("mcbPhotos", [...sld.mcbPhotos, null]) : undefined}/>
        </div>
      </div>
    </div>
  );
}


// ── Edit-mode SLD state ───────────────────────────────────────────────────────
interface EditMCB { id: string; amp: string; pole: string; nos: string; }
const em = (amp: string, pole: string, nos: string): EditMCB => ({ id: uid(), amp, pole, nos });
interface EditSLD {
  id: string; name: string;
  changeoverSwitch: string; cosRating: string;
  inputMCBs: EditMCB[]; outputMCBs: EditMCB[];
  cdbMCBs: EditMCB[]; securityDBMCBs: EditMCB[]; eldbMCBs: EditMCB[];
  rccbA: string; rccbMA: string;
}
const MOCK_SLD_DATA: EditSLD[] = [
  { id:"s1", name:"UPS 1", changeoverSwitch:"Yes", cosRating:"63",
    inputMCBs:      [em("63","2","1")],
    outputMCBs:     [em("32","2","1")],
    cdbMCBs:        [em("16","","4")],
    securityDBMCBs: [em("6","","2")],
    eldbMCBs:       [em("10","","2")],
    rccbA:"63", rccbMA:"300" },
  { id:"s2", name:"UPS 2", changeoverSwitch:"No", cosRating:"32",
    inputMCBs:      [em("32","2","1")],
    outputMCBs:     [em("16","2","1")],
    cdbMCBs:        [em("10","","2")],
    securityDBMCBs: [em("6","","1")],
    eldbMCBs:       [em("6","","1")],
    rccbA:"32", rccbMA:"100" },
  { id:"s3", name:"UPS 3", changeoverSwitch:"No", cosRating:"40",
    inputMCBs:      [em("40","2","1")],
    outputMCBs:     [em("20","2","1")],
    cdbMCBs:        [em("10","","3")],
    securityDBMCBs: [em("6","","1")],
    eldbMCBs:       [em("10","","1")],
    rccbA:"40", rccbMA:"300" },
];

function UPSSLDSection({ branchName }: { branchName: string }) {
  const [units, setUnits] = useState<EditSLD[]>(MOCK_SLD_DATA);
  const [saved, setSaved] = useState(false);
  const violet = "#4c1d95"; const violetLight = "#6d28d9"; const violetBg = "#f5f3ff";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updUnit = (id: string, field: keyof EditSLD, val: any) =>
    setUnits(us => us.map(u => u.id !== id ? u : { ...u, [field]: val }));
  const updMCB = (unitId: string, field: keyof EditSLD, mcbId: string, key: keyof EditMCB, val: string) =>
    setUnits(us => us.map(u => {
      if (u.id !== unitId) return u;
      const arr = (u[field] as EditMCB[]).map(m => m.id !== mcbId ? m : { ...m, [key]: val });
      return { ...u, [field]: arr };
    }));
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const LBL3: React.CSSProperties = { display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:5, textTransform:"uppercase", letterSpacing:"0.05em" };
  const INP3: React.CSSProperties = { border:"1.5px solid #ddd6fe", borderRadius:8, padding:"8px 9px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", background:"#fff" };
  const Divider = ({ label }: { label: string }) => (
    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
      <div style={{ flex:1, height:1, background:"#ede9fe" }}/>
      <span style={{ fontSize:10, fontWeight:800, color:violetLight, textTransform:"uppercase", letterSpacing:"0.07em" }}>{label}</span>
      <div style={{ flex:1, height:1, background:"#ede9fe" }}/>
    </div>
  );
  const MCBRows = ({ unitId, fieldKey, withPole, entries }: { unitId: string; fieldKey: keyof EditSLD; withPole: boolean; entries: EditMCB[] }) => (
    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
      {entries.map(m => (
        <div key={m.id} style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
          <input type="number" value={m.amp} onChange={e => updMCB(unitId, fieldKey, m.id, "amp", e.target.value)}
            placeholder="Amp" style={{ ...INP3, width:70 }}/>
          <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>A</span>
          {withPole && <>
            <input type="number" value={m.pole} onChange={e => updMCB(unitId, fieldKey, m.id, "pole", e.target.value)}
              placeholder="Pole" style={{ ...INP3, width:54 }}/>
            <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>pole ×</span>
          </>}
          {!withPole && <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>×</span>}
          <input type="number" value={m.nos} onChange={e => updMCB(unitId, fieldKey, m.id, "nos", e.target.value)}
            placeholder="Nos." style={{ ...INP3, width:54 }}/>
          <span style={{ fontSize:12, color:"#6b7280", fontWeight:700 }}>nos.</span>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#f5f3ff", border:"1px solid #ddd6fe", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:violetLight, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:violet }}>UPS SLD data saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#4c1d95,#3b0764)", borderRadius:14, padding:"16px 18px", marginBottom:16, boxShadow:"0 4px 12px rgba(76,29,149,0.3)", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-flow-chart" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName}</div>
            <div style={{ fontSize:11, color:"#c4b5fd", marginTop:2 }}>UPS Distribution Data for SLD — {units.length} UPS units</div>
          </div>
        </div>
        <div style={{ background:"rgba(255,255,255,0.2)", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:700, color:"#fff" }}>Step 4</div>
      </div>

      {units.map(u => (
        <div key={u.id} style={{ background:"#fff", borderRadius:14, border:"1.5px solid #ddd6fe", overflow:"hidden", boxShadow:"0 2px 10px rgba(76,29,149,0.1)", marginBottom:16 }}>
          {/* Card header */}
          <div style={{ padding:"13px 18px", background:"linear-gradient(135deg,#4c1d95,#3b0764)", display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:34, height:34, borderRadius:10, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <i className="ri-flow-chart" style={{ color:"#c4b5fd", fontSize:17 }}/>
            </div>
            <div>
              <div style={{ fontSize:14, fontWeight:900, color:"#fff" }}>{u.name} — SLD Distribution Data</div>
              <div style={{ fontSize:11, color:"#c4b5fd", marginTop:2 }}>MCBs, MCCB, RCCB &amp; Distribution Boards</div>
            </div>
          </div>

          <div style={{ padding:"18px", display:"flex", flexDirection:"column", gap:14 }}>

            {/* Changeover + COS */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div>
                <label style={LBL3}>Changeover / Switch</label>
                <select value={u.changeoverSwitch} onChange={e => updUnit(u.id,"changeoverSwitch",e.target.value)}
                  style={{ width:"100%", border:"1.5px solid #ddd6fe", borderRadius:8, padding:"9px 11px", fontSize:13, fontWeight:700, color:"#111827", outline:"none", cursor:"pointer", background:"#fff" }}>
                  <option value="">— Select —</option>
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </div>
              <div>
                <label style={LBL3}>COS Rating</label>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <input type="number" value={u.cosRating} onChange={e => updUnit(u.id,"cosRating",e.target.value)}
                    placeholder="e.g. 63" style={{ ...INP3, flex:1 }}/>
                  <span style={{ fontSize:13, fontWeight:800, color:"#374151" }}>AMP</span>
                </div>
              </div>
            </div>

            <Divider label="Input"/>
            <div>
              <div style={{ fontSize:12, fontWeight:900, color:violet, fontStyle:"italic", marginBottom:8 }}>INPUT: <span style={{ fontStyle:"normal", color:"#1f2937" }}>UPS MAIN input MCB/MCCB</span></div>
              <MCBRows unitId={u.id} fieldKey="inputMCBs" withPole entries={u.inputMCBs}/>
            </div>

            <Divider label="Output"/>
            <div>
              <div style={{ fontSize:12, fontWeight:900, color:violet, fontStyle:"italic", marginBottom:8 }}>OUTPUT: <span style={{ fontStyle:"normal", color:"#1f2937" }}>UPS MAIN output MCB/MCCB</span></div>
              <MCBRows unitId={u.id} fieldKey="outputMCBs" withPole entries={u.outputMCBs}/>
            </div>

            {/* DB group */}
            <div style={{ background:"#faf9ff", borderRadius:12, padding:"14px", display:"flex", flexDirection:"column", gap:14, border:"1px solid #ede9fe" }}>
              <div>
                <div style={{ fontSize:13, fontWeight:800, color:"#1f2937", marginBottom:8 }}>CDB:</div>
                <MCBRows unitId={u.id} fieldKey="cdbMCBs" withPole={false} entries={u.cdbMCBs}/>
              </div>
              <div style={{ height:1, background:"#ede9fe" }}/>
              <div>
                <div style={{ fontSize:13, fontWeight:800, color:"#1f2937", marginBottom:8 }}>SECURITY DB:</div>
                <MCBRows unitId={u.id} fieldKey="securityDBMCBs" withPole={false} entries={u.securityDBMCBs}/>
              </div>
              <div style={{ height:1, background:"#ede9fe" }}/>
              <div>
                <div style={{ fontSize:13, fontWeight:800, color:"#1f2937", marginBottom:8 }}>ELDB:</div>
                <MCBRows unitId={u.id} fieldKey="eldbMCBs" withPole={false} entries={u.eldbMCBs}/>
              </div>
            </div>

            {/* RCCB Rating */}
            <div style={{ background:violetBg, borderRadius:12, padding:"14px 16px", border:"1.5px solid #ddd6fe" }}>
              <label style={{ ...LBL3, color:violet, marginBottom:10 }}>UPS MAIN INPUT / OUTPUT RCCB RATING</label>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <input type="number" value={u.rccbA} onChange={e => updUnit(u.id,"rccbA",e.target.value)}
                  placeholder="—" style={{ width:90, border:"2px solid #7c3aed", borderRadius:9, padding:"10px", fontSize:15, fontWeight:900, color:"#111827", outline:"none", textAlign:"center", background:"#fff" }}/>
                <span style={{ fontSize:13, fontWeight:900, color:violet }}>Amp</span>
                <div style={{ width:1, height:28, background:"#ddd6fe" }}/>
                <input type="number" value={u.rccbMA} onChange={e => updUnit(u.id,"rccbMA",e.target.value)}
                  placeholder="—" style={{ width:90, border:"2px solid #7c3aed", borderRadius:9, padding:"10px", fontSize:15, fontWeight:900, color:"#111827", outline:"none", textAlign:"center", background:"#fff" }}/>
                <span style={{ fontSize:13, fontWeight:900, color:violet }}>mA</span>
              </div>
            </div>

            {/* MCB Photos — placeholder */}
            <div style={{ borderRadius:10, border:"1px solid #e5e7eb", overflow:"hidden" }}>
              <div style={{ background:"#f8fafc", borderBottom:"1px solid #e5e7eb", padding:"9px 12px", display:"flex", alignItems:"center", gap:7 }}>
                <i className="ri-camera-fill" style={{ color:violetLight, fontSize:14 }}/>
                <span style={{ fontSize:12, fontWeight:800, color:"#374151", textTransform:"uppercase", letterSpacing:"0.04em" }}>Photos of MCBs</span>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, padding:10 }}>
                {[1,2,3,4].map(n => (
                  <div key={n} style={{ height:100, background:"#f1f5f9", borderRadius:9, border:"1px solid #e2e8f0", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6 }}>
                    <i className="ri-image-line" style={{ fontSize:22, color:"#94a3b8" }}/>
                    <span style={{ fontSize:11, color:"#94a3b8", fontWeight:600 }}>Photo {n}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      ))}

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:20 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#4c1d95,#3b0764)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(76,29,149,0.35)" }}>
          <i className="ri-save-line"/>Save SLD Data
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 5 — UPS Questionnaire (14 Yes/No/NA questions with conditional photos)
// ═══════════════════════════════════════════════════════════════════════════════
type UPSQAnswer = "Yes" | "No" | "NA" | "";

interface UPSQItem {
  no: number;
  question: string;
  photoTrigger?: "Yes" | "No"; // show photo upload when this answer is selected
  answer: UPSQAnswer;
  photo: string | null;
  remarks: string;
}

const UPS_Q_INITIAL: Omit<UPSQItem, "answer" | "photo" | "remarks">[] = [
  { no:1,  question:"UPS kept in separate fire resistant wall enclosure?" },
  { no:2,  question:"Whether proper Metal Body exhaust fan for Ventilation of electrical room/UPS room is provided" },
  { no:3,  question:"2 Exhaust Fans/ACs run alternately via timer?", photoTrigger:"Yes" },
  { no:4,  question:"Rubber Mat placed?", photoTrigger:"Yes" },
  { no:5,  question:"Whether light and emergency light are provided for easy operation & maintenance works" },
  { no:6,  question:"Are Stationery / records / old obsolete items stored / kept in the system / UPS room", photoTrigger:"Yes" },
  { no:7,  question:"Whether UPS room maintained dry and in good condition and obsolete/hazardous/old items are not dumped there" },
  { no:8,  question:"Whether water seepage is observed near any of the Electrical Panel, Distribution Boards, Electrical equipment etc.", photoTrigger:"Yes" },
  { no:9,  question:"Whether Earthing DB is provided and connected to the equipment, Body of the connected equipment" },
  { no:10, question:"Is General Condition OK of electrical control panels, wiring cables dressing etc. is good and all DBs, Panels, Switch boards are properly covered", photoTrigger:"No" },
  { no:11, question:"Whether the contact numbers of AMC, persons, electricians, power distribution company, Generator service provider, Vendor UPS vendor, Ac's etc. are available with Accountant / Security guard and other staff and they are displayed in Electric Room / UPS room" },
  { no:12, question:"Server room have dual AC units having timer circuit device with independent circuit" },
  { no:13, question:"Battery Racks earthed?" },
  { no:14, question:"Are FIRE EXTINGUISHERS available in the following work area and clearly marked and accessible IN Systems/UPS Room: CO2(3kg/4.5kg)×2", photoTrigger:"Yes" },
];

// Dummy pre-filled answers for edit mode
const MOCK_Q_ANSWERS: Record<number, { answer: UPSQAnswer; remarks: string }> = {
  1:  { answer:"Yes", remarks:"Dedicated fire-resistant enclosure in place" },
  2:  { answer:"Yes", remarks:"Metal body exhaust fans installed and functional" },
  3:  { answer:"Yes", remarks:"Timer circuit operational — fans alternate every 30 min" },
  4:  { answer:"Yes", remarks:"Rubber mat placed in front of all panels" },
  5:  { answer:"Yes", remarks:"Both normal and emergency lighting available" },
  6:  { answer:"No",  remarks:"No stationery or obsolete items found in UPS room" },
  7:  { answer:"Yes", remarks:"UPS room is dry and maintained in good condition" },
  8:  { answer:"No",  remarks:"No water seepage observed near any electrical panel" },
  9:  { answer:"Yes", remarks:"Earthing DB connected to all equipment bodies" },
  10: { answer:"Yes", remarks:"All panels and switch boards properly covered" },
  11: { answer:"Yes", remarks:"Contact numbers displayed in UPS room" },
  12: { answer:"Yes", remarks:"Dual AC units with timer circuit in server room" },
  13: { answer:"Yes", remarks:"Battery racks earthed and verified" },
  14: { answer:"Yes", remarks:"CO2 extinguishers (3kg × 2) present and accessible" },
};

const makeUPSQItems = (): UPSQItem[] =>
  UPS_Q_INITIAL.map(q => ({
    ...q,
    answer:  MOCK_Q_ANSWERS[q.no]?.answer  ?? "",
    photo:   null,
    remarks: MOCK_Q_ANSWERS[q.no]?.remarks ?? "",
  }));

function UPSQuestionnaireSection({ branchName, onAnswerChange }: {
  branchName: string;
  onAnswerChange?: (no: number, answer: string) => void;
}) {
  const [items, setItems] = useState<UPSQItem[]>(makeUPSQItems());
  const [saved, setSaved] = useState(false);
  const teal = "#0e7490"; const tealBg = "#ecfeff";

  const upd = (no: number, field: keyof UPSQItem, val: string | null) => {
    setItems(prev => prev.map(i => i.no !== no ? i : { ...i, [field]: val }));
    if (field === "answer") onAnswerChange?.(no, val as string ?? "");
  };

  const answered = items.filter(i => i.answer !== "").length;
  const pct = Math.round((answered / items.length) * 100);

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  // Edit mode: photo already captured — show placeholder instead of camera button
  const PhotoSlot = ({ item }: { item: UPSQItem }) => (
    <div style={{ marginTop:10 }}>
      <div style={{ fontSize:11, fontWeight:800, color:"#b45309", background:"#fef3c7", border:"1.5px solid #fcd34d", borderRadius:6, padding:"5px 10px", display:"inline-flex", alignItems:"center", gap:5, marginBottom:8 }}>
        <i className="ri-camera-fill" style={{ fontSize:13 }}/>
        Photo required — answer is &quot;{item.photoTrigger}&quot;
      </div>
      <div style={{ width:120, height:80, borderRadius:10, border:"1.5px solid #e2e8f0", background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6 }}>
        <i className="ri-image-line" style={{ fontSize:22, color:"#94a3b8" }}/>
        <span style={{ fontSize:10, color:"#94a3b8", fontWeight:600 }}>Photo will appear here</span>
      </div>
    </div>
  );

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:tealBg, border:"1px solid #a5f3fc", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:teal, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:teal }}>UPS Questionnaire saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#0e7490,#155e75)", borderRadius:14, padding:"16px 18px", marginBottom:14, boxShadow:"0 4px 12px rgba(14,116,144,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <i className="ri-questionnaire-line" style={{ color:"#fff", fontSize:20 }}/>
            </div>
            <div>
              <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>UPS Questionnaire</div>
              <div style={{ fontSize:11, color:"#a5f3fc", marginTop:2 }}>{branchName} — UPS Room Safety &amp; Compliance Checklist</div>
            </div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:20, fontWeight:900, color:"#fff" }}>{pct}%</div>
            <div style={{ fontSize:10, color:"#a5f3fc" }}>{answered}/{items.length} answered</div>
          </div>
        </div>
        {/* Progress bar */}
        <div style={{ marginTop:12, background:"rgba(255,255,255,0.2)", borderRadius:99, height:6 }}>
          <div style={{ width:`${pct}%`, height:6, borderRadius:99, background:"#a5f3fc", transition:"width 0.4s ease" }}/>
        </div>
      </div>

      {/* Question cards */}
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {items.map(item => {
          const showPhoto = item.photoTrigger && item.answer === item.photoTrigger;
          return (
            <div key={item.no} style={{
              background:"#fff", borderRadius:12,
              border:`1.5px solid ${item.answer !== "" ? "#a5f3fc" : "#e5e7eb"}`,
              padding:"14px 16px",
              boxShadow: item.answer !== "" ? "0 2px 8px rgba(14,116,144,0.08)" : "none",
            }}>
              <div style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
                {/* Number badge */}
                <div style={{ minWidth:28, height:28, borderRadius:8, background: item.answer !== "" ? teal : "#f3f4f6", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                  <span style={{ fontSize:12, fontWeight:900, color: item.answer !== "" ? "#fff" : "#6b7280" }}>{item.no}</span>
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ margin:"0 0 10px", fontSize:13, fontWeight:600, color:"#111827", lineHeight:1.5 }}>{item.question}</p>
                  {/* YES / NO / NA toggle */}
                  <div style={{ display:"flex", gap:8 }}>
                    {(["Yes","No","NA"] as UPSQAnswer[]).map(opt => (
                      <button key={opt} onClick={() => upd(item.no, "answer", item.answer === opt ? "" : opt)}
                        style={{
                          padding:"7px 18px", borderRadius:8, fontSize:12, fontWeight:800, cursor:"pointer", border:"2px solid",
                          borderColor: item.answer === opt ? (opt === "Yes" ? "#16a34a" : opt === "No" ? "#dc2626" : "#9ca3af") : "#e5e7eb",
                          background: item.answer === opt ? (opt === "Yes" ? "#dcfce7" : opt === "No" ? "#fee2e2" : "#f3f4f6") : "#fff",
                          color: item.answer === opt ? (opt === "Yes" ? "#15803d" : opt === "No" ? "#b91c1c" : "#374151") : "#9ca3af",
                        }}>
                        {opt}
                      </button>
                    ))}
                  </div>
                  {/* Conditional photo prompt */}
                  {showPhoto && <PhotoSlot item={item}/>}
                  {/* Remarks */}
                  <div style={{ marginTop:10 }}>
                    <input type="text" value={item.remarks} onChange={e => upd(item.no, "remarks", e.target.value)}
                      placeholder="Remarks (optional)"
                      style={{ width:"100%", border:"1.5px solid #e5e7eb", borderRadius:8, padding:"8px 12px", fontSize:12, color:"#374151", outline:"none", background:"#f9fafb", boxSizing:"border-box" }}/>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginTop:16 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#0e7490,#155e75)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(14,116,144,0.35)" }}>
          <i className="ri-save-line"/>Save Questionnaire
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 6 — Electrical Parameters (multi-panel)
// ═══════════════════════════════════════════════════════════════════════════════
interface ElecRow  { id: string; testPt: string; reading: string; readingAcdb: string; unit: string; bold?: boolean; remarks: string; }
interface ElecGroup { id: string; label: string; rows: ElecRow[]; }
interface ElecPanel { id: string; name: string; groups: ElecGroup[]; }

const makeElecGroups = (): ElecGroup[] => [
  { id: "voltage", label: "VOLTAGE (V)", rows: [
    { id:"rn",  testPt:"R-N",                    reading:"", readingAcdb:"", unit:"V",    remarks:"" },
    { id:"yn",  testPt:"Y-N",                    reading:"", readingAcdb:"", unit:"V",    remarks:"" },
    { id:"bn",  testPt:"B-N",                    reading:"", readingAcdb:"", unit:"V",    remarks:"" },
    { id:"ry",  testPt:"R-Y",                    reading:"", readingAcdb:"", unit:"V",    remarks:"" },
    { id:"yb",  testPt:"Y-B",                    reading:"", readingAcdb:"", unit:"V",    remarks:"" },
    { id:"rb",  testPt:"R-B",                    reading:"", readingAcdb:"", unit:"V",    remarks:"" },
    { id:"ne",  testPt:"N-E",                    reading:"", readingAcdb:"", unit:"V",    remarks:"", bold:true },
  ]},
  { id: "current", label: "CURRENT (A)", rows: [
    { id:"cr",  testPt:"R Phase",                reading:"", readingAcdb:"", unit:"A",    remarks:"" },
    { id:"cy",  testPt:"Y Phase",                reading:"", readingAcdb:"", unit:"A",    remarks:"" },
    { id:"cb",  testPt:"B Phase",                reading:"", readingAcdb:"", unit:"A",    remarks:"" },
    { id:"cn",  testPt:"Neutral",                reading:"", readingAcdb:"", unit:"A",    remarks:"" },
  ]},
  { id: "frequency", label: "FREQUENCY", rows: [
    { id:"hz",  testPt:"Current Freq",           reading:"", readingAcdb:"", unit:"Hz",   remarks:"" },
  ]},
  { id: "pf", label: "POWER FACTOR", rows: [
    { id:"pf",  testPt:"PF",                     reading:"", readingAcdb:"", unit:"",     remarks:"" },
  ]},
  { id: "earthing", label: "EARTHING RESISTANCE", rows: [
    { id:"raw_earth", testPt:"RAW EARTHING RESISTANCE", reading:"", readingAcdb:"", unit:"OHMS", remarks:"" },
    { id:"ups_earth", testPt:"UPS EARTHING RESISTANCE", reading:"", readingAcdb:"", unit:"OHMS", remarks:"" },
  ]},
];

const makePanel = (idx: number): ElecPanel => ({
  id: `panel-${Date.now()}-${idx}`,
  name: "",
  groups: makeElecGroups(),
});

function ElecPanelCard({
  panel, panelIdx, totalPanels,
  onNameChange, onRowChange, onRemove,
}: {
  panel: ElecPanel; panelIdx: number; totalPanels: number;
  onNameChange: (id: string, name: string) => void;
  onRowChange: (panelId: string, gid: string, rid: string, field: "reading" | "readingAcdb" | "remarks", val: string) => void;
  onRemove: (id: string) => void;
}) {
  const green = "#166534"; const greenBg = "#dcfce7"; const greenMid = "#16a34a";

  const inp = (val: string, accent?: string) => ({
    width:"100%", border:`1.5px solid ${val ? (accent ?? green) : "#e5e7eb"}`,
    borderRadius:7, padding:"6px 8px", fontSize:12, fontWeight:700,
    color:"#111827", outline:"none",
    background: val ? (accent ? "#eff6ff" : "#f0fdf4") : "#fff",
    boxSizing:"border-box" as const, transition:"all 0.15s",
  });

  return (
    <div style={{ background:"#fff", borderRadius:14, border:"1px solid #e5e7eb", overflow:"hidden", boxShadow:"0 2px 8px rgba(0,0,0,0.07)", marginBottom:16 }}>
      {/* Panel header */}
      <div style={{ background:"#f0fdf4", borderBottom:"2px solid #bbf7d0", padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
        <span style={{ fontSize:13, fontWeight:900, color:green, background:greenBg, borderRadius:8, padding:"4px 12px", flexShrink:0, border:"1px solid #86efac" }}>
          Panel {panelIdx + 1}
        </span>
        <input
          value={panel.name}
          onChange={e => onNameChange(panel.id, e.target.value)}
          placeholder="Enter panel name / location"
          style={{ flex:1, border:"1.5px solid #d1fae5", borderRadius:9, padding:"8px 12px", fontSize:13, color:"#111827", outline:"none", background:"#fff", fontWeight:600 }}
        />
        {totalPanels > 1 && (
          <button onClick={() => onRemove(panel.id)}
            style={{ fontSize:12, fontWeight:700, color:"#dc2626", background:"#fef2f2", border:"1px solid #fecaca", borderRadius:7, padding:"6px 12px", cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", gap:4 }}>
            <i className="ri-delete-bin-line"/>Remove
          </button>
        )}
      </div>
      {/* Column headers */}
      <div style={{ display:"grid", gridTemplateColumns:"1.3fr 1.4fr 1.4fr 1.6fr", background:"#f9fafb", borderBottom:"2px solid #e5e7eb" }}>
        {["Test Point","Reading at Panel / Meter","Reading at ACDB","Observations / Remarks"].map(h => (
          <div key={h} style={{ padding:"8px 10px", fontSize:9.5, fontWeight:800, color:greenMid, letterSpacing:"0.05em", textTransform:"uppercase", lineHeight:1.3 }}>{h}</div>
        ))}
      </div>
      {/* Groups & rows */}
      {panel.groups.map((group, gi) => (
        <div key={group.id}>
          <div style={{ background:"#f0fdf4", borderTop: gi > 0 ? "2px solid #d1fae5" : "none", padding:"6px 12px", display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:3, height:14, borderRadius:99, background:green, flexShrink:0 }}/>
            <span style={{ fontSize:11, fontWeight:900, color:green, letterSpacing:"0.05em" }}>{group.label}</span>
          </div>
          {group.rows.map(row => {
            const isPF = row.id === "pf";
            const isEarth = group.id === "earthing";
            return (
              <div key={row.id}
                style={{ display:"grid", gridTemplateColumns:"1.3fr 1.4fr 1.4fr 1.6fr", borderTop:"1px solid #f3f4f6" }}
                onMouseEnter={e => (e.currentTarget.style.background = "#fafffe")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ padding:"9px 10px", fontSize:12, color:"#374151", display:"flex", alignItems:"center", fontWeight: row.bold ? 800 : 500 }}>{row.testPt}</div>
                <div style={{ padding:"5px 8px", display:"flex", alignItems:"center", gap:5 }}>
                  {isPF ? (
                    <div style={{ width:"100%" }}>
                      <input type="number" min="0" max="1" step="0.01" value={row.reading}
                        onChange={e => onRowChange(panel.id, group.id, row.id, "reading", e.target.value)}
                        placeholder="0.00" style={{ ...inp(row.reading), width:"100%" }}/>
                      <div style={{ fontSize:9, color:"#dc2626", marginTop:2, lineHeight:1.3 }}>0.00 – 1.00 · 2 decimal digits</div>
                    </div>
                  ) : (
                    <>
                      <input type="number" value={row.reading}
                        onChange={e => onRowChange(panel.id, group.id, row.id, "reading", e.target.value)}
                        placeholder={`${row.testPt} Panel`} style={inp(row.reading)}/>
                      {row.unit && <span style={{ fontSize:11, fontWeight:700, color:"#6b7280", flexShrink:0 }}>{row.unit}</span>}
                    </>
                  )}
                </div>
                <div style={{ padding:"5px 8px", display:"flex", alignItems:"center", gap:5, background:"#f8faff" }}>
                  {isPF ? (
                    <input type="number" min="0" max="1" step="0.01" value={row.readingAcdb}
                      onChange={e => onRowChange(panel.id, group.id, row.id, "readingAcdb", e.target.value)}
                      placeholder="0.00" style={inp(row.readingAcdb, "#2563eb")}/>
                  ) : (
                    <>
                      <input type="number" value={row.readingAcdb}
                        onChange={e => onRowChange(panel.id, group.id, row.id, "readingAcdb", e.target.value)}
                        placeholder={`${row.testPt} ACDB`} style={inp(row.readingAcdb, "#2563eb")}/>
                      {row.unit && !isEarth && <span style={{ fontSize:11, fontWeight:700, color:"#6b7280", flexShrink:0 }}>{row.unit}</span>}
                      {isEarth && <span style={{ fontSize:11, fontWeight:700, color:"#6b7280", flexShrink:0 }}>OHMS</span>}
                    </>
                  )}
                </div>
                <div style={{ padding:"5px 8px", display:"flex", alignItems:"center" }}>
                  <input type="text" value={row.remarks}
                    onChange={e => onRowChange(panel.id, group.id, row.id, "remarks", e.target.value)}
                    placeholder={`${row.testPt} remarks`}
                    style={{ width:"100%", border:"1.5px solid #e5e7eb", borderRadius:7, padding:"6px 8px", fontSize:11, color:"#6b7280", outline:"none", background:"#fff", boxSizing:"border-box" }}/>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ── Edit-mode mock electrical panel data ─────────────────────────────────────
const patchGroups = (vals: Record<string, { reading: string; readingAcdb: string; remarks?: string }>): ElecGroup[] =>
  makeElecGroups().map(g => ({
    ...g,
    rows: g.rows.map(r => ({
      ...r,
      reading:     vals[r.id]?.reading     ?? r.reading,
      readingAcdb: vals[r.id]?.readingAcdb ?? r.readingAcdb,
      remarks:     vals[r.id]?.remarks     ?? r.remarks,
    })),
  }));

const MOCK_ELEC_PANELS: ElecPanel[] = [
  {
    id: "ep1", name: "Main LT Panel",
    groups: patchGroups({
      rn:        { reading:"231", readingAcdb:"230", remarks:"" },
      yn:        { reading:"229", readingAcdb:"228", remarks:"" },
      bn:        { reading:"232", readingAcdb:"231", remarks:"" },
      ry:        { reading:"400", readingAcdb:"399", remarks:"" },
      yb:        { reading:"398", readingAcdb:"397", remarks:"" },
      rb:        { reading:"401", readingAcdb:"400", remarks:"" },
      ne:        { reading:"1.2", readingAcdb:"1.1", remarks:"Within acceptable limit" },
      cr:        { reading:"42",  readingAcdb:"41",  remarks:"" },
      cy:        { reading:"38",  readingAcdb:"38",  remarks:"" },
      cb:        { reading:"40",  readingAcdb:"39",  remarks:"" },
      cn:        { reading:"4",   readingAcdb:"4",   remarks:"Low neutral — OK" },
      hz:        { reading:"50",  readingAcdb:"50",  remarks:"" },
      pf:        { reading:"0.92",readingAcdb:"0.91",remarks:"" },
      raw_earth: { reading:"2.1", readingAcdb:"2.1", remarks:"" },
      ups_earth: { reading:"1.8", readingAcdb:"1.8", remarks:"" },
    }),
  },
  {
    id: "ep2", name: "ACDB Panel",
    groups: patchGroups({
      rn:        { reading:"230", readingAcdb:"229", remarks:"" },
      yn:        { reading:"228", readingAcdb:"227", remarks:"" },
      bn:        { reading:"231", readingAcdb:"230", remarks:"" },
      ry:        { reading:"398", readingAcdb:"397", remarks:"" },
      yb:        { reading:"396", readingAcdb:"395", remarks:"" },
      rb:        { reading:"399", readingAcdb:"398", remarks:"" },
      ne:        { reading:"0.9", readingAcdb:"0.9", remarks:"" },
      cr:        { reading:"18",  readingAcdb:"17",  remarks:"" },
      cy:        { reading:"16",  readingAcdb:"16",  remarks:"" },
      cb:        { reading:"17",  readingAcdb:"17",  remarks:"" },
      cn:        { reading:"2",   readingAcdb:"2",   remarks:"" },
      hz:        { reading:"50",  readingAcdb:"50",  remarks:"" },
      pf:        { reading:"0.90",readingAcdb:"0.90",remarks:"" },
      raw_earth: { reading:"2.3", readingAcdb:"2.3", remarks:"" },
      ups_earth: { reading:"1.9", readingAcdb:"1.9", remarks:"" },
    }),
  },
];

// ────────────────────────────────────────────────────────────────────────────────
function ElectricalParametersSection({ branchName }: { branchName: string }) {
  const [panels, setPanels] = useState<ElecPanel[]>(MOCK_ELEC_PANELS);
  const [saved, setSaved]   = useState(false);

  const green = "#166534"; const greenMid = "#16a34a"; const greenBg = "#dcfce7";

  const addPanel    = () => setPanels(ps => [...ps, makePanel(ps.length)]);
  const removePanel = (id: string) => setPanels(ps => ps.filter(p => p.id !== id));

  const onNameChange = (pid: string, name: string) =>
    setPanels(ps => ps.map(p => p.id !== pid ? p : { ...p, name }));

  const onRowChange = (pid: string, gid: string, rid: string, field: "reading" | "readingAcdb" | "remarks", val: string) =>
    setPanels(ps => ps.map(p => p.id !== pid ? p : {
      ...p,
      groups: p.groups.map(g => g.id !== gid ? g : {
        ...g,
        rows: g.rows.map(r => r.id !== rid ? r : {
          ...r,
          [field]: val,
          // Auto-mirror ACDB from Panel reading; user can then override ACDB independently
          ...(field === "reading" ? { readingAcdb: val } : {}),
        }),
      }),
    }));

  const totalRows   = panels.reduce((s, p) => s + p.groups.reduce((gs, g) => gs + g.rows.length, 0), 0);
  const filledRows  = panels.reduce((s, p) => s + p.groups.reduce((gs, g) => gs + g.rows.filter(r => r.reading.trim()).length, 0), 0);

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:greenMid, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:green }}>Electrical Parameters saved successfully</span>
        </div>
      )}

      {/* Page header card */}
      <div style={{ background:`linear-gradient(135deg,${green},#14532d)`, borderRadius:14, padding:"16px 18px", marginBottom:16, display:"flex", alignItems:"center", justifyContent:"space-between", boxShadow:"0 4px 12px rgba(22,101,52,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-plug-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName}</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.7)", marginTop:2 }}>Recorded at site — voltage, current, PF &amp; earthing</div>
          </div>
        </div>
        <div style={{ background:"rgba(255,255,255,0.18)", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:700, color:"#fff" }}>
          {panels.length} Panel{panels.length > 1 ? "s" : ""}
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ background:"#fff", borderRadius:10, border:"1px solid #e5e7eb", padding:"12px 16px", marginBottom:16, boxShadow:"0 1px 3px rgba(0,0,0,0.04)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
          <span style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.05em" }}>Readings Entered</span>
          <span style={{ fontSize:13, fontWeight:800, color:greenMid }}>{filledRows} / {totalRows}</span>
        </div>
        <div style={{ height:5, background:"#f3f4f6", borderRadius:99, overflow:"hidden" }}>
          <div style={{ height:"100%", width:`${totalRows ? (filledRows/totalRows)*100 : 0}%`, background:`linear-gradient(90deg,${greenMid},#4ade80)`, borderRadius:99, transition:"width 0.3s ease" }}/>
        </div>
      </div>

      {/* Panel cards */}
      {panels.map((panel, idx) => (
        <ElecPanelCard
          key={panel.id}
          panel={panel}
          panelIdx={idx}
          totalPanels={panels.length}
          onNameChange={onNameChange}
          onRowChange={onRowChange}
          onRemove={removePanel}
        />
      ))}

      {/* Add Panel — removed in Edit mode */}

      {/* Save button */}
      <div style={{ display:"flex", justifyContent:"flex-end" }}>
        <button
          onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:`linear-gradient(135deg,${green},#14532d)`, color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(22,101,52,0.35)" }}>
          <i className="ri-save-line"/>Save Electrical Parameters
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 7 — Electrical Distribution Data for SLD (MDB Busbar)
// ═══════════════════════════════════════════════════════════════════════════════
interface SLDRepeatRow { id: string; amp: string; pole: string; nos: string; }
const newSLDRow = (): SLDRepeatRow => ({ id: uid(), amp: "", pole: "1", nos: "" });

interface ElecSLDPanel {
  id: string; name: string;
  supply: "3-phase" | "1-phase" | "";
  distributionType: "MDB" | "VDB" | "DIRECT" | "";
  busbar: "Yes" | "No" | "";
  pfController: "APFC" | "FIXED CAPACITOR" | "NONE" | "";
  incomerSqmm: string; incomerCore: string;
  distCableSqmm: string; distCableCore: string;
  cutoutA: string; cutoutNos: string;
  rccbElcbA: string;
  apfcVar: string;
  cosA: string;
  mainMccbA: string; mainMccbPole: string;
  mainLightingDbA: string; mainLightingDbPole: string;
  mainAcdbA: string; mainAcdbPole: string;
  acdbRows: SLDRepeatRow[];
  ldbRows: SLDRepeatRow[];
  photos: (string | null)[];
}

const newElecSLDPanel = (idx: number): ElecSLDPanel => ({
  id: uid(), name: idx === 0 ? "Default Panel 1" : `Panel ${idx + 1}`,
  supply: "", distributionType: "", busbar: "", pfController: "",
  incomerSqmm: "", incomerCore: "", distCableSqmm: "", distCableCore: "",
  cutoutA: "", cutoutNos: "", rccbElcbA: "", apfcVar: "", cosA: "",
  mainMccbA: "", mainMccbPole: "",
  mainLightingDbA: "", mainLightingDbPole: "",
  mainAcdbA: "", mainAcdbPole: "",
  acdbRows: [newSLDRow()], ldbRows: [newSLDRow()],
  photos: [null],
});

function ElecSLDPanelCard({
  panel, panelIdx, totalPanels, green, greenMid,
  onChange, onRemove,
}: {
  panel: ElecSLDPanel; panelIdx: number; totalPanels: number;
  green: string; greenMid: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (id: string, field: keyof ElecSLDPanel, val: any) => void;
  onRemove: (id: string) => void;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const upd = (field: keyof ElecSLDPanel, val: any) => onChange(panel.id, field, val);

  const greenBg = "#dcfce7";

  /* ── Shared input style ── */
  const fi = (w?: number | string) => ({
    border:"1.5px solid #d1fae5", borderRadius:8, padding:"9px 11px",
    fontSize:13, fontWeight:700, color:"#111827", outline:"none",
    background:"#fff", width: w ?? "100%", boxSizing:"border-box" as const,
  });

  /* ── Repeatable rows (ACDB / LDB) ── */
  const RepeatRows = ({ label, rows, field }: {
    label: string; rows: SLDRepeatRow[]; field: "acdbRows" | "ldbRows";
  }) => {
    const addRow    = () => upd(field, [...rows, newSLDRow()]);
    const removeRow = (rid: string) => upd(field, rows.filter(r => r.id !== rid));
    const updRow    = (rid: string, f: keyof SLDRepeatRow, v: string) =>
      upd(field, rows.map(r => r.id !== rid ? r : { ...r, [f]: v }));
    return (
      <div>
        <label style={{ fontSize:12, fontWeight:900, color:green, textTransform:"uppercase", letterSpacing:"0.04em", display:"block", marginBottom:8 }}>{label}</label>
        {rows.map(row => (
          <div key={row.id} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8, flexWrap:"wrap" }}>
            <input type="number" value={row.amp} onChange={e => updRow(row.id,"amp",e.target.value)}
              placeholder="Amp" style={{ ...fi(72) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>A</span>
            <input type="number" value={row.pole} onChange={e => updRow(row.id,"pole",e.target.value)}
              placeholder="1" style={{ ...fi(56) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>POLE ×</span>
            <input type="number" value={row.nos} onChange={e => updRow(row.id,"nos",e.target.value)}
              placeholder="NOS" style={{ ...fi(60) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>NOS</span>
            {rows.length > 1 && (
              <button onClick={() => removeRow(row.id)}
                style={{ border:"none", background:"transparent", color:"#ef4444", cursor:"pointer", fontSize:18, padding:0, lineHeight:1 }}>
                <i className="ri-close-circle-line"/>
              </button>
            )}
          </div>
        ))}
      </div>
    );
  };

  /* ── Photo slots — edit mode: show placeholder ── */
  const PhotoSlot2 = ({ idx }: { idx: number }) => (
    <div style={{ width:110, height:75, borderRadius:9, border:"1.5px solid #e2e8f0", background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4 }}>
      <i className="ri-image-line" style={{ fontSize:20, color:"#94a3b8" }}/>
      <span style={{ fontSize:10, color:"#94a3b8", fontWeight:600 }}>Photo {idx+1}</span>
    </div>
  );

  /* ── Helpers ── */
  const Row2 = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div style={{ display:"flex", alignItems:"flex-start", gap:10, paddingBottom:12, borderBottom:"1px solid #f0fdf4" }}>
      <span style={{ fontSize:12, fontWeight:900, color:green, minWidth:160, paddingTop:10 }}>{label}</span>
      <div style={{ flex:1 }}>{children}</div>
    </div>
  );

  const AmPole = (
    aVal: string, aChange: (v:string)=>void, aLabel: string,
    pVal: string, pChange: (v:string)=>void,
  ) => (
    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
      <input type="number" value={aVal} onChange={e=>aChange(e.target.value)} placeholder="—" style={{ ...fi(80) }}/>
      <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>{aLabel}</span>
      <input type="number" value={pVal} onChange={e=>pChange(e.target.value)} placeholder="—" style={{ ...fi(56) }}/>
      <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>POLE</span>
    </div>
  );

  return (
    <div style={{ background:"#fff", borderRadius:14, border:"1.5px solid #bbf7d0", overflow:"hidden", boxShadow:"0 2px 8px rgba(22,101,52,0.08)", marginBottom:16 }}>

      {/* Card header */}
      <div style={{ background:"#f0fdf4", borderBottom:"2px solid #bbf7d0", padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
        <span style={{ fontSize:13, fontWeight:900, color:green, background:greenBg, borderRadius:8, padding:"4px 12px", flexShrink:0, border:"1px solid #86efac" }}>
          Panel {panelIdx + 1}
        </span>
        <input value={panel.name} onChange={e => upd("name", e.target.value)}
          placeholder="Panel name"
          style={{ flex:1, border:"1.5px solid #d1fae5", borderRadius:9, padding:"8px 12px", fontSize:13, color:"#111827", outline:"none", background:"#fff", fontWeight:700 }}/>
        {totalPanels > 1 && (
          <button onClick={() => onRemove(panel.id)}
            style={{ fontSize:12, fontWeight:700, color:"#dc2626", background:"#fef2f2", border:"1px solid #fecaca", borderRadius:7, padding:"6px 12px", cursor:"pointer", display:"flex", alignItems:"center", gap:4 }}>
            <i className="ri-delete-bin-line"/>Remove
          </button>
        )}
      </div>

      <div style={{ padding:"16px", display:"flex", flexDirection:"column", gap:12 }}>

        {/* Supply & Distribution Type */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label style={LBL}>Supply</label>
            <select value={panel.supply} onChange={e => upd("supply", e.target.value)} style={INP}>
              <option value="">— Select —</option>
              <option value="3-phase">3-Phase</option>
              <option value="1-phase">1-Phase</option>
            </select>
          </div>
          <div>
            <label style={LBL}>Distribution Type</label>
            <select value={panel.distributionType} onChange={e => upd("distributionType", e.target.value)} style={INP}>
              <option value="">— Select —</option>
              <option>MDB</option>
              <option>VDB</option>
              <option>DIRECT</option>
            </select>
          </div>
        </div>

        {/* Bus-Bar & PF Controller */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <div>
            <label style={LBL}>Bus-Bar</label>
            <div style={{ display:"flex", gap:8 }}>
              {(["Yes","No"] as const).map(opt => (
                <button key={opt} onClick={() => upd("busbar", panel.busbar === opt ? "" : opt)}
                  style={{ flex:1, padding:"9px", borderRadius:8, fontSize:12, fontWeight:800, cursor:"pointer", border:"2px solid",
                    borderColor: panel.busbar === opt ? (opt==="Yes" ? "#16a34a" : "#dc2626") : "#e5e7eb",
                    background: panel.busbar === opt ? (opt==="Yes" ? "#dcfce7" : "#fee2e2") : "#fff",
                    color: panel.busbar === opt ? (opt==="Yes" ? "#15803d" : "#b91c1c") : "#9ca3af" }}>
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label style={LBL}>PF Controller</label>
            <select value={panel.pfController} onChange={e => upd("pfController", e.target.value)} style={INP}>
              <option value="">— Select —</option>
              <option>APFC</option>
              <option>FIXED CAPACITOR</option>
              <option>NONE</option>
            </select>
          </div>
        </div>

        <div style={{ height:1, background:"#f0fdf4" }}/>

        {/* Incomer Cable Size */}
        <div>
          <label style={LBL}>Incomer Cable Size</label>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <input type="number" value={panel.incomerSqmm} onChange={e=>upd("incomerSqmm",e.target.value)} placeholder="—" style={{ ...fi(90) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>SqMM</span>
            <input type="number" value={panel.incomerCore} onChange={e=>upd("incomerCore",e.target.value)} placeholder="—" style={{ ...fi(70) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>core</span>
          </div>
        </div>

        {/* Distribution Cable Size */}
        <div>
          <label style={LBL}>Distribution Cable Size</label>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <input type="number" value={panel.distCableSqmm} onChange={e=>upd("distCableSqmm",e.target.value)} placeholder="—" style={{ ...fi(90) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>SqMM</span>
            <input type="number" value={panel.distCableCore} onChange={e=>upd("distCableCore",e.target.value)} placeholder="—" style={{ ...fi(70) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>core</span>
          </div>
        </div>

        {/* Cutout */}
        <div>
          <label style={LBL}>Cutout</label>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <input type="number" value={panel.cutoutA} onChange={e=>upd("cutoutA",e.target.value)} placeholder="—" style={{ ...fi(80) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>A ×</span>
            <input type="number" value={panel.cutoutNos} onChange={e=>upd("cutoutNos",e.target.value)} placeholder="—" style={{ ...fi(70) }}/>
            <span style={{ fontSize:12, fontWeight:700, color:"#6b7280" }}>NOS</span>
          </div>
        </div>

        {/* RCCB/ELCB, APFC, COS */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
          <div>
            <label style={LBL}>RCCB / ELCB</label>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <input type="number" value={panel.rccbElcbA} onChange={e=>upd("rccbElcbA",e.target.value)} placeholder="—" style={{ ...fi() }}/>
              <span style={{ fontSize:12, fontWeight:700, color:"#6b7280", flexShrink:0 }}>A</span>
            </div>
          </div>
          <div>
            <label style={LBL}>APFC</label>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <input type="number" value={panel.apfcVar} onChange={e=>upd("apfcVar",e.target.value)} placeholder="—" style={{ ...fi() }}/>
              <span style={{ fontSize:12, fontWeight:700, color:"#6b7280", flexShrink:0 }}>VAR</span>
            </div>
          </div>
          <div>
            <label style={LBL}>COS</label>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <input type="number" value={panel.cosA} onChange={e=>upd("cosA",e.target.value)} placeholder="—" style={{ ...fi() }}/>
              <span style={{ fontSize:12, fontWeight:700, color:"#6b7280", flexShrink:0 }}>A</span>
            </div>
          </div>
        </div>

        <div style={{ height:1, background:"#f0fdf4" }}/>

        {/* Main MCCB */}
        <div>
          <label style={LBL}>Main MCCB</label>
          {AmPole(panel.mainMccbA, v=>upd("mainMccbA",v), "A", panel.mainMccbPole, v=>upd("mainMccbPole",v))}
        </div>

        {/* Main Lighting DB */}
        <div>
          <label style={LBL}>Main Lighting DB</label>
          {AmPole(panel.mainLightingDbA, v=>upd("mainLightingDbA",v), "A", panel.mainLightingDbPole, v=>upd("mainLightingDbPole",v))}
        </div>

        {/* Main ACDB */}
        <div>
          <label style={LBL}>Main ACDB</label>
          {AmPole(panel.mainAcdbA, v=>upd("mainAcdbA",v), "A", panel.mainAcdbPole, v=>upd("mainAcdbPole",v))}
        </div>

        <div style={{ height:1, background:"#f0fdf4" }}/>

        {/* Repeatable ACDB rows */}
        <RepeatRows label="ACDB" rows={panel.acdbRows} field="acdbRows"/>

        {/* Repeatable LDB rows */}
        <RepeatRows label="LDB" rows={panel.ldbRows} field="ldbRows"/>

        <div style={{ height:1, background:"#f0fdf4" }}/>

        {/* Panel photos — max 2, start with 1 */}
        <div>
          <label style={{ ...LBL, display:"flex", alignItems:"center", gap:6, marginBottom:10 }}>
            <i className="ri-camera-fill" style={{ color:green, fontSize:14 }}/>Panel Photos (max 2)
          </label>
          <div style={{ display:"flex", gap:10, alignItems:"flex-end", flexWrap:"wrap" }}>
            <PhotoSlot2 idx={0}/>
            <PhotoSlot2 idx={1}/>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Edit-mode mock SLD panel data ────────────────────────────────────────────
const MOCK_ELEC_SLD_PANELS: ElecSLDPanel[] = [
  {
    id: "sldp1", name: "Main Distribution Board (MDB)",
    supply: "3-phase", distributionType: "MDB", busbar: "Yes", pfController: "APFC",
    incomerSqmm: "240", incomerCore: "4",
    distCableSqmm: "95",  distCableCore: "4",
    cutoutA: "400", cutoutNos: "1",
    rccbElcbA: "400", apfcVar: "25000", cosA: "63",
    mainMccbA: "400", mainMccbPole: "4",
    mainLightingDbA: "100", mainLightingDbPole: "4",
    mainAcdbA: "63",  mainAcdbPole: "4",
    acdbRows: [
      { id:"ar1", amp:"32", pole:"1", nos:"4" },
      { id:"ar2", amp:"16", pole:"1", nos:"2" },
    ],
    ldbRows: [
      { id:"lr1", amp:"16", pole:"1", nos:"8" },
      { id:"lr2", amp:"10", pole:"1", nos:"4" },
    ],
    photos: [null],
  },
];

function ElecSLDSection({ branchName }: { branchName: string }) {
  const [panels, setPanels] = useState<ElecSLDPanel[]>(MOCK_ELEC_SLD_PANELS);
  const [earthingAl, setEarthingAl] = useState(false);
  const [earthingCu, setEarthingCu] = useState(true);
  const [earthingGi, setEarthingGi] = useState(true);
  const [noOfEarthing, setNoOfEarthing] = useState("3");
  const [saved, setSaved] = useState(false);
  const green = "#166534"; const greenMid = "#16a34a"; const greenBg = "#dcfce7";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onChange = (id: string, field: keyof ElecSLDPanel, val: any) =>
    setPanels(ps => ps.map(p => p.id !== id ? p : { ...p, [field]: val }));
  const addPanel    = () => setPanels(ps => [...ps, newElecSLDPanel(ps.length)]);
  const removePanel = (id: string) => setPanels(ps => ps.filter(p => p.id !== id));
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:greenMid, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:green }}>Electrical SLD Data saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:`linear-gradient(135deg,${green},#14532d)`, borderRadius:14, padding:"16px 18px", marginBottom:12, boxShadow:"0 4px 12px rgba(22,101,52,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <i className="ri-node-tree" style={{ color:"#fff", fontSize:20 }}/>
            </div>
            <div>
              <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>Electrical Distribution Data for SLD</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.7)", marginTop:2 }}>{branchName} — MDB Busbar</div>
            </div>
          </div>
          <div style={{ background:"rgba(255,255,255,0.18)", borderRadius:20, padding:"4px 14px", fontSize:12, fontWeight:700, color:"#fff" }}>Step 7</div>
        </div>
      </div>

      {/* Note */}
      <div style={{ background:"#fefce8", border:"1.5px solid #fde68a", borderRadius:10, padding:"10px 14px", marginBottom:14, display:"flex", alignItems:"flex-start", gap:8 }}>
        <i className="ri-information-line" style={{ color:"#d97706", fontSize:15, flexShrink:0, marginTop:1 }}/>
        <span style={{ fontSize:12, color:"#92400e", fontWeight:600 }}>Anything not filled to be considered not installed and left vacant in SLD.</span>
      </div>

      {/* Panel cards */}
      {panels.map((p, idx) => (
        <ElecSLDPanelCard key={p.id} panel={p} panelIdx={idx} totalPanels={panels.length}
          green={green} greenMid={greenMid} onChange={onChange} onRemove={removePanel}/>
      ))}

      {/* Add Panel — removed in Edit mode */}

      {/* Global Earthing Section */}
      <div style={{ background:"#fff", borderRadius:14, border:"1.5px solid #bbf7d0", padding:"16px", marginBottom:16, boxShadow:"0 2px 8px rgba(22,101,52,0.08)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <div style={{ width:3, height:16, borderRadius:99, background:green }}/>
          <span style={{ fontSize:13, fontWeight:900, color:green, textTransform:"uppercase", letterSpacing:"0.04em" }}>Earthing</span>
        </div>

        {/* Earthing Type checkboxes */}
        <div style={{ marginBottom:14 }}>
          <label style={LBL}>Earthing Type <span style={{ fontWeight:500, color:"#9ca3af" }}>(select all that apply)</span></label>
          <div style={{ display:"flex", gap:12, flexWrap:"wrap", marginTop:8 }}>
            {([
              { label:"Al (Aluminium)", val:earthingAl, set:setEarthingAl },
              { label:"Cu (Copper)",    val:earthingCu, set:setEarthingCu },
              { label:"GI (Galvanised Iron)", val:earthingGi, set:setEarthingGi },
            ]).map(({ label, val, set }) => (
              <label key={label} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", background: val ? greenBg : "#f9fafb", border:`2px solid ${val ? greenMid : "#e5e7eb"}`, borderRadius:9, padding:"8px 14px" }}>
                <input type="checkbox" checked={val} onChange={() => set(!val)} style={{ width:16, height:16, accentColor:green, cursor:"pointer" }}/>
                <span style={{ fontSize:13, fontWeight:700, color: val ? green : "#6b7280" }}>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* No. of Earthing */}
        <div>
          <label style={LBL}>No. of Earthing</label>
          <select value={noOfEarthing} onChange={e => setNoOfEarthing(e.target.value)} style={{ ...INP, maxWidth:160 }}>
            <option value="">— Select —</option>
            {Array.from({length:50},(_,i)=>i+1).map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:20 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:`linear-gradient(135deg,${green},#14532d)`, color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(22,101,52,0.35)" }}>
          <i className="ri-save-line"/>Save SLD Data
        </button>
      </div>

      {/* ── DB Schema Panel ─────────────────────────────────────────────────── */}
      {(() => {
        const [schemaOpen, setSchemaOpen] = useState(false);
        const schema = `-- ═══════════════════════════════════════════════════════════════════════
-- ELECTRICAL DISTRIBUTION DATA FOR SLD (MDB BUSBAR)
-- PostgreSQL Schema  —  Step 7 of the Audit Form
-- ═══════════════════════════════════════════════════════════════════════

-- ENUMs
CREATE TYPE elec_sld_supply        AS ENUM ('3-phase', '1-phase');
CREATE TYPE elec_sld_dist_type     AS ENUM ('MDB', 'VDB', 'DIRECT');
CREATE TYPE elec_sld_pf_controller AS ENUM ('APFC', 'FIXED_CAPACITOR', 'NONE');
CREATE TYPE elec_sld_row_type      AS ENUM ('acdb', 'ldb');

-- ─────────────────────────────────────────────────────────────────────
-- TABLE: elec_sld_panels
-- One row per panel per audit.  "Default Panel 1" is index 0.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE elec_sld_panels (
  id                     UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id               UUID                    NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
  branch_unique_id       VARCHAR(64)             NOT NULL,         -- denormalized for offline sync
  panel_index            SMALLINT                NOT NULL DEFAULT 0,
  panel_name             VARCHAR(128)            NOT NULL DEFAULT 'Default Panel 1',

  -- Supply & distribution
  supply                 elec_sld_supply,
  distribution_type      elec_sld_dist_type,
  busbar                 BOOLEAN,
  pf_controller          elec_sld_pf_controller,

  -- Cable sizes
  incomer_sqmm           NUMERIC(8,2),
  incomer_core           SMALLINT,
  dist_cable_sqmm        NUMERIC(8,2),
  dist_cable_core        SMALLINT,

  -- Protection
  cutout_a               NUMERIC(8,2),
  cutout_nos             SMALLINT,
  rccb_elcb_a            NUMERIC(8,2),
  apfc_var               NUMERIC(10,2),
  cos_a                  NUMERIC(8,2),

  -- Main breakers
  main_mccb_a            NUMERIC(8,2),
  main_mccb_pole         SMALLINT,
  main_lighting_db_a     NUMERIC(8,2),
  main_lighting_db_pole  SMALLINT,
  main_acdb_a            NUMERIC(8,2),
  main_acdb_pole         SMALLINT,

  -- Audit
  created_at             TIMESTAMPTZ             NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ             NOT NULL DEFAULT now(),
  deleted_at             TIMESTAMPTZ,

  CONSTRAINT uq_elec_sld_panel UNIQUE (audit_id, panel_index)
);

CREATE INDEX idx_elec_sld_panels_audit  ON elec_sld_panels(audit_id);
CREATE INDEX idx_elec_sld_panels_branch ON elec_sld_panels(branch_unique_id);
CREATE INDEX idx_elec_sld_panels_del    ON elec_sld_panels(deleted_at) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_elec_sld_panels_updated_at
  BEFORE UPDATE ON elec_sld_panels
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─────────────────────────────────────────────────────────────────────
-- TABLE: elec_sld_repeat_rows
-- Repeatable ACDB and LDB MCB entries per panel.
-- pole defaults to 1 at the application layer.
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE elec_sld_repeat_rows (
  id          UUID               PRIMARY KEY DEFAULT gen_random_uuid(),
  panel_id    UUID               NOT NULL REFERENCES elec_sld_panels(id) ON DELETE CASCADE,
  row_type    elec_sld_row_type  NOT NULL,    -- 'acdb' or 'ldb'
  amp         NUMERIC(8,2),
  pole        SMALLINT           NOT NULL DEFAULT 1,  -- default 1 if left blank
  nos         SMALLINT,
  sort_order  SMALLINT           NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ        NOT NULL DEFAULT now()
);

CREATE INDEX idx_elec_sld_rows_panel ON elec_sld_repeat_rows(panel_id);
CREATE INDEX idx_elec_sld_rows_type  ON elec_sld_repeat_rows(panel_id, row_type);

-- ─────────────────────────────────────────────────────────────────────
-- TABLE: elec_sld_photos
-- Panel photos — max 2 per panel (sort_order 0 or 1).
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE elec_sld_photos (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  panel_id    UUID        NOT NULL REFERENCES elec_sld_panels(id) ON DELETE CASCADE,
  object_key  TEXT        NOT NULL,   -- S3/MinIO: audits/{audit_id}/elec-sld/{panel_id}/panel_{sort_order}.jpg
  sort_order  SMALLINT    NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_elec_sld_photo   UNIQUE (panel_id, sort_order),
  CONSTRAINT chk_elec_sld_photos CHECK (sort_order BETWEEN 0 AND 1)  -- max 2 photos
);

CREATE INDEX idx_elec_sld_photos_panel ON elec_sld_photos(panel_id);

-- ─────────────────────────────────────────────────────────────────────
-- TABLE: elec_sld_earthing
-- Global earthing data — one row per audit (not per panel).
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE elec_sld_earthing (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id         UUID        NOT NULL UNIQUE REFERENCES audits(id) ON DELETE CASCADE,
  branch_unique_id VARCHAR(64) NOT NULL,
  earthing_al      BOOLEAN     NOT NULL DEFAULT false,
  earthing_cu      BOOLEAN     NOT NULL DEFAULT false,
  earthing_gi      BOOLEAN     NOT NULL DEFAULT false,
  no_of_earthing   SMALLINT    CHECK (no_of_earthing BETWEEN 1 AND 50),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_elec_sld_earthing_branch ON elec_sld_earthing(branch_unique_id);

CREATE TRIGGER trg_elec_sld_earthing_updated_at
  BEFORE UPDATE ON elec_sld_earthing
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ═══════════════════════════════════════════════════════════════════════
-- PRISMA SCHEMA  (schema.prisma)
-- ═══════════════════════════════════════════════════════════════════════

enum ElecSldSupply       { three_phase @map("3-phase")  one_phase @map("1-phase") }
enum ElecSldDistType     { MDB  VDB  DIRECT }
enum ElecSldPfController { APFC  FIXED_CAPACITOR  NONE }
enum ElecSldRowType      { acdb  ldb }

model ElecSldPanel {
  id                  String               @id @default(uuid())
  auditId             String               @map("audit_id")
  branchUniqueId      String               @map("branch_unique_id")  @db.VarChar(64)
  panelIndex          Int                  @default(0)               @map("panel_index")  @db.SmallInt
  panelName           String               @default("Default Panel 1") @map("panel_name") @db.VarChar(128)
  supply              ElecSldSupply?
  distributionType    ElecSldDistType?     @map("distribution_type")
  busbar              Boolean?
  pfController        ElecSldPfController? @map("pf_controller")
  incomerSqmm         Decimal?             @map("incomer_sqmm")          @db.Decimal(8,2)
  incomerCore         Int?                 @map("incomer_core")           @db.SmallInt
  distCableSqmm       Decimal?             @map("dist_cable_sqmm")       @db.Decimal(8,2)
  distCableCore       Int?                 @map("dist_cable_core")        @db.SmallInt
  cutoutA             Decimal?             @map("cutout_a")               @db.Decimal(8,2)
  cutoutNos           Int?                 @map("cutout_nos")             @db.SmallInt
  rccbElcbA           Decimal?             @map("rccb_elcb_a")           @db.Decimal(8,2)
  apfcVar             Decimal?             @map("apfc_var")               @db.Decimal(10,2)
  cosA                Decimal?             @map("cos_a")                  @db.Decimal(8,2)
  mainMccbA           Decimal?             @map("main_mccb_a")           @db.Decimal(8,2)
  mainMccbPole        Int?                 @map("main_mccb_pole")         @db.SmallInt
  mainLightingDbA     Decimal?             @map("main_lighting_db_a")    @db.Decimal(8,2)
  mainLightingDbPole  Int?                 @map("main_lighting_db_pole")  @db.SmallInt
  mainAcdbA           Decimal?             @map("main_acdb_a")           @db.Decimal(8,2)
  mainAcdbPole        Int?                 @map("main_acdb_pole")         @db.SmallInt
  createdAt           DateTime             @default(now())  @map("created_at")
  updatedAt           DateTime             @updatedAt       @map("updated_at")
  deletedAt           DateTime?                             @map("deleted_at")

  audit               Audit                @relation(fields: [auditId], references: [id], onDelete: Cascade)
  repeatRows          ElecSldRepeatRow[]
  photos              ElecSldPhoto[]

  @@unique([auditId, panelIndex])
  @@index([branchUniqueId])
  @@map("elec_sld_panels")
}

model ElecSldRepeatRow {
  id         String           @id @default(uuid())
  panelId    String           @map("panel_id")
  rowType    ElecSldRowType   @map("row_type")
  amp        Decimal?         @db.Decimal(8,2)
  pole       Int              @default(1)  @db.SmallInt
  nos        Int?             @db.SmallInt
  sortOrder  Int              @default(0)  @map("sort_order")  @db.SmallInt
  createdAt  DateTime         @default(now())  @map("created_at")

  panel      ElecSldPanel     @relation(fields: [panelId], references: [id], onDelete: Cascade)

  @@index([panelId, rowType])
  @@map("elec_sld_repeat_rows")
}

model ElecSldPhoto {
  id          String       @id @default(uuid())
  panelId     String       @map("panel_id")
  objectKey   String       @map("object_key")
  sortOrder   Int          @default(0)  @map("sort_order")  @db.SmallInt
  uploadedAt  DateTime     @default(now())  @map("uploaded_at")

  panel       ElecSldPanel @relation(fields: [panelId], references: [id], onDelete: Cascade)

  @@unique([panelId, sortOrder])
  @@map("elec_sld_photos")
}

model ElecSldEarthing {
  id               String   @id @default(uuid())
  auditId          String   @unique  @map("audit_id")
  branchUniqueId   String   @map("branch_unique_id")  @db.VarChar(64)
  earthingAl       Boolean  @default(false)  @map("earthing_al")
  earthingCu       Boolean  @default(false)  @map("earthing_cu")
  earthingGi       Boolean  @default(false)  @map("earthing_gi")
  noOfEarthing     Int?     @map("no_of_earthing")    @db.SmallInt
  createdAt        DateTime @default(now())  @map("created_at")
  updatedAt        DateTime @updatedAt       @map("updated_at")

  audit            Audit    @relation(fields: [auditId], references: [id], onDelete: Cascade)

  @@index([branchUniqueId])
  @@map("elec_sld_earthing")
}


-- ─────────────────────────────────────────────────────────────────────
-- S3 / MinIO Object Key Pattern
-- ─────────────────────────────────────────────────────────────────────
-- audits/{audit_id}/elec-sld/{panel_id}/panel_0.jpg   ← Photo 1
-- audits/{audit_id}/elec-sld/{panel_id}/panel_1.jpg   ← Photo 2 (max)

-- ─────────────────────────────────────────────────────────────────────
-- BUSINESS RULES
-- ─────────────────────────────────────────────────────────────────────
-- 1. Any field left NULL = "not installed" — left vacant in SLD diagram
-- 2. elec_sld_repeat_rows.pole defaults to 1 at both app and DB layer
-- 3. Max 2 photos per panel enforced by UNIQUE(panel_id, sort_order)
--    and CHECK (sort_order BETWEEN 0 AND 1)
-- 4. elec_sld_earthing is ONE row per audit (@@unique auditId) —
--    earthing is global, not per-panel
-- 5. branch_unique_id is denormalized on both tables for offline-first
--    mobile sync without joining the branches table on-device
-- 6. no_of_earthing is validated 1–50 at DB (CHECK) and app layer
-- 7. Soft delete only on elec_sld_panels; repeat rows and photos are
--    hard-deleted via ON DELETE CASCADE`;

        return (
          <div style={{ borderRadius:14, overflow:"hidden", border:"1.5px solid #14532d", marginTop:4 }}>
            <button onClick={() => setSchemaOpen(o => !o)}
              style={{ width:"100%", padding:"14px 18px", background:"linear-gradient(135deg,#052e16,#14532d)", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <i className="ri-database-2-line" style={{ color:"#86efac", fontSize:18 }}/>
                <span style={{ fontSize:13, fontWeight:800, color:"#dcfce7", textTransform:"uppercase", letterSpacing:"0.05em" }}>
                  DB Schema — Electrical SLD Step 7
                </span>
                <span style={{ fontSize:10, background:"rgba(134,239,172,0.2)", color:"#86efac", borderRadius:99, padding:"2px 8px", fontWeight:700 }}>
                  PostgreSQL + Prisma
                </span>
              </div>
              <i className={`ri-arrow-${schemaOpen?"up":"down"}-s-line`} style={{ color:"#86efac", fontSize:18 }}/>
            </button>
            {schemaOpen && (
              <div style={{ background:"#0a0f0a", padding:"20px 18px", overflowX:"auto" }}>
                <pre style={{ margin:0, fontSize:11.5, lineHeight:1.7, color:"#dcfce7", fontFamily:"'Fira Code','Cascadia Code','Consolas',monospace", whiteSpace:"pre" }}>
                  {schema}
                </pre>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 8 — Questionnaire  (sourced from Question Library — Active questions only)
// ═══════════════════════════════════════════════════════════════════════════════
type AuditQType = "YES_NO_NA" | "YES_NO" | "OK_NOT_OK" | "RATING_1_5" | "NUMERIC" | "TEXT";

interface AuditQuestion {
  id: string; code: string; textEn: string; section: string;
  type: AuditQType; mandatory: boolean; allowRemarks: boolean; allowPhoto: boolean;
  riskLevel: "HIGH" | "MEDIUM" | "LOW";
  recommendEn: string;
}

interface AuditAnswer {
  answer: string; remarks: string; photo: string | null;
}

// ── Active questions pulled from Question Library ─────────────────────────────
const AUDIT_QUESTIONS: AuditQuestion[] = [
  // General
  { id:"q001", code:"Q-001", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether MCCBs/MCBs/ELCBs are provided with proper rating to cater the load" },
  { id:"q002", code:"Q-002", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether light and emergency light are provided in electrical rooms/operating areas for easy operation & maintenance works" },
  { id:"q003", code:"Q-003", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether Pump room, DG set room, UPS room, electrical room etc. are maintained dry and in good condition and obsolete/hazardous/old items are not dumped there" },
  { id:"q004", code:"Q-004", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether water seepage is observed near any of the Electrical Panel, Distribution Boards, Electrical equipment etc." },
  { id:"q005", code:"Q-005", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether Earthing pits are provided and connected to the equipment, body of the connected equipment" },
  { id:"q006", code:"Q-006", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether the Earthing Pits are properly maintained" },
  { id:"q007", code:"Q-007", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether proper exhaust fan for ventilation of panel room/electrical room/UPS room is provided and paper, old materials or any other scrap kept near DB/Panels/UPS/Batteries etc. are not kept there" },
  { id:"q008", code:"Q-008", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether penalty is being imposed in electricity bills on account of higher load/poor power factor etc." },
  { id:"q009", code:"Q-009", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Additional electrical load required if any (from Power Distribution Company)" },
  { id:"q010", code:"Q-010", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether load is distributed in all 3 phases to avoid unbalancing and no loose electrical connection/haphazard wiring observed in the branch/office premises" },
  { id:"q051", code:"Q-051", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Loose connection, untight lugs found" },
  { id:"q052", code:"Q-052", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Any phase cutout or MCCB bypassed" },
  { id:"q011", code:"Q-011", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether isolating switches are provided for switching off non-essential loads during night and main switch to switch off power in case of Fire/Emergency" },
  { id:"q012", code:"Q-012", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether electrical equipments of Pantry etc. are properly connected to Iron socket box with MCBs and protect them from overload" },
  { id:"q013", code:"Q-013", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether proper preventive maintenance after opening of Panel boards and Distribution Boards are carried out by licensed Electricians or skilled technicians" },
  { id:"q014", code:"Q-014", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether appropriate timers used for Server Room ACs and Signage Boards for auto ON/OFF. Thermostat of ACs at server rooms should be set to 30°C" },
  { id:"q015", code:"Q-015", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether preventive maintenance of electric installation and equipment is carried out by skilled license holder electricians/skilled technician" },
  { id:"q016", code:"Q-016", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"General condition of electrical control panels, Main switch, electric meter board, ACs, Water coolers, wiring cables etc. is good and all DBs, Panels, Switch boards are properly covered" },
  { id:"q053", code:"Q-053", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"All DBs covered in Electrical Panel" },
  { id:"q017", code:"Q-017", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether contact numbers of electricians, power distribution company, Generator service provider, UPS vendor, ACs etc. are available with staff and displayed in Electric Room/UPS room" },
  { id:"q018", code:"Q-018", section:"General", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether the Power Factor (PF) panel of appropriate rating is installed" },
  // Fire Prevention
  { id:"q019", code:"Q-019", section:"Fire Prevention Measures", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"All old disposable records, broken furniture etc. accumulated at the premises have been cleared" },
  { id:"q020", code:"Q-020", section:"Fire Prevention Measures", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Combustible leaf, litter/waste papers etc. in and around the branch is removed/cleaned periodically" },
  { id:"q021", code:"Q-021", section:"Fire Prevention Measures", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"No stationery/Records/old obsolete items are stored/kept in the system/UPS room" },
  { id:"q022", code:"Q-022", section:"Fire Prevention Measures", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Storage racks in Stationery/Record room kept at a safe distance of at least 3 ft from electrical points/switch/junction boxes" },
  { id:"q023", code:"Q-023", section:"Fire Prevention Measures", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"In the pantry/canteen LPG is used" },
  // Server and UPS Room
  { id:"q024", code:"Q-024", section:"Server and UPS Room", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Server room has dual AC units having timer circuit device with independent circuit" },
  { id:"q025", code:"Q-025", section:"Server and UPS Room", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether metal body exhaust fan is installed in UPS room" },
  { id:"q026", code:"Q-026", section:"Server and UPS Room", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether all ceiling fans installed are of BLDC type" },
  // Electrical Safety
  { id:"q027", code:"Q-027", section:"Electrical Safety", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Power supply to record/stationery room is made through plug and socket arrangement" },
  { id:"q028", code:"Q-028", section:"Electrical Safety", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether LED lights have been installed. If not, specify number required: Down lights (12/15W) — NOS: ___ | 2×2 Flush lights (36W) — NOS: ___" },
  { id:"q029", code:"Q-029", section:"Electrical Safety", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether motion sensors/occupancy sensors have been installed. If not, record the number of sensors required in observations" },
  // Fire Protection
  { id:"q030", code:"Q-030", section:"Fire Protection", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Are fire extinguishers available in Banking Hall — Water/CO2 type and clearly marked and accessible" },
  { id:"q054", code:"Q-054", section:"Fire Protection", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Fire extinguisher at Stationery Room — Water/CO2 type, available and clearly marked and accessible" },
  // DG Set
  { id:"q031", code:"Q-031", section:"DG Set / Generator", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"DG Set / Generator is installed at the branch/office" },
  { id:"q032", code:"Q-032", section:"DG Set / Generator", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"At least two 6 Kg. ABC capacity fire extinguishers are placed near the diesel generator" },
  { id:"q033", code:"Q-033", section:"DG Set / Generator", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether electrical safety and energy saving awareness meeting with the staff members was conducted after electrical safety audit" },
  // Onsite ATM
  { id:"q034", code:"Q-034", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"5 Kg ABC Automatic Modular Fire Extinguisher is provided and protected in the back room" },
  { id:"q035", code:"Q-035", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"ATM room is having fire detector connected through branch AFDS (Applicable for Onsite ATMs only)" },
  { id:"q036", code:"Q-036", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Whether MCCB/MCB/ELCB are provided and apparently in working condition" },
  { id:"q037", code:"Q-037", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"AC units are provided with timer circuit device" },
  { id:"q038", code:"Q-038", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Main supply switch/MCB to cut-off the electric supply of ATM has been marked" },
  { id:"q039", code:"Q-039", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Power supply to AC, UPS and ATM machines is through metal clad plug receptacle socket" },
  { id:"q040", code:"Q-040", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Electrical wires are properly covered/insulated to prevent exposure of wire" },
  { id:"q041", code:"Q-041", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Is there any cooking stove/electric heater coil stove noticed in the ATM" },
  { id:"q042", code:"Q-042", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Is there any water accumulation/seepage in the premises or dripping on electrical gadgets" },
  { id:"q043", code:"Q-043", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Any combustible container provided in the ATM" },
  { id:"q044", code:"Q-044", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Steel dustbin container provided in the ATM" },
  { id:"q045", code:"Q-045", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"No smoking board is provided in the ATM cabin" },
  { id:"q046", code:"Q-046", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Main entrance shutter is in working condition" },
  { id:"q047", code:"Q-047", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"Proper locking arrangement is there at the main shutter" },
  { id:"q048", code:"Q-048", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"All electrical lights are in working condition" },
  { id:"q049", code:"Q-049", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"ATM is provided with external CCTV camera" },
  { id:"q050", code:"Q-050", section:"Onsite ATM", type:"YES_NO_NA", mandatory:true, allowRemarks:true, allowPhoto:false, riskLevel:"HIGH", recommendEn:"COMPLIED", textEn:"CCTV is in working condition" },
];

// "Onsite ATM" → Step 8, "DG Set / Generator" → Step 9 — both excluded here
const SECTION_ORDER = ["General","Fire Prevention Measures","Server and UPS Room","Electrical Safety","Fire Protection"];
const SECTION_COLORS: Record<string,{ color:string; bg:string; border:string }> = {
  "General":                  { color:"#16a34a", bg:"#f0fdf4", border:"#bbf7d0" },
  "Fire Prevention Measures": { color:"#dc2626", bg:"#fef2f2", border:"#fecaca" },
  "Server and UPS Room":      { color:"#2563eb", bg:"#eff6ff", border:"#bfdbfe" },
  "Electrical Safety":        { color:"#d97706", bg:"#fffbeb", border:"#fde68a" },
  "Fire Protection":          { color:"#ea580c", bg:"#fff7ed", border:"#fed7aa" },
  "DG Set / Generator":       { color:"#7c3aed", bg:"#f5f3ff", border:"#ddd6fe" },
  "Onsite ATM":               { color:"#0891b2", bg:"#ecfeff", border:"#a5f3fc" },
};
const RISK_DOT: Record<string,string> = { HIGH:"#dc2626", MEDIUM:"#d97706", LOW:"#16a34a" };

// ── Answer option definitions ─────────────────────────────────────────────────
const ANSWER_OPTIONS: Record<AuditQType, { label:string; color:string; bg:string; border:string }[]> = {
  YES_NO_NA: [
    { label:"YES",  color:"#16a34a", bg:"#f0fdf4", border:"#16a34a" },
    { label:"NO",   color:"#dc2626", bg:"#fef2f2", border:"#dc2626" },
    { label:"N/A",  color:"#6b7280", bg:"#f9fafb", border:"#9ca3af" },
  ],
  YES_NO: [
    { label:"YES",  color:"#16a34a", bg:"#f0fdf4", border:"#16a34a" },
    { label:"NO",   color:"#dc2626", bg:"#fef2f2", border:"#dc2626" },
  ],
  OK_NOT_OK: [
    { label:"OK",      color:"#16a34a", bg:"#f0fdf4", border:"#16a34a" },
    { label:"NOT OK",  color:"#dc2626", bg:"#fef2f2", border:"#dc2626" },
  ],
  RATING_1_5: [],
  NUMERIC:    [],
  TEXT:       [],
};

// UPS Questionnaire (Step 5) answer no. → Audit question id cross-reference
const UPS_Q_TO_AUDIT_ID: Record<number, string> = {
  5:  "q002",   // light & emergency light
  7:  "q003",   // maintained dry
  8:  "q004",   // water seepage
  10: "q016",   // general condition OK
  11: "q017",   // contact numbers displayed
};
const AUDIT_ID_TO_UPS_Q: Record<string, number> = Object.fromEntries(
  Object.entries(UPS_Q_TO_AUDIT_ID).map(([k, v]) => [v, Number(k)])
);

function QuestionCard({
  q, ans, onAnswer, upsPreFill,
}: {
  q: AuditQuestion;
  ans: AuditAnswer;
  onAnswer: (id: string, field: keyof AuditAnswer, val: string | null) => void;
  upsPreFill?: { upsQNo: number; answer: string };
}) {
  const sc = SECTION_COLORS[q.section] || { color:"#374151", bg:"#f9fafb", border:"#e5e7eb" };
  const opts = ANSWER_OPTIONS[q.type];
  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => onAnswer(q.id, "photo", e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const answered = !!ans.answer;
  const hasUPS = !!upsPreFill;

  return (
    <div style={{
      background: hasUPS ? "#f0fdf4" : "#fff",
      borderRadius:12,
      border:`1.5px solid ${hasUPS ? "#86efac" : answered ? sc.border : "#e5e7eb"}`,
      overflow:"hidden",
      boxShadow: hasUPS ? "0 2px 8px rgba(22,163,74,0.12)" : answered ? `0 2px 8px ${sc.color}18` : "0 1px 3px rgba(0,0,0,0.05)",
      marginBottom:10, transition:"all 0.15s",
    }}>
      {/* UPS pre-fill banner */}
      {hasUPS && (
        <div style={{ background:"#dcfce7", borderBottom:"1px solid #86efac", padding:"5px 14px", display:"flex", alignItems:"center", gap:6 }}>
          <i className="ri-links-line" style={{ color:"#16a34a", fontSize:12 }}/>
          <span style={{ fontSize:10, fontWeight:800, color:"#15803d" }}>
            Answered in UPS Questionnaire (Q{upsPreFill!.upsQNo}): <strong>{upsPreFill!.answer || "—"}</strong> — pre-filled below, edit if different
          </span>
        </div>
      )}
      {/* Question header */}
      <div style={{ padding:"12px 14px", display:"flex", alignItems:"flex-start", gap:10, borderBottom:"1px solid #f3f4f6" }}>
        {/* Status dot + code */}
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, flexShrink:0, paddingTop:2 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background: answered ? sc.color : "#d1d5db" }}/>
          <span style={{ fontSize:9, fontWeight:800, color:"#9ca3af", fontFamily:"monospace", letterSpacing:"0.03em" }}>{q.code}</span>
        </div>
        {/* Text */}
        <div style={{ flex:1 }}>
          <p style={{ fontSize:13, fontWeight:600, color:"#111827", margin:0, lineHeight:1.55 }}>{q.textEn}</p>
          <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:6 }}>
            {q.mandatory && <span style={{ fontSize:9, fontWeight:700, color:"#dc2626", background:"#fee2e2", borderRadius:4, padding:"1px 6px" }}>MANDATORY</span>}
            <span style={{ fontSize:9, fontWeight:700, color: RISK_DOT[q.riskLevel], background:`${RISK_DOT[q.riskLevel]}18`, borderRadius:4, padding:"1px 6px" }}>{q.riskLevel} RISK</span>
            {hasUPS && <span style={{ fontSize:9, fontWeight:800, color:"#16a34a", background:"#dcfce7", borderRadius:4, padding:"1px 6px" }}>↩ UPS STEP</span>}
          </div>
        </div>
      </div>

      {/* Answer area */}
      <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:10 }}>

        {/* Button-type answers */}
        {opts.length > 0 && (
          <div style={{ display:"flex", gap:8 }}>
            {opts.map(opt => {
              const sel = ans.answer === opt.label;
              return (
                <button
                  key={opt.label}
                  onClick={() => onAnswer(q.id, "answer", sel ? "" : opt.label)}
                  style={{
                    flex:1, padding:"10px 8px", borderRadius:9,
                    border:`2px solid ${sel ? opt.border : "#e5e7eb"}`,
                    background: sel ? opt.bg : "#fff",
                    color: sel ? opt.color : "#9ca3af",
                    fontWeight:800, fontSize:13, cursor:"pointer",
                    transition:"all 0.15s", letterSpacing:"0.03em",
                    boxShadow: sel ? `0 2px 6px ${opt.color}30` : "none",
                  }}>
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Rating 1-5 */}
        {q.type === "RATING_1_5" && (
          <div style={{ display:"flex", gap:6 }}>
            {[1,2,3,4,5].map(n => {
              const sel = parseInt(ans.answer) >= n;
              return (
                <button key={n} onClick={() => onAnswer(q.id, "answer", String(n))}
                  style={{ flex:1, padding:"10px 0", borderRadius:9, border:`2px solid ${sel?"#f59e0b":"#e5e7eb"}`, background:sel?"#fffbeb":"#fff", color:sel?"#d97706":"#9ca3af", fontWeight:800, fontSize:14, cursor:"pointer" }}>
                  ★
                </button>
              );
            })}
          </div>
        )}

        {/* Numeric */}
        {q.type === "NUMERIC" && (
          <input type="number" value={ans.answer} onChange={e => onAnswer(q.id, "answer", e.target.value)}
            placeholder="Enter numeric value"
            style={{ width:"100%", border:"1.5px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:14, fontWeight:700, color:"#111827", outline:"none", boxSizing:"border-box", background:"#fafafa" }}/>
        )}

        {/* Text */}
        {q.type === "TEXT" && (
          <textarea value={ans.answer} onChange={e => onAnswer(q.id, "answer", e.target.value)}
            placeholder="Enter your observation"
            rows={2}
            style={{ width:"100%", border:"1.5px solid #e5e7eb", borderRadius:9, padding:"10px 12px", fontSize:13, color:"#111827", outline:"none", boxSizing:"border-box", background:"#fafafa", resize:"vertical" }}/>
        )}

        {/* Remarks */}
        {q.allowRemarks && ans.answer && (
          <div>
            <label style={{ fontSize:10, fontWeight:700, color:"#6b7280", display:"block", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.05em" }}>
              Recommendation / Remarks
            </label>
            <input
              value={ans.remarks}
              onChange={e => onAnswer(q.id, "remarks", e.target.value)}
              placeholder={`Default: ${q.recommendEn}`}
              style={{ width:"100%", border:"1.5px solid #e5e7eb", borderRadius:8, padding:"8px 11px", fontSize:12, color:"#374151", outline:"none", boxSizing:"border-box", background:"#f9fafb" }}
            />
          </div>
        )}

        {/* Photo */}
        {q.allowPhoto && ans.answer && (
          <div>
            {ans.photo ? (
              <div style={{ position:"relative", borderRadius:9, overflow:"hidden", border:"1.5px solid #e5e7eb" }}>
                <img src={ans.photo} alt="Evidence" style={{ width:"100%", maxHeight:140, objectFit:"cover", display:"block" }}/>
                <button onClick={() => onAnswer(q.id, "photo", null)}
                  style={{ position:"absolute", top:6, right:6, background:"rgba(0,0,0,0.6)", border:"none", borderRadius:6, padding:"3px 8px", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer" }}>
                  ✕ Remove
                </button>
              </div>
            ) : (
              <button onClick={() => fileRef.current?.click()}
                style={{ width:"100%", padding:"9px", borderRadius:9, border:"2px dashed #d1d5db", background:"#fafafa", color:"#6b7280", fontSize:12, fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                <i className="ri-camera-line"/>Attach Photo Evidence
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" capture="environment" style={{ display:"none" }}
              onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoFile(f); }}/>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Edit-mode mock audit answers ─────────────────────────────────────────────
const MOCK_AUDIT_ANSWERS: Record<string, { answer: string; remarks: string }> = {
  // General
  q001: { answer:"YES", remarks:"All MCCBs/MCBs/ELCBs are of proper rating" },
  q002: { answer:"YES", remarks:"Normal and emergency lighting available in all electrical areas" },
  q003: { answer:"YES", remarks:"All electrical rooms dry and free of obsolete items" },
  q004: { answer:"NO",  remarks:"No water seepage observed near any electrical panel" },
  q005: { answer:"YES", remarks:"Earthing pits provided and connected to all equipment bodies" },
  q006: { answer:"YES", remarks:"Earthing pits properly maintained and watered regularly" },
  q007: { answer:"YES", remarks:"Metal body exhaust fans installed; no combustible items near UPS/panels" },
  q008: { answer:"NO",  remarks:"No penalty imposed on electricity bills" },
  q009: { answer:"NO",  remarks:"No additional load requirement from power distribution company" },
  q010: { answer:"YES", remarks:"Load distributed across 3 phases; no loose connections observed" },
  q051: { answer:"NO",  remarks:"No loose connections or untight lugs found" },
  q052: { answer:"NO",  remarks:"No phase cutout or MCCB bypassed" },
  q011: { answer:"YES", remarks:"Isolating switches provided for non-essential loads and emergency" },
  q012: { answer:"YES", remarks:"Pantry equipment connected through iron socket box with MCBs" },
  q013: { answer:"YES", remarks:"Preventive maintenance carried out by licensed electricians" },
  q014: { answer:"YES", remarks:"Timers installed for server room ACs; thermostat set to 30°C" },
  q015: { answer:"YES", remarks:"All maintenance by licensed/skilled technicians" },
  q016: { answer:"YES", remarks:"General condition of all panels and equipment is good" },
  q053: { answer:"YES", remarks:"All DBs in electrical panel are properly covered" },
  q017: { answer:"YES", remarks:"Contact numbers displayed in UPS room and available with staff" },
  q018: { answer:"YES", remarks:"APFC panel of appropriate rating is installed" },
  // Fire Prevention
  q019: { answer:"YES", remarks:"Old disposable records and broken furniture cleared from premises" },
  q020: { answer:"YES", remarks:"Combustible waste removed and cleaned periodically" },
  q021: { answer:"YES", remarks:"No stationery or records stored in UPS/system room" },
  q022: { answer:"YES", remarks:"Storage racks maintained at 3+ ft distance from electrical points" },
  q023: { answer:"NO",  remarks:"LPG not in use at pantry" },
  // Server and UPS Room
  q024: { answer:"YES", remarks:"Server room has dual AC units with timer circuit on independent circuits" },
  q025: { answer:"YES", remarks:"Metal body exhaust fan installed and operational in UPS room" },
  q026: { answer:"NO",  remarks:"Ceiling fans are non-BLDC type — replacement recommended" },
  // Electrical Safety
  q027: { answer:"YES", remarks:"Power supply to record/stationery room via plug and socket" },
  q028: { answer:"YES", remarks:"LED lights installed throughout the branch" },
  q029: { answer:"NO",  remarks:"Motion sensors not installed — to be planned in next maintenance cycle" },
  // Fire Protection
  q030: { answer:"YES", remarks:"CO2 fire extinguisher available in banking hall, marked and accessible" },
  q054: { answer:"YES", remarks:"Fire extinguisher at stationery room — accessible and clearly marked" },
};

function QuestionnaireSection({ branchName, upsQAnswers }: {
  branchName: string;
  upsQAnswers: Record<number, string>;
}) {
  const initAnswers = () => Object.fromEntries(AUDIT_QUESTIONS.map(q => {
    const mock  = MOCK_AUDIT_ANSWERS[q.id];
    const upsNo = AUDIT_ID_TO_UPS_Q[q.id];
    const upsAns = upsNo !== undefined ? (upsQAnswers[upsNo] || "") : "";
    // UPS-linked questions take UPS answer first; fall back to mock; then empty
    const answer  = upsAns || mock?.answer  || "";
    const remarks = mock?.remarks || "";
    return [q.id, { answer, remarks, photo: null as string | null }];
  }));
  const [answers, setAnswers] = useState<Record<string, AuditAnswer>>(initAnswers);
  const [openSections, setOpenSections] = useState<Record<string,boolean>>(Object.fromEntries(SECTION_ORDER.map(s => [s, true])));
  const [saved, setSaved]             = useState(false);

  const onAnswer = (id: string, field: keyof AuditAnswer, val: string | null) =>
    setAnswers(prev => ({ ...prev, [id]: { ...prev[id], [field]: val } }));

  const toggleSection = (s: string) => setOpenSections(prev => ({ ...prev, [s]: !prev[s] }));

  const total     = AUDIT_QUESTIONS.length;
  const answered  = Object.values(answers).filter(a => a.answer).length;
  const pct       = Math.round((answered / total) * 100);

  const bySection = SECTION_ORDER.map(sec => ({
    section: sec,
    questions: AUDIT_QUESTIONS.filter(q => q.section === sec),
  })).filter(g => g.questions.length > 0);

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const cyan = "#0891b2";

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#ecfeff", border:"1px solid #a5f3fc", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:cyan, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:"#164e63" }}>Questionnaire saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#0891b2,#0e7490)", borderRadius:14, padding:"16px 18px", marginBottom:16, boxShadow:"0 4px 12px rgba(8,145,178,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
              <i className="ri-questionnaire-line" style={{ color:"#fff", fontSize:20 }}/>
            </div>
            <div>
              <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName}</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)", marginTop:2 }}>All active audit questions — {total} questions across {bySection.length} sections</div>
            </div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:24, fontWeight:900, color:"#fff", lineHeight:1 }}>{pct}%</div>
            <div style={{ fontSize:10, color:"rgba(255,255,255,0.7)", marginTop:2 }}>{answered}/{total} answered</div>
          </div>
        </div>
        {/* Progress */}
        <div style={{ marginTop:12, height:6, background:"rgba(255,255,255,0.2)", borderRadius:99, overflow:"hidden" }}>
          <div style={{ height:"100%", width:`${pct}%`, background:"#fff", borderRadius:99, transition:"width 0.3s ease" }}/>
        </div>
      </div>

      {/* Section groups */}
      {bySection.map(({ section, questions }) => {
        const sc = SECTION_COLORS[section] || { color:"#374151", bg:"#f9fafb", border:"#e5e7eb" };
        const secAnswered = questions.filter(q => answers[q.id]?.answer).length;
        const isOpen = openSections[section] !== false;

        return (
          <div key={section} style={{ marginBottom:12 }}>
            {/* Section header */}
            <button
              onClick={() => toggleSection(section)}
              style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"11px 16px", background:sc.bg, border:`1px solid ${sc.border}`, borderRadius: isOpen ? "12px 12px 0 0" : "12px", cursor:"pointer", outline:"none" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ width:4, height:20, borderRadius:99, background:sc.color, flexShrink:0 }}/>
                <span style={{ fontSize:13, fontWeight:800, color:sc.color }}>{section}</span>
                <span style={{ fontSize:11, color:"#9ca3af" }}>{questions.length} questions</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:12, fontWeight:700, color: secAnswered === questions.length ? "#16a34a" : sc.color }}>
                  {secAnswered}/{questions.length}
                </span>
                {secAnswered === questions.length && <i className="ri-checkbox-circle-fill" style={{ color:"#16a34a", fontSize:16 }}/>}
                <i className={`ri-arrow-${isOpen ? "up" : "down"}-s-line`} style={{ color:sc.color, fontSize:18 }}/>
              </div>
            </button>

            {/* Questions */}
            {isOpen && (
              <div style={{ border:`1px solid ${sc.border}`, borderTop:"none", borderRadius:"0 0 12px 12px", padding:"12px", background:"#fff" }}>
                {questions.map(q => {
                  const upsQNo = AUDIT_ID_TO_UPS_Q[q.id];
                  return (
                    <QuestionCard
                      key={q.id}
                      q={q}
                      ans={answers[q.id]}
                      onAnswer={onAnswer}
                      upsPreFill={upsQNo !== undefined ? { upsQNo, answer: upsQAnswers[upsQNo] || "" } : undefined}
                    />
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#0891b2,#0e7490)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(8,145,178,0.35)" }}>
          <i className="ri-save-line"/>Save Questionnaire
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 10 — Onsite ATM
// ═══════════════════════════════════════════════════════════════════════════════

// ── ATM-specific types ────────────────────────────────────────────────────────
interface ATMUPSUnit {
  id: string; make: string; capacityKVA: string;
  batteryMake: string; batteryAh: string; batteryNos: string;
}
const newATMUPS = (): ATMUPSUnit => ({ id: uid(), make:"", capacityKVA:"", batteryMake:"", batteryAh:"", batteryNos:"" });

interface ATMMCBRow { id: string; amp: string; pole: string; nos: string; }
const newATMMCB = (): ATMMCBRow => ({ id: uid(), amp:"", pole:"1", nos:"" });

interface ATMLoadRow { id: string; type: string; nos: string; watt: string; }
const newATMLoadRow = (): ATMLoadRow => ({ id: uid(), type:"", nos:"", watt:"" });

interface ATMLoadGroupDef { id: string; label: string; typeOptions: string[]; defaultWatts: Record<string,string>; }
const ATM_LOAD_DEFS: ATMLoadGroupDef[] = [
  { id:"lighting", label:"Lighting Load",
    typeOptions:["LED Tube Light (4ft)","Down Lights","Flush Lights 2×2","LED Panel Lights","Emergency Lights","Other Lighting"],
    defaultWatts:{"LED Tube Light (4ft)":"18","Down Lights":"12","Flush Lights 2×2":"36","LED Panel Lights":"18","Emergency Lights":"8"},
  },
  { id:"ac", label:"AC Load",
    typeOptions:["Split AC — Inverter","Split AC — Non-Inverter","Window AC — Inverter","Window AC — Non-Inverter","Cassette AC — Inverter","Cassette AC — Non-Inverter","Other AC"],
    defaultWatts:{"Split AC — Inverter":"900","Split AC — Non-Inverter":"1500","Window AC — Inverter":"800","Window AC — Non-Inverter":"1100","Cassette AC — Inverter":"1200","Cassette AC — Non-Inverter":"2000"},
  },
  { id:"machines", label:"ATM / CDM Machine Load",
    typeOptions:["ATM Machine (Onsite)","CDM Machine (Cash Deposit)","Passbook Printer","Other Machine"],
    defaultWatts:{"ATM Machine (Onsite)":"300","CDM Machine (Cash Deposit)":"350","Passbook Printer":"50"},
  },
];
interface ATMLoadGroup extends ATMLoadGroupDef { rows: ATMLoadRow[]; }

const ATM_QUESTIONS = AUDIT_QUESTIONS.filter(q => q.section === "Onsite ATM");
const ATM_PUR = "#7c3aed";

// ── Edit-mode mock ATM data ───────────────────────────────────────────────────
const MOCK_ATM_UPS: ATMUPSUnit[] = [
  { id:"au1", make:"APC", capacityKVA:"1.5", batteryMake:"Exide", batteryAh:"100", batteryNos:"2" },
];
const MOCK_ATM_POWER_MCBS: ATMMCBRow[] = [
  { id:"pm1", amp:"16", pole:"1", nos:"2" },
];
const MOCK_ATM_UPS_DB: ATMMCBRow[] = [
  { id:"ud1", amp:"10", pole:"1", nos:"1" },
];
const MOCK_ATM_LOAD_GROUPS: ATMLoadGroup[] = [
  { ...ATM_LOAD_DEFS[0], rows: [{ id:"ll1", type:"LED Tube Light (4ft)", nos:"4",  watt:"18"  }] },
  { ...ATM_LOAD_DEFS[1], rows: [{ id:"al1", type:"Split AC — Inverter",  nos:"1",  watt:"900" }] },
  { ...ATM_LOAD_DEFS[2], rows: [{ id:"ml1", type:"ATM Machine (Onsite)", nos:"1",  watt:"300" }] },
];
const MOCK_ATM_ANSWERS: Record<string, { answer: string; remarks: string }> = {
  q034: { answer:"YES", remarks:"5 Kg ABC automatic modular fire extinguisher in back room" },
  q035: { answer:"YES", remarks:"Fire detector connected to branch AFDS" },
  q036: { answer:"YES", remarks:"MCCB/MCB/ELCB provided and apparently in working condition" },
  q037: { answer:"YES", remarks:"AC units provided with timer circuit device" },
  q038: { answer:"YES", remarks:"Main supply switch/MCB clearly marked" },
  q039: { answer:"YES", remarks:"Power supply through metal clad plug receptacle socket" },
  q040: { answer:"YES", remarks:"Electrical wires properly covered and insulated" },
  q041: { answer:"NO",  remarks:"No cooking stove or electric heater noticed in ATM" },
  q042: { answer:"NO",  remarks:"No water accumulation or seepage observed" },
  q043: { answer:"NO",  remarks:"No combustible container present in ATM" },
  q044: { answer:"YES", remarks:"Steel dustbin container provided in ATM" },
  q045: { answer:"YES", remarks:"No smoking board displayed in ATM cabin" },
  q046: { answer:"YES", remarks:"Main entrance shutter in working condition" },
  q047: { answer:"YES", remarks:"Proper locking arrangement at main shutter" },
  q048: { answer:"YES", remarks:"All electrical lights in working condition" },
  q049: { answer:"YES", remarks:"External CCTV camera provided" },
  q050: { answer:"YES", remarks:"CCTV system in working condition" },
};

function OnsiteATMSection({ branchName }: { branchName: string }) {
  // ── State ─────────────────────────────────────────────────────────────────
  const [upsUnits, setUpsUnits]       = useState<ATMUPSUnit[]>(MOCK_ATM_UPS);

  // Electrical parameters — flat, avoids Record<string,string> TS indexing issues
  const [crA,  setCrA]  = useState("8");  const [cyA,  setCyA]  = useState("6");
  const [cbA,  setCbA]  = useState("7");  const [cnA,  setCnA]  = useState("1");
  const [enV,  setEnV]  = useState("0.8"); const [enRem,setEnRem]= useState("Within acceptable limit");

  // SLD data
  const [sldSqmm,     setSldSqmm]     = useState("16");
  const [sldCore,     setSldCore]     = useState("4");
  const [mainDbA,     setMainDbA]     = useState("63");
  const [mainDbPole,  setMainDbPole]  = useState("4");
  const [powerMcbs,   setPowerMcbs]   = useState<ATMMCBRow[]>(MOCK_ATM_POWER_MCBS);
  const [upsDbMcbs,   setUpsDbMcbs]   = useState<ATMMCBRow[]>(MOCK_ATM_UPS_DB);
  const [atmPhoto,    setAtmPhoto]    = useState<string | null>(null);

  // Load sheet
  const [loadGroups, setLoadGroups]   = useState<ATMLoadGroup[]>(MOCK_ATM_LOAD_GROUPS);

  // Questions
  const initAnswers = () => Object.fromEntries(ATM_QUESTIONS.map(q => [q.id, {
    answer:  MOCK_ATM_ANSWERS[q.id]?.answer  ?? "",
    remarks: MOCK_ATM_ANSWERS[q.id]?.remarks ?? "",
    photo: null,
  } as AuditAnswer]));
  const [answers, setAnswers]         = useState<Record<string, AuditAnswer>>(initAnswers);

  // Section open state
  const [secOpen, setSecOpen] = useState({ ups:true, elec:true, sld:true, load:true, qs:true });
  const [saved, setSaved]     = useState(false);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const updUPS = (id: string, field: keyof ATMUPSUnit, val: string) =>
    setUpsUnits(us => us.map(u => u.id !== id ? u : { ...u, [field]: val }));

  const updMCB = (setter: React.Dispatch<React.SetStateAction<ATMMCBRow[]>>, id: string, field: keyof ATMMCBRow, val: string) =>
    setter(rows => rows.map(r => r.id !== id ? r : { ...r, [field]: val }));
  const delMCB = (setter: React.Dispatch<React.SetStateAction<ATMMCBRow[]>>, id: string) =>
    setter(rows => rows.filter(r => r.id !== id));

  const addLoadRow = (gid: string) =>
    setLoadGroups(gs => gs.map(g => g.id !== gid ? g : { ...g, rows: [...g.rows, newATMLoadRow()] }));
  const delLoadRow = (gid: string, rid: string) =>
    setLoadGroups(gs => gs.map(g => g.id !== gid ? g : { ...g, rows: g.rows.filter(r => r.id !== rid) }));
  const updLoadRow = useCallback((gid: string, rid: string, field: keyof ATMLoadRow, val: string) =>
    setLoadGroups(gs => gs.map(g => {
      if (g.id !== gid) return g;
      return { ...g, rows: g.rows.map(r => {
        if (r.id !== rid) return r;
        const upd: ATMLoadRow = { ...r, [field]: val };
        if (field === "type" && val && g.defaultWatts[val]) upd.watt = g.defaultWatts[val];
        return upd;
      })};
    })), []);

  const onAnswer = (id: string, field: keyof AuditAnswer, val: string | null) =>
    setAnswers(prev => ({ ...prev, [id]: { ...prev[id], [field]: val } }));

  const handlePhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => setAtmPhoto(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const tog = (k: keyof typeof secOpen) => setSecOpen(o => ({ ...o, [k]: !o[k] }));
  const grand = loadGroups.reduce((s, g) => s + g.rows.reduce((a, r) => a + (parseFloat(r.nos)||0)*(parseFloat(r.watt)||0), 0), 0);
  const qTotal = ATM_QUESTIONS.length;
  const qAnswered = Object.values(answers).filter(a => a.answer).length;
  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  // ── Shared styles ─────────────────────────────────────────────────────────
  const INP_ATM: React.CSSProperties = { border:"1px solid #e5e7eb", borderRadius:8, padding:"8px 10px", fontSize:12, color:"#111827", outline:"none", width:"100%", boxSizing:"border-box", background:"#fff" };
  const LBL_ATM: React.CSSProperties = { display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.05em" };
  const SEC_CARD: React.CSSProperties = { ...card, overflow:"hidden", marginBottom:12 };
  const secHdr = (k: keyof typeof secOpen, title: string, icon: string, badge?: string): React.ReactNode => (
    <button onClick={() => tog(k)}
      style={{ width:"100%", display:"flex", alignItems:"center", justifyContent:"space-between", padding:"11px 16px", background:"#faf5ff", border:"none", borderBottom: secOpen[k] ? "1px solid #e9d5ff" : "none", cursor:"pointer", outline:"none" }}>
      <div style={{ display:"flex", alignItems:"center", gap:9 }}>
        <i className={icon} style={{ color:ATM_PUR, fontSize:15 }}/>
        <span style={{ fontSize:13, fontWeight:800, color:"#3b0764" }}>{title}</span>
        {badge && <span style={{ fontSize:10, fontWeight:700, color:ATM_PUR, background:"#ede9fe", borderRadius:20, padding:"2px 8px" }}>{badge}</span>}
      </div>
      <i className={`ri-arrow-${secOpen[k]?"up":"down"}-s-line`} style={{ color:ATM_PUR, fontSize:16 }}/>
    </button>
  );

  // ── MCB row renderer ───────────────────────────────────────────────────────
  const MCBRows = ({ rows, setter, label }: { rows: ATMMCBRow[]; setter: React.Dispatch<React.SetStateAction<ATMMCBRow[]>>; label: string }) => (
    <div style={{ marginBottom:14 }}>
      <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>{label}</div>
      {rows.map(r => (
        <div key={r.id} style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr 32px", gap:8, alignItems:"flex-end", marginBottom:8 }}>
          <div>
            <label style={LBL_ATM}>Amp (A)</label>
            <input type="number" value={r.amp} onChange={e => updMCB(setter, r.id, "amp", e.target.value)} placeholder="e.g. 16" style={INP_ATM}/>
          </div>
          <div>
            <label style={LBL_ATM}>Pole <span style={{ color:"#9ca3af", fontWeight:400 }}>(default 1)</span></label>
            <input type="number" min="1" value={r.pole} onChange={e => updMCB(setter, r.id, "pole", e.target.value)} placeholder="1" style={INP_ATM}/>
          </div>
          <div>
            <label style={LBL_ATM}>Nos.</label>
            <input type="number" value={r.nos} onChange={e => updMCB(setter, r.id, "nos", e.target.value)} placeholder="e.g. 2" style={INP_ATM}/>
          </div>
          <button onClick={() => delMCB(setter, r.id)} disabled={rows.length === 1}
            style={{ height:36, width:32, borderRadius:7, border:"1px solid #fecaca", background:rows.length===1?"#f9fafb":"#fff5f5", color:rows.length===1?"#d1d5db":"#ef4444", cursor:rows.length===1?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, flexShrink:0 }}>
            <i className="ri-delete-bin-line"/>
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:"#f5f3ff", border:"1px solid #ddd6fe", borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:ATM_PUR, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:"#4c1d95" }}>Onsite ATM data saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#7c3aed,#6d28d9)", borderRadius:14, padding:"16px 18px", marginBottom:14, boxShadow:"0 4px 12px rgba(124,58,237,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-bank-card-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName} — Onsite ATM</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)", marginTop:2 }}>UPS · Electrical Parameters · SLD · Load Sheet · Checklist</div>
          </div>
        </div>
      </div>

      {/* ── 1. UPS Details ── */}
      <div style={SEC_CARD}>
        {secHdr("ups","UPS Details","ri-battery-charge-line",`${upsUnits.length} UPS`)}
        {secOpen.ups && (
          <div style={{ padding:"14px" }}>
            {upsUnits.map((u, idx) => (
              <div key={u.id} style={{ marginBottom:12, border:"1px solid #e9d5ff", borderRadius:10, overflow:"hidden" }}>
                <div style={{ background:"#f5f3ff", padding:"8px 14px", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1px solid #e9d5ff" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ width:24, height:24, borderRadius:6, background:ATM_PUR, display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <span style={{ fontSize:12, fontWeight:900, color:"#fff" }}>{idx+1}</span>
                    </div>
                    <span style={{ fontSize:13, fontWeight:800, color:"#3b0764" }}>UPS {idx+1}</span>
                  </div>
                  {upsUnits.length > 1 && (
                    <button onClick={() => setUpsUnits(us => us.filter(x => x.id !== u.id))}
                      style={{ border:"none", background:"transparent", cursor:"pointer", color:"#ef4444", fontSize:12, fontWeight:700, display:"flex", alignItems:"center", gap:4 }}>
                      <i className="ri-delete-bin-line"/>Remove
                    </button>
                  )}
                </div>
                <div style={{ padding:"12px 14px", display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:10 }}>
                  <div><label style={LBL_ATM}>UPS Make</label><input value={u.make} onChange={e => updUPS(u.id,"make",e.target.value)} placeholder="e.g. APC" style={INP_ATM}/></div>
                  <div><label style={LBL_ATM}>Capacity (KVA)</label><input type="number" value={u.capacityKVA} onChange={e => updUPS(u.id,"capacityKVA",e.target.value)} placeholder="e.g. 1.5" style={INP_ATM}/></div>
                  <div><label style={LBL_ATM}>Battery Make</label><input value={u.batteryMake} onChange={e => updUPS(u.id,"batteryMake",e.target.value)} placeholder="e.g. Exide" style={INP_ATM}/></div>
                  <div><label style={LBL_ATM}>Capacity (Ah)</label><input type="number" value={u.batteryAh} onChange={e => updUPS(u.id,"batteryAh",e.target.value)} placeholder="e.g. 100" style={INP_ATM}/></div>
                  <div><label style={LBL_ATM}>No. of Batteries</label><input type="number" value={u.batteryNos} onChange={e => updUPS(u.id,"batteryNos",e.target.value)} placeholder="e.g. 2" style={INP_ATM}/></div>
                </div>
              </div>
            ))}
            {/* Add ATM UPS — removed in Edit mode */}
          </div>
        )}
      </div>

      {/* ── 2. Electrical Parameters at Panel (ATM) ── */}
      <div style={SEC_CARD}>
        {secHdr("elec","Electrical Parameters at Panel (ATM)","ri-plug-line")}
        {secOpen.elec && (
          <div style={{ padding:"14px" }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:10 }}>Current (A)</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:16 }}>
              <div><label style={LBL_ATM}>R Phase (A)</label><input type="number" value={crA} onChange={e => setCrA(e.target.value)} placeholder="0.0" style={{ ...INP_ATM, color:"#2563eb", fontWeight:600 }}/></div>
              <div><label style={LBL_ATM}>Y Phase (A)</label><input type="number" value={cyA} onChange={e => setCyA(e.target.value)} placeholder="0.0" style={{ ...INP_ATM, color:"#2563eb", fontWeight:600 }}/></div>
              <div><label style={LBL_ATM}>B Phase (A)</label><input type="number" value={cbA} onChange={e => setCbA(e.target.value)} placeholder="0.0" style={{ ...INP_ATM, color:"#2563eb", fontWeight:600 }}/></div>
              <div><label style={LBL_ATM}>Neutral (A)</label><input type="number" value={cnA} onChange={e => setCnA(e.target.value)} placeholder="0.0" style={{ ...INP_ATM, color:"#2563eb", fontWeight:600 }}/></div>
            </div>
            <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:10 }}>Earthing Voltage</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 2fr", gap:10 }}>
              <div><label style={LBL_ATM}>E-N Voltage (V)</label><input type="number" value={enV} onChange={e => setEnV(e.target.value)} placeholder="0.0" style={{ ...INP_ATM, color:"#dc2626", fontWeight:600 }}/></div>
              <div><label style={LBL_ATM}>Observations / Remarks</label><input value={enRem} onChange={e => setEnRem(e.target.value)} placeholder="Any observations…" style={INP_ATM}/></div>
            </div>
          </div>
        )}
      </div>

      {/* ── 3. Electrical Distribution Data for SLD (ATM) ── */}
      <div style={SEC_CARD}>
        {secHdr("sld","Electrical Distribution Data for SLD (ATM)","ri-node-tree")}
        {secOpen.sld && (
          <div style={{ padding:"14px" }}>
            <div style={{ fontSize:11, color:"#92400e", fontStyle:"italic", marginBottom:14, padding:"8px 12px", background:"#fffbeb", border:"1px solid #fde68a", borderRadius:8 }}>
              Anything not filled is considered not installed and will be left vacant in SLD.
            </div>

            {/* Incomer */}
            <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>Incomer Cable Size</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
              <div><label style={LBL_ATM}>SqMM</label><input value={sldSqmm} onChange={e => setSldSqmm(e.target.value)} placeholder="e.g. 16" style={INP_ATM}/></div>
              <div><label style={LBL_ATM}>Core</label><input value={sldCore} onChange={e => setSldCore(e.target.value)} placeholder="e.g. 4" style={INP_ATM}/></div>
            </div>

            {/* Main Power DB */}
            <div style={{ fontSize:11, fontWeight:700, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>Main Power DB</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:16 }}>
              <div><label style={LBL_ATM}>Amp (A)</label><input type="number" value={mainDbA} onChange={e => setMainDbA(e.target.value)} placeholder="e.g. 100" style={INP_ATM}/></div>
              <div><label style={LBL_ATM}>Pole</label><input type="number" value={mainDbPole} onChange={e => setMainDbPole(e.target.value)} placeholder="e.g. 4" style={INP_ATM}/></div>
            </div>

            <MCBRows rows={powerMcbs} setter={setPowerMcbs} label="Power MCB"/>
            <MCBRows rows={upsDbMcbs} setter={setUpsDbMcbs} label="UPS DB"/>

            {/* Photo prompt */}
            <div style={{ background:"#fefce8", border:"2px solid #fbbf24", borderRadius:10, padding:"12px 14px", marginTop:4 }}>
              <div style={{ fontSize:12, fontWeight:800, color:"#92400e", marginBottom:10, display:"flex", alignItems:"center", gap:6 }}>
                <i className="ri-camera-line" style={{ fontSize:15 }}/>PROMPT — Backroom Photo 1
              </div>
              <div style={{ width:200, height:110, borderRadius:8, border:"1.5px solid #e2e8f0", background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8 }}>
                <i className="ri-image-line" style={{ fontSize:28, color:"#94a3b8" }}/>
                <span style={{ fontSize:11, color:"#94a3b8", fontWeight:600 }}>Photo will appear here</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 4. ATM Load Sheet ── */}
      <div style={SEC_CARD}>
        {secHdr("load","ATM Load Sheet","ri-lightbulb-line", grand > 0 ? `${grand.toFixed(0)} W` : undefined)}
        {secOpen.load && (
          <div style={{ padding:"14px" }}>
            {loadGroups.map(group => {
              const gt = group.rows.reduce((a, r) => a + (parseFloat(r.nos)||0)*(parseFloat(r.watt)||0), 0);
              return (
                <div key={group.id} style={{ marginBottom:16 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:ATM_PUR, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8, display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:3, height:14, borderRadius:99, background:ATM_PUR }}/>
                    {group.label}
                    {gt > 0 && <span style={{ fontSize:11, fontWeight:800, color:"#16a34a", marginLeft:"auto" }}>{gt.toFixed(0)} W</span>}
                  </div>
                  {/* Column labels */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 80px 90px 80px 32px", gap:8, marginBottom:4, padding:"0 4px" }}>
                    <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase" }}>Equipment Type</div>
                    <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"center" }}>Nos.</div>
                    <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"center" }}>Watt (W)</div>
                    <div style={{ fontSize:10, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", textAlign:"right" }}>Total W</div>
                    <div/>
                  </div>
                  {group.rows.map(row => {
                    const tw = (parseFloat(row.nos)||0) * (parseFloat(row.watt)||0);
                    return (
                      <div key={row.id} style={{ display:"grid", gridTemplateColumns:"1fr 80px 90px 80px 32px", gap:8, alignItems:"center", marginBottom:7, padding:"8px 10px", background:tw>0?"#f0fdf4":"#fafafa", borderRadius:8, border:`1px solid ${tw>0?"#bbf7d0":"#f3f4f6"}` }}>
                        <select value={row.type} onChange={e => updLoadRow(group.id,row.id,"type",e.target.value)}
                          style={{ border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 8px", fontSize:12, color:row.type?"#111827":"#9ca3af", outline:"none", background:"#fff", fontWeight:600, width:"100%" }}>
                          <option value="">— Select type —</option>
                          {group.typeOptions.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                        <input type="number" min="0" value={row.nos} placeholder="0" onChange={e => updLoadRow(group.id,row.id,"nos",e.target.value)}
                          style={{ border:`1px solid ${parseFloat(row.nos)>0?"#86efac":"#e5e7eb"}`, borderRadius:7, padding:"7px 6px", fontSize:12, color:parseFloat(row.nos)>0?"#16a34a":"#9ca3af", outline:"none", textAlign:"center", width:"100%", boxSizing:"border-box", background:parseFloat(row.nos)>0?"#f0fdf4":"#fff" }}/>
                        <input type="number" min="0" value={row.watt} placeholder="W" onChange={e => updLoadRow(group.id,row.id,"watt",e.target.value)}
                          style={{ border:"1px solid #e5e7eb", borderRadius:7, padding:"7px 6px", fontSize:12, color:"#2563eb", outline:"none", textAlign:"center", width:"100%", boxSizing:"border-box", fontWeight:600 }}/>
                        <div style={{ fontSize:13, fontWeight:tw>0?800:400, color:tw>0?"#16a34a":"#d1d5db", textAlign:"right", paddingRight:4 }}>{tw>0?tw.toFixed(0):"—"}</div>
                        <button onClick={() => delLoadRow(group.id,row.id)} disabled={group.rows.length===1}
                          style={{ width:28, height:28, borderRadius:7, border:"1px solid #fecaca", background:group.rows.length===1?"#f9fafb":"#fff5f5", color:group.rows.length===1?"#d1d5db":"#ef4444", cursor:group.rows.length===1?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, flexShrink:0 }}>
                          <i className="ri-delete-bin-line"/>
                        </button>
                      </div>
                    );
                  })}
                  {/* Add Row — removed in Edit mode */}
                </div>
              );
            })}
            {grand > 0 && (
              <div style={{ background:"linear-gradient(135deg,#7c3aed,#6d28d9)", borderRadius:10, padding:"13px 16px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:12, fontWeight:700, color:"rgba(255,255,255,0.8)", textTransform:"uppercase", letterSpacing:"0.05em" }}>ATM Grand Total</span>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:22, fontWeight:900, color:"#fff", lineHeight:1 }}>{grand.toFixed(0)} W</div>
                  <div style={{ fontSize:11, color:"rgba(255,255,255,0.7)", marginTop:2 }}>{(grand/1000).toFixed(2)} kW</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── 5. ATM Checklist (questions) ── */}
      {ATM_QUESTIONS.length > 0 && (
        <div style={SEC_CARD}>
          {secHdr("qs","ATM Checklist","ri-questionnaire-line",`${qAnswered}/${qTotal}`)}
          {secOpen.qs && (
            <div style={{ padding:"12px 14px" }}>
              {ATM_QUESTIONS.map(q => (
                <QuestionCard key={q.id} q={q} ans={answers[q.id]} onAnswer={onAnswer}/>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:"linear-gradient(135deg,#7c3aed,#6d28d9)", color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(124,58,237,0.35)" }}>
          <i className="ri-save-line"/>Save ATM Data
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 11 — DG & Solar Details
// ═══════════════════════════════════════════════════════════════════════════════
interface DGSolarRow {
  id: string; make: string; capacityKVA: string;
  soundProof: "Yes" | "No" | ""; ownedHired: "Owned" | "Hired" | "";
  chargesPerMonth: string;
}
const newDGSolarRow = (): DGSolarRow => ({ id: uid(), make:"", capacityKVA:"", soundProof:"", ownedHired:"", chargesPerMonth:"" });

const MOCK_DG_SOLAR_ROWS: DGSolarRow[] = [
  { id:"dgs1", make:"Cummins", capacityKVA:"62.5", soundProof:"Yes", ownedHired:"Hired", chargesPerMonth:"28000" },
];

function DGSolarSection({ branchName }: { branchName: string }) {
  const [rows,      setRows]      = useState<DGSolarRow[]>(MOCK_DG_SOLAR_ROWS);
  const [solarKW,   setSolarKW]   = useState("25");
  const [saved,     setSaved]     = useState(false);

  const updRow = (id: string, field: keyof DGSolarRow, val: string) =>
    setRows(rs => rs.map(r => r.id !== id ? r : { ...r, [field]: val }));

  const amber  = "#b45309"; const amberBg = "#fffbeb"; const amberBorder = "#fde68a";
  const green  = "#16a34a"; const greenBg = "#f0fdf4"; const greenBorder = "#bbf7d0";
  const save   = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const LBL_DG: React.CSSProperties = { display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.05em" };
  const INP_DG: React.CSSProperties = { border:"1px solid #e5e7eb", borderRadius:8, padding:"8px 10px", fontSize:12, color:"#111827", outline:"none", width:"100%", boxSizing:"border-box", background:"#fff" };

  return (
    <div>
      {saved && (
        <div style={{ marginBottom:14, background:amberBg, border:`1px solid ${amberBorder}`, borderRadius:10, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
          <i className="ri-checkbox-circle-fill" style={{ color:amber, fontSize:18 }}/>
          <span style={{ fontSize:13, fontWeight:700, color:"#78350f" }}>DG & Solar details saved successfully</span>
        </div>
      )}

      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#b45309,#92400e)", borderRadius:14, padding:"16px 18px", marginBottom:14, boxShadow:"0 4px 12px rgba(180,83,9,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-sun-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName} — DG & Solar Details</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.75)", marginTop:2 }}>Diesel Generator specs & Solar installation capacity</div>
          </div>
        </div>
      </div>

      {/* ── DG Table ── */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:amberBg, borderBottom:`1px solid ${amberBorder}`, display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-settings-3-line" style={{ color:amber, fontSize:15 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#78350f" }}>DG Set Details</span>
        </div>
        <div style={{ padding:"14px" }}>
          {rows.map((r, idx) => (
            <div key={r.id} style={{ marginBottom:14, padding:"12px 14px", border:"1px solid #fde68a", borderRadius:10, background:"#fffbeb" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div style={{ width:24, height:24, borderRadius:6, background:amber, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <span style={{ fontSize:12, fontWeight:900, color:"#fff" }}>{idx+1}</span>
                  </div>
                  <span style={{ fontSize:13, fontWeight:800, color:"#78350f" }}>DG Set {idx+1}</span>
                </div>
                {/* Remove button hidden in edit mode */}
              </div>

              {/* Row 1: Make + Capacity */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
                <div><label style={LBL_DG}>DG Set Make</label><input value={r.make} onChange={e => updRow(r.id,"make",e.target.value)} placeholder="e.g. Kirloskar, Cummins" style={INP_DG}/></div>
                <div><label style={LBL_DG}>DG Set Capacity (KVA)</label><input type="number" value={r.capacityKVA} onChange={e => updRow(r.id,"capacityKVA",e.target.value)} placeholder="e.g. 62.5" style={INP_DG}/></div>
              </div>

              {/* Row 2: Sound Proof + Owned/Hired + Charges */}
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
                {/* Sound Proof */}
                <div>
                  <label style={LBL_DG}>Sound Proof</label>
                  <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden" }}>
                    {(["Yes","No"] as const).map((opt, i) => {
                      const sel = r.soundProof === opt;
                      return (
                        <button key={opt} onClick={() => updRow(r.id,"soundProof",opt)}
                          style={{ flex:1, padding:"8px", border:"none", borderRight:i===0?"1px solid #e5e7eb":"none", cursor:"pointer", fontSize:12, fontWeight:700, background:sel?(opt==="Yes"?"#16a34a":"#dc2626"):"#fff", color:sel?"#fff":(opt==="Yes"?"#16a34a":"#dc2626"), transition:"all 0.15s" }}>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Owned / Hired */}
                <div>
                  <label style={LBL_DG}>Owned / Hired</label>
                  <div style={{ display:"flex", border:"1px solid #e5e7eb", borderRadius:8, overflow:"hidden" }}>
                    {(["Owned","Hired"] as const).map((opt, i) => {
                      const sel = r.ownedHired === opt;
                      return (
                        <button key={opt} onClick={() => updRow(r.id,"ownedHired",opt)}
                          style={{ flex:1, padding:"8px", border:"none", borderRight:i===0?"1px solid #e5e7eb":"none", cursor:"pointer", fontSize:12, fontWeight:700, background:sel?"#2563eb":"#fff", color:sel?"#fff":"#2563eb", transition:"all 0.15s" }}>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Charges — only enabled if Hired */}
                <div>
                  <label style={LBL_DG}>
                    If Hired — Charges/Month (₹)
                    {r.ownedHired !== "Hired" && <span style={{ color:"#9ca3af", fontWeight:400, marginLeft:4 }}>(N/A)</span>}
                  </label>
                  <input type="number" value={r.chargesPerMonth}
                    disabled={r.ownedHired !== "Hired"}
                    onChange={e => updRow(r.id,"chargesPerMonth",e.target.value)}
                    placeholder="e.g. 25000"
                    style={{ ...INP_DG, background:r.ownedHired==="Hired"?"#fff":"#f9fafb", color:r.ownedHired==="Hired"?"#111827":"#9ca3af", cursor:r.ownedHired==="Hired"?"text":"not-allowed" }}/>
                </div>
              </div>
            </div>
          ))}

          {/* Add DG Set — removed in Edit mode */}
        </div>
      </div>

      {/* ── Solar Installation ── */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:greenBg, borderBottom:`1px solid ${greenBorder}`, display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-sun-line" style={{ color:green, fontSize:15 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#14532d" }}>Solar Installation</span>
        </div>
        <div style={{ padding:"14px" }}>
          <div style={{ display:"grid", gridTemplateColumns:"200px 1fr", gap:14, alignItems:"flex-end" }}>
            <div>
              <label style={{ ...LBL_DG, color:"#14532d" }}>Capacity (KW)</label>
              <input type="number" min="0" step="0.1" value={solarKW} onChange={e => setSolarKW(e.target.value)}
                placeholder="e.g. 10"
                style={{ ...INP_DG, border:`1px solid ${solarKW ? "#86efac" : "#e5e7eb"}`, background:solarKW?greenBg:"#fff", color:solarKW?"#16a34a":"#111827", fontWeight:solarKW?700:400 }}/>
            </div>
            <div style={{ padding:"10px 14px", background: solarKW ? greenBg : "#f9fafb", border:`1px solid ${solarKW?greenBorder:"#e5e7eb"}`, borderRadius:9 }}>
              <span style={{ fontSize:12, color:solarKW?"#15803d":"#9ca3af", fontWeight:solarKW?700:400 }}>
                {solarKW
                  ? `✓ Solar installation: ${solarKW} KW`
                  : "If not filled — assumed no solar installation at this branch"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Save */}
      <div style={{ display:"flex", justifyContent:"flex-end", marginTop:8 }}>
        <button onClick={save}
          style={{ padding:"13px 32px", borderRadius:10, border:"none", background:`linear-gradient(135deg,${amber},#92400e)`, color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:"0 4px 14px rgba(180,83,9,0.35)" }}>
          <i className="ri-save-line"/>Save DG & Solar Details
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 13 — Final Submit & Email
// ═══════════════════════════════════════════════════════════════════════════════
interface MiscPhoto { id: string; data: string; label: string; }

function FinalSubmitSection({ branchName }: { branchName: string }) {
  const [miscPhotos, setMiscPhotos] = useState<MiscPhoto[]>([]);
  const [email,      setEmail]      = useState("sbi.branch0042@sbi.co.in");
  const [sending,    setSending]    = useState(false);
  const [sent,       setSent]       = useState(false);
  const [emailError, setEmailError] = useState("");

  const addMiscPhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      setMiscPhotos(ps => [...ps, { id: uid(), data: e.target?.result as string, label: "" }]);
    };
    reader.readAsDataURL(file);
  };
  const removeMiscPhoto = (id: string) => setMiscPhotos(ps => ps.filter(p => p.id !== id));
  const setLabel = (id: string, label: string) =>
    setMiscPhotos(ps => ps.map(p => p.id !== id ? p : { ...p, label }));

  const validateEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const handleSend = () => {
    if (!email) { setEmailError("Please enter a branch email address."); return; }
    if (!validateEmail(email)) { setEmailError("Invalid email format."); return; }
    setEmailError(""); setSending(true);
    setTimeout(() => { setSending(false); setSent(true); }, 1800);
  };

  const slate = "#0f172a"; const slateMid = "#334155"; const slateBg = "#f8fafc"; const slateBorder = "#e2e8f0";

  const L: React.CSSProperties = { display:"block", fontSize:10, fontWeight:700, color:"#6b7280", marginBottom:4, textTransform:"uppercase", letterSpacing:"0.05em" };

  return (
    <div>
      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#0f172a,#1e293b)", borderRadius:14, padding:"16px 18px", marginBottom:14, boxShadow:"0 4px 12px rgba(15,23,42,0.3)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.12)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-send-plane-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName} — Final Step</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.65)", marginTop:2 }}>Optional additional photos · Email draft report to branch</div>
          </div>
        </div>
      </div>

      {/* ── Misc Additional Photos ── */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:slateBg, borderBottom:`1px solid ${slateBorder}`, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <i className="ri-image-add-line" style={{ color:slateMid, fontSize:15 }}/>
            <span style={{ fontSize:13, fontWeight:800, color:slate }}>Want to Add More Photos?</span>
          </div>
          <span style={{ fontSize:11, color:"#9ca3af", fontStyle:"italic" }}>Misc / Additional Photos — can skip if not applicable</span>
        </div>

        <div style={{ padding:"14px 16px" }}>
          {/* Photo grid */}
          {miscPhotos.length > 0 && (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(130px,1fr))", gap:10, marginBottom:14 }}>
              {miscPhotos.map(p => (
                <div key={p.id} style={{ borderRadius:10, overflow:"hidden", border:`1.5px solid ${slateBorder}`, background:"#fff" }}>
                  <div style={{ position:"relative", height:110 }}>
                    <img src={p.data} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                    <button onClick={() => removeMiscPhoto(p.id)}
                      style={{ position:"absolute", top:4, right:4, width:22, height:22, borderRadius:5, border:"none", background:"rgba(239,68,68,0.9)", color:"#fff", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11 }}>
                      <i className="ri-close-line"/>
                    </button>
                  </div>
                  <div style={{ padding:"6px 8px" }}>
                    <input value={p.label} onChange={e => setLabel(p.id, e.target.value)}
                      placeholder="Label (optional)"
                      style={{ width:"100%", border:"none", borderBottom:"1px solid #e5e7eb", outline:"none", fontSize:11, color:"#374151", padding:"2px 0", background:"transparent", boxSizing:"border-box" }}/>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Photo capture — edit mode placeholder */}
          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            {[0,1].map(i => (
              <div key={i} style={{ width:80, height:80, borderRadius:8, border:"1.5px solid #e2e8f0", background:"#f1f5f9", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:4 }}>
                <i className="ri-image-line" style={{ fontSize:20, color:"#94a3b8" }}/>
                <span style={{ fontSize:9, color:"#94a3b8", fontWeight:600 }}>Photo {i+1}</span>
              </div>
            ))}
          </div>
          <p style={{ fontSize:11, color:"#9ca3af", marginTop:10, fontStyle:"italic" }}>
            Additional photos will appear here — this section is optional.
          </p>
        </div>
      </div>

      {/* ── Email Draft Report ── */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:"#eff6ff", borderBottom:"1px solid #bfdbfe", display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-mail-send-line" style={{ color:"#2563eb", fontSize:15 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#1e3a8a" }}>Email Draft Report to Branch</span>
        </div>

        <div style={{ padding:"16px" }}>
          {sent ? (
            <div style={{ background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:10, padding:"16px 20px", display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:40, height:40, borderRadius:10, background:"#16a34a", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                <i className="ri-checkbox-circle-fill" style={{ color:"#fff", fontSize:20 }}/>
              </div>
              <div>
                <div style={{ fontSize:14, fontWeight:800, color:"#14532d" }}>Draft report sent successfully!</div>
                <div style={{ fontSize:12, color:"#15803d", marginTop:2 }}>Sent to <strong>{email}</strong></div>
              </div>
              <button onClick={() => { setSent(false); setEmail(""); }}
                style={{ marginLeft:"auto", border:"1px solid #86efac", background:"#fff", borderRadius:8, padding:"6px 14px", fontSize:12, fontWeight:700, color:"#16a34a", cursor:"pointer" }}>
                Send to Another
              </button>
            </div>
          ) : (
            <>
              <label style={L}>Branch Email ID</label>
              <div style={{ display:"flex", gap:10, alignItems:"flex-start" }}>
                <div style={{ flex:1 }}>
                  <input
                    type="email"
                    value={email}
                    onChange={e => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
                    placeholder="e.g. branch.code@sbi.co.in"
                    style={{ border:`1px solid ${emailError ? "#ef4444" : "#e5e7eb"}`, borderRadius:9, padding:"11px 14px", fontSize:13, color:"#111827", outline:"none", width:"100%", boxSizing:"border-box", background:"#fff" }}/>
                  {emailError && (
                    <span style={{ fontSize:11, color:"#ef4444", marginTop:4, display:"block" }}>{emailError}</span>
                  )}
                </div>
                <button onClick={handleSend} disabled={sending}
                  style={{ padding:"11px 28px", borderRadius:9, border:"none", background: sending ? "#93c5fd" : "#2563eb", color:"#fff", fontSize:13, fontWeight:800, cursor: sending ? "not-allowed" : "pointer", display:"flex", alignItems:"center", gap:8, flexShrink:0, boxShadow:"0 4px 12px rgba(37,99,235,0.35)", transition:"all 0.2s" }}>
                  {sending ? (
                    <><i className="ri-loader-4-line" style={{ animation:"spin 1s linear infinite" }}/>Sending…</>
                  ) : (
                    <><i className="ri-send-plane-fill"/>SEND</>
                  )}
                </button>
              </div>
              <p style={{ fontSize:11, color:"#9ca3af", marginTop:10 }}>
                A draft PDF report of this audit will be emailed to the branch for review before final submission.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 14 — Final Attendance Sheet Upload
// Photos are lifted to the page so Step 15 can show the handwritten note and
// branch layout as references. Rotation is stored per photo (W72) and must be
// applied by the backend when saving / rendering.
// ═══════════════════════════════════════════════════════════════════════════════
type Step14PhotoKey = "attendance" | "handwritten" | "layout";
interface Step14Photo { src: string | null; rotation: number }   // rotation: 0 | 90 | 180 | 270
type Step14Photos = Record<Step14PhotoKey, Step14Photo>;
const EMPTY_STEP14: Step14Photos = {
  attendance:  { src: null, rotation: 0 },
  handwritten: { src: null, rotation: 0 },
  layout:      { src: null, rotation: 0 },
};
const rotateBy = (deg: number, step: 90 | -90) => (deg + step + 360) % 360;

/** Image that stays inside its box at any quarter-turn rotation. */
function RotatedImage({ photo, alt, box }: { photo: Step14Photo; alt: string; box: number }) {
  const sideways = photo.rotation % 180 !== 0;
  return (
    <img src={photo.src ?? ""} alt={alt}
      style={{ maxWidth: sideways ? box : "100%", maxHeight: box, objectFit:"contain", transform:`rotate(${photo.rotation}deg)`, transition:"transform 0.2s ease" }}/>
  );
}

function Step14PhotoSlot({ index, label, hint, icon, photo, onChange, rotatable }: {
  index: number; label: string; hint: string; icon: string;
  photo: Step14Photo; onChange: (p: Step14Photo) => void; rotatable: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const blue = "#0369a1";
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => onChange({ src: ev.target?.result as string, rotation: 0 });
    reader.readAsDataURL(file);
  };
  const btn: React.CSSProperties = { display:"flex", alignItems:"center", gap:4, fontSize:11, fontWeight:700, border:"1px solid #e5e7eb", background:"#fff", color:"#374151", borderRadius:7, padding:"5px 9px", cursor:"pointer" };

  return (
    <div style={{ flex:"1 1 220px", minWidth:0 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
        <div style={{ width:30, height:30, borderRadius:8, background:blue, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <i className={icon} style={{ color:"#fff", fontSize:14 }}/>
        </div>
        <div>
          <div style={{ fontSize:12, fontWeight:800, color:"#0f172a" }}>{index}. {label}</div>
          <div style={{ fontSize:10, color:"#9ca3af" }}>{hint}</div>
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" onChange={pick} style={{ display:"none" }}/>
      {photo.src ? (
        <>
          <div style={{ height:220, border:"1px solid #bfdbfe", borderRadius:12, background:"#f8fafc", display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden" }}>
            <RotatedImage photo={photo} alt={label} box={200}/>
          </div>
          <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap" }}>
            {rotatable && (
              <>
                <button type="button" style={btn} onClick={() => onChange({ ...photo, rotation: rotateBy(photo.rotation, -90) })} aria-label={`Rotate ${label} left`}>
                  <i className="ri-anticlockwise-line"/>Rotate left
                </button>
                <button type="button" style={btn} onClick={() => onChange({ ...photo, rotation: rotateBy(photo.rotation, 90) })} aria-label={`Rotate ${label} right`}>
                  <i className="ri-clockwise-line"/>Rotate right
                </button>
              </>
            )}
            <button type="button" style={btn} onClick={() => inputRef.current?.click()}><i className="ri-refresh-line"/>Replace</button>
            <button type="button" style={{ ...btn, color:"#dc2626", borderColor:"#fecaca" }} onClick={() => onChange({ src:null, rotation:0 })} aria-label={`Remove ${label}`}>
              <i className="ri-delete-bin-line"/>
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          style={{ width:"100%", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, height:220, border:"2px dashed #bfdbfe", borderRadius:12, background:"#eff6ff", cursor:"pointer" }}>
          <i className="ri-image-add-line" style={{ fontSize:32, color:"#94a3b8" }}/>
          <span style={{ fontSize:11, color:"#64748b", fontWeight:600 }}>Not uploaded — click to upload</span>
        </button>
      )}
    </div>
  );
}

function AttendanceSheetSection({ branchName, photos, onChange }: {
  branchName: string; photos: Step14Photos; onChange: (next: Step14Photos) => void;
}) {
  const [submitted, setSubmitted] = useState(false);
  const blue = "#0369a1"; const blueBg = "#eff6ff"; const blueBorder = "#bfdbfe";
  const set = (key: Step14PhotoKey) => (p: Step14Photo) => onChange({ ...photos, [key]: p });

  const captured = (Object.keys(photos) as Step14PhotoKey[]).filter(k => photos[k].src).length;
  const ready = !!photos.attendance.src;   // signed attendance sheet is mandatory

  return (
    <div>
      {/* Header */}
      <div style={{ background:"linear-gradient(135deg,#0369a1,#0284c7)", borderRadius:14, padding:"16px 18px", marginBottom:14, boxShadow:"0 4px 12px rgba(3,105,161,0.35)" }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:"rgba(255,255,255,0.15)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className="ri-file-list-3-line" style={{ color:"#fff", fontSize:20 }}/>
          </div>
          <div>
            <div style={{ fontSize:15, fontWeight:900, color:"#fff" }}>{branchName} — Final Attendance Sheet</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.7)", marginTop:2 }}>Signed attendance sheet, auditor's handwritten note and hand-drawn branch layout</div>
          </div>
        </div>
      </div>

      {/* Photo card */}
      <div style={{ ...card, overflow:"hidden", marginBottom:14 }}>
        <div style={{ padding:"11px 16px", background:blueBg, borderBottom:`1px solid ${blueBorder}`, display:"flex", alignItems:"center", gap:8 }}>
          <i className="ri-camera-2-line" style={{ color:blue, fontSize:15 }}/>
          <span style={{ fontSize:13, fontWeight:800, color:"#1e3a8a" }}>Step 14 Photos</span>
          <span style={{ marginLeft:"auto", fontSize:11, color: ready ? "#16a34a" : "#f59e0b", fontWeight:700 }}>{captured} / 3 uploaded</span>
        </div>
        <div style={{ padding:"16px", display:"flex", gap:14, flexWrap:"wrap" }}>
          <Step14PhotoSlot index={1} label="Signed & Sealed Attendance Sheet" hint="Signed by branch staff & sealed — required" icon="ri-file-text-line"
            photo={photos.attendance} onChange={set("attendance")} rotatable/>
          <Step14PhotoSlot index={2} label="Handwritten Note" hint="Auditor's site remarks — reference only, not printed" icon="ri-draft-line"
            photo={photos.handwritten} onChange={set("handwritten")} rotatable/>
          <Step14PhotoSlot index={3} label="Branch Layout / SLD" hint="Hand-drawn floor plan or SLD sketch" icon="ri-map-2-line"
            photo={photos.layout} onChange={set("layout")} rotatable/>
        </div>
      </div>

      {/* Completion */}
      <div style={{ ...card, overflow:"hidden" }}>
        <div style={{ padding:"20px 18px", textAlign:"center" }}>
          {submitted ? (
            <div>
              <div style={{ width:56, height:56, borderRadius:16, background:"#16a34a", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 12px" }}>
                <i className="ri-checkbox-circle-fill" style={{ color:"#fff", fontSize:28 }}/>
              </div>
              <div style={{ fontSize:17, fontWeight:900, color:"#14532d", marginBottom:6 }}>Step 14 saved</div>
              <div style={{ fontSize:12, color:"#15803d" }}>Photos and their rotation are saved. Continue to Step 15 for recommendations.</div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize:15, fontWeight:800, color:"#0f172a", marginBottom:6 }}>{ready ? "Ready to save" : "Upload the signed attendance sheet to finish"}</div>
              <div style={{ fontSize:12, color:"#6b7280", marginBottom:16 }}>Rotate any sideways photo before saving — the saved orientation is used everywhere.</div>
              <button type="button" onClick={() => { if (ready) setSubmitted(true); }} disabled={!ready}
                style={{ padding:"13px 36px", borderRadius:10, border:"none", background: ready ? "#0369a1" : "#e5e7eb", color: ready ? "#fff" : "#9ca3af",
                  fontSize:14, fontWeight:800, cursor: ready ? "pointer" : "not-allowed", display:"inline-flex", alignItems:"center", gap:8 }}>
                <i className="ri-flag-2-fill"/>SAVE STEP 14
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STEP 15 — Recommendations & Findings  (web-only)
// ═══════════════════════════════════════════════════════════════════════════════
// Only LOW / MEDIUM / HIGH exist in this system (W70) — there is no CRITICAL level.
type RecRisk = "LOW" | "MEDIUM" | "HIGH";
const REC_RISKS: RecRisk[] = ["LOW", "MEDIUM", "HIGH"];
const REC_COLOR: Record<RecRisk,string> = { LOW:"#15803d", MEDIUM:"#b45309", HIGH:"#dc2626" };
const REC_BG:    Record<RecRisk,string> = { LOW:"#dcfce7", MEDIUM:"#fef3c7", HIGH:"#fee2e2" };

interface AutoRecItem  { id:string; sNo:number; shortName:string; text:string; risk:RecRisk; cost:string; visible:boolean; }
interface QRecItem     { id:string; step:string; question:string; answer:string; text:string; risk:RecRisk; visible:boolean; }
interface ManualRecItem { id:string; detail:string; risk:RecRisk; cost:string; }
interface ThermoImg    { id:string; title:string; dataUrl:string; fileName:string; }

const SEED_AUTO_RECS: AutoRecItem[] = [
  { id:"a1", sNo:1, shortName:"Wire Sizing Mismatch",   text:"Distribution cable is smaller than incomer. Upgrade cables to match incomer rating and prevent overloading.",           risk:"HIGH",     cost:"₹35,000–₹60,000", visible:true  },
  { id:"a2", sNo:2, shortName:"Old DB / MDB",            text:"Main DB is over 15 years old. Replace with a new MCB-based board with RCCB protection.",                                risk:"MEDIUM",   cost:"₹45,000–₹80,000", visible:true  },
  { id:"a3", sNo:3, shortName:"Busbar Required",         text:"Branch loads exceed 100A. Install copper busbar instead of parallel conductors to reduce fault risk.",                   risk:"HIGH",     cost:"₹25,000–₹45,000", visible:false },
  { id:"a4", sNo:4, shortName:"UPS Earthing Not OK",     text:"UPS output N-E voltage is 5–15V. Inspect and re-establish proper earth connection at UPS output.",                       risk:"MEDIUM",   cost:"₹8,000–₹20,000",  visible:true  },
];

const SEED_Q_RECS: QRecItem[] = [
  { id:"q1", step:"Step 3", question:"Is the earthing pit condition satisfactory?",   answer:"No — resistance >10Ω",        text:"Add water treatment or install a maintenance-free earth electrode. Target resistance <5Ω.",        risk:"HIGH",     visible:true  },
  { id:"q2", step:"Step 5", question:"Are all cable trays properly covered?",         answer:"Partial — 3 sections open",    text:"Install proper tray covers on all open sections to protect conductors from mechanical damage.",     risk:"MEDIUM",   visible:true  },
  { id:"q3", step:"Step 7", question:"Is signage present on all panels?",             answer:"No — DB labels missing",       text:"Apply voltage warning signs and circuit labels per IS:5578 on all distribution boards.",             risk:"LOW",      visible:true  },
  { id:"q4", step:"Step 9", question:"Is fire suppression system functional?",        answer:"CO₂ cylinder expired",         text:"Replace expired CO₂ cylinders immediately. Schedule quarterly inspection with licensed contractor.", risk:"HIGH", visible:true  },
];

function recUid() { return Math.random().toString(36).slice(2,9); }

function RecBadge({ risk }: { risk: RecRisk }) {
  return <span style={{ fontSize:10, fontWeight:700, letterSpacing:"0.06em", color:REC_COLOR[risk], background:REC_BG[risk], borderRadius:6, padding:"2px 8px", textTransform:"uppercase" as const }}>{risk}</span>;
}

function RecommendationsStep({ handwritten, layout }: { handwritten: Step14Photo; layout: Step14Photo }) {
  const [autoRecs,   setAutoRecs]   = useState<AutoRecItem[]>(SEED_AUTO_RECS);
  const [qRecs,      setQRecs]      = useState<QRecItem[]>(SEED_Q_RECS);
  const [manualRecs, setManualRecs] = useState<ManualRecItem[]>([]);
  const [thermos,    setThermos]    = useState<ThermoImg[]>([]);

  const [showManForm, setShowManForm] = useState(false);
  const [mDetail, setMDetail] = useState("");
  const [mRisk,   setMRisk]   = useState<RecRisk>("MEDIUM");
  const [mCost,   setMCost]   = useState("");

  const [showThermoForm, setShowThermoForm] = useState(false);
  const [tTitle,  setTTitle]  = useState("");
  const thermoRef = useRef<HTMLInputElement>(null);

  const [lightbox, setLightbox] = useState<Step14Photo | null>(null);
  const [saved, setSaved] = useState(false);

  const toggleAuto = (id: string) => setAutoRecs(p => p.map(r => r.id===id ? {...r, visible:!r.visible} : r));
  const toggleQ    = (id: string) => setQRecs(p => p.map(r => r.id===id ? {...r, visible:!r.visible} : r));

  const addManual = () => {
    if (!mDetail.trim()) return;
    setManualRecs(p => [...p, { id:recUid(), detail:mDetail.trim(), risk:mRisk, cost:mCost.trim() }]);
    setMDetail(""); setMRisk("MEDIUM"); setMCost(""); setShowManForm(false);
  };

  const handleThermoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !tTitle.trim()) return;
    const reader = new FileReader();
    reader.onload = ev => {
      if (ev.target?.result) {
        setThermos(p => [...p, { id:recUid(), title:tTitle.trim(), dataUrl:ev.target!.result as string, fileName:file.name }]);
        setTTitle(""); setShowThermoForm(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const C: React.CSSProperties = { background:"#fff", border:"1px solid #e5e7eb", borderRadius:14, padding:"16px 18px", marginBottom:14 };
  const SEC = (color: string, bg: string): React.CSSProperties => ({ fontSize:10, fontWeight:700, letterSpacing:"0.05em", color, background:bg, borderRadius:6, padding:"2px 8px" });
  const INP2: React.CSSProperties = { width:"100%", border:"1px solid #e5e7eb", borderRadius:8, padding:"8px 11px", fontSize:13, color:"#111827", background:"#fafafa", outline:"none", boxSizing:"border-box" as const };
  const PB2: React.CSSProperties  = { display:"inline-flex", alignItems:"center", gap:6, padding:"8px 16px", background:"#7c3aed", color:"#fff", border:"none", borderRadius:9, fontWeight:700, fontSize:13, cursor:"pointer" };
  const OB2: React.CSSProperties  = { display:"inline-flex", alignItems:"center", gap:6, padding:"7px 13px", background:"transparent", color:"#374151", border:"1px solid #e5e7eb", borderRadius:8, fontWeight:600, fontSize:12, cursor:"pointer" };

  const EyeBtn = ({ visible, onToggle }: { visible: boolean; onToggle: () => void }) => (
    <button onClick={onToggle} title={visible?"Hide from report":"Show on report"} style={{ width:30, height:30, border:"1px solid #e5e7eb", borderRadius:8, background:visible?"#dcfce7":"#f3f4f6", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:visible?"#16a34a":"#9ca3af", flexShrink:0 }}>
      <i className={visible?"ri-eye-line":"ri-eye-off-line"} style={{ fontSize:13 }}/>
    </button>
  );

  return (
    <div style={{ display:"grid", gridTemplateColumns:"1fr 280px", gap:18, alignItems:"start" }}>

      {/* ── LEFT ─────────────────────────────────────────────────────────── */}
      <div>

        {/* Web-only banner */}
        <div style={{ background:"#eff6ff", border:"1px solid #bfdbfe", borderRadius:10, padding:"9px 14px", display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <i className="ri-global-line" style={{ color:"#2563eb", fontSize:14 }}/>
          <span style={{ fontSize:11, color:"#1e40af" }}><strong>Step 15 — Web only.</strong> Review triggered recommendations, toggle report visibility, add manual findings and thermographic images.</span>
        </div>

        {/* AUTO RECOMMENDATIONS */}
        <div style={C}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
            <div style={{ width:26, height:26, borderRadius:7, background:"#dbeafe", display:"flex", alignItems:"center", justifyContent:"center" }}><i className="ri-flashlight-line" style={{ color:"#2563eb", fontSize:13 }}/></div>
            <span style={{ fontSize:13, fontWeight:800, color:"#111827" }}>Auto Recommendations</span>
            <span style={SEC("#2563eb","#dbeafe")}>{autoRecs.length} triggered</span>
            <span style={{ marginLeft:"auto", fontSize:10, color:"#9ca3af" }}>Eye = show/hide on report</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {autoRecs.map(r => (
              <div key={r.id} style={{ border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 12px", background:r.visible?"#fafafa":"#f3f4f6", opacity:r.visible?1:0.5, transition:"all 0.2s" }}>
                <div style={{ display:"flex", alignItems:"flex-start", gap:9 }}>
                  <span style={{ fontSize:10, fontWeight:700, color:"#9ca3af", minWidth:20, paddingTop:1 }}>#{r.sNo}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:4 }}>
                      <span style={{ fontSize:12, fontWeight:700, color:"#111827" }}>{r.shortName}</span>
                      <RecBadge risk={r.risk}/>
                      <span style={{ fontSize:11, color:"#9ca3af" }}>{r.cost}</span>
                    </div>
                    <p style={{ fontSize:12, color:"#4b5563", margin:0, lineHeight:1.6 }}>{r.text}</p>
                  </div>
                  <EyeBtn visible={r.visible} onToggle={() => toggleAuto(r.id)}/>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* QUESTION-BASED RECOMMENDATIONS */}
        <div style={C}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
            <div style={{ width:26, height:26, borderRadius:7, background:"#fef9c3", display:"flex", alignItems:"center", justifyContent:"center" }}><i className="ri-questionnaire-line" style={{ color:"#b45309", fontSize:13 }}/></div>
            <span style={{ fontSize:13, fontWeight:800, color:"#111827" }}>Question-Based Recommendations</span>
            <span style={SEC("#b45309","#fef9c3")}>{qRecs.length} triggered</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {qRecs.map(r => (
              <div key={r.id} style={{ border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 12px", background:r.visible?"#fafafa":"#f3f4f6", opacity:r.visible?1:0.5, transition:"all 0.2s" }}>
                <div style={{ display:"flex", alignItems:"flex-start", gap:9 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:4, flexWrap:"wrap" as const }}>
                      <span style={{ fontSize:10, fontWeight:700, color:"#0891b2", background:"#ecfeff", borderRadius:5, padding:"2px 6px" }}>{r.step}</span>
                      <span style={{ fontSize:12, fontWeight:600, color:"#111827" }}>{r.question}</span>
                      <RecBadge risk={r.risk}/>
                    </div>
                    <div style={{ fontSize:11, color:"#dc2626", fontWeight:600, marginBottom:4, display:"flex", alignItems:"center", gap:4 }}><i className="ri-alert-line" style={{ fontSize:11 }}/>{r.answer}</div>
                    <p style={{ fontSize:12, color:"#4b5563", margin:0, lineHeight:1.6 }}>{r.text}</p>
                  </div>
                  <EyeBtn visible={r.visible} onToggle={() => toggleQ(r.id)}/>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MANUAL RECOMMENDATIONS */}
        <div style={C}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ width:26, height:26, borderRadius:7, background:"#f3e8ff", display:"flex", alignItems:"center", justifyContent:"center" }}><i className="ri-edit-box-line" style={{ color:"#7c3aed", fontSize:13 }}/></div>
              <span style={{ fontSize:13, fontWeight:800, color:"#111827" }}>Manual Recommendations</span>
              {manualRecs.length>0 && <span style={SEC("#7c3aed","#f3e8ff")}>{manualRecs.length}</span>}
            </div>
            <button onClick={() => setShowManForm(v=>!v)} style={PB2}>
              <i className={showManForm?"ri-close-line":"ri-add-line"}/>{showManForm?"Cancel":"Add"}
            </button>
          </div>

          {showManForm && (
            <div style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:10, padding:"12px 14px", marginBottom:12 }}>
              <div style={{ marginBottom:8 }}>
                <label style={{ fontSize:10, fontWeight:700, color:"#6b7280", display:"block", marginBottom:4, textTransform:"uppercase" as const }}>Recommendation Detail *</label>
                <textarea value={mDetail} onChange={e=>setMDetail(e.target.value)} placeholder="Describe the finding and corrective action…" rows={3}
                  style={{ ...INP2, resize:"vertical" as const, lineHeight:1.6 }}/>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
                <div>
                  <label style={{ fontSize:10, fontWeight:700, color:"#6b7280", display:"block", marginBottom:4, textTransform:"uppercase" as const }}>Risk Category *</label>
                  <select value={mRisk} onChange={e=>setMRisk(e.target.value as RecRisk)} style={{ ...INP2, cursor:"pointer" }}>
                    {REC_RISKS.map(r=><option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize:10, fontWeight:700, color:"#6b7280", display:"block", marginBottom:4, textTransform:"uppercase" as const }}>Estimated Cost</label>
                  <input type="text" value={mCost} onChange={e=>setMCost(e.target.value)} placeholder="e.g. ₹15,000–₹25,000" style={INP2}/>
                </div>
              </div>
              <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
                <button onClick={()=>setShowManForm(false)} style={OB2}>Cancel</button>
                <button onClick={addManual} disabled={!mDetail.trim()} style={{ ...PB2, opacity:mDetail.trim()?1:0.5 }}><i className="ri-add-line"/>Add</button>
              </div>
            </div>
          )}

          {manualRecs.length===0 && !showManForm && (
            <div style={{ textAlign:"center", padding:"16px 0", color:"#9ca3af", fontSize:12 }}>
              <i className="ri-edit-box-line" style={{ fontSize:24, display:"block", marginBottom:4, opacity:0.3 }}/>No manual recommendations yet
            </div>
          )}
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {manualRecs.map((r,i) => (
              <div key={r.id} style={{ border:"1px solid #e5e7eb", borderRadius:10, padding:"10px 12px", background:"#fafafa" }}>
                <div style={{ display:"flex", alignItems:"flex-start", gap:9 }}>
                  <span style={{ fontSize:10, fontWeight:700, color:"#7c3aed", minWidth:20, paddingTop:1 }}>M{i+1}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ display:"flex", gap:7, alignItems:"center", marginBottom:4 }}><RecBadge risk={r.risk}/>{r.cost&&<span style={{ fontSize:11, color:"#9ca3af" }}>{r.cost}</span>}</div>
                    <p style={{ fontSize:12, color:"#374151", margin:0, lineHeight:1.6 }}>{r.detail}</p>
                  </div>
                  <button onClick={()=>setManualRecs(p=>p.filter(x=>x.id!==r.id))} style={{ width:26, height:26, border:"1px solid #fecaca", borderRadius:7, background:"#fff5f5", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", color:"#dc2626" }}>
                    <i className="ri-delete-bin-line" style={{ fontSize:12 }}/>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* THERMOGRAPHIC IMAGES */}
        <div style={C}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ width:26, height:26, borderRadius:7, background:"#fff7ed", display:"flex", alignItems:"center", justifyContent:"center" }}><i className="ri-temp-hot-line" style={{ color:"#ea580c", fontSize:13 }}/></div>
              <span style={{ fontSize:13, fontWeight:800, color:"#111827" }}>Thermographic Images</span>
              {thermos.length>0 && <span style={SEC("#ea580c","#fff7ed")}>{thermos.length}</span>}
            </div>
            <button onClick={()=>setShowThermoForm(v=>!v)} style={OB2}>
              <i className={showThermoForm?"ri-close-line":"ri-add-line"}/>{showThermoForm?"Cancel":"Add Image"}
            </button>
          </div>
          {showThermoForm && (
            <div style={{ background:"#f9fafb", border:"1px solid #e5e7eb", borderRadius:10, padding:"12px 14px", marginBottom:12 }}>
              <div style={{ marginBottom:8 }}>
                <label style={{ fontSize:10, fontWeight:700, color:"#6b7280", display:"block", marginBottom:4, textTransform:"uppercase" as const }}>Image Title *</label>
                <input type="text" value={tTitle} onChange={e=>setTTitle(e.target.value)} placeholder="e.g. Main LT Panel — Phase R cable joint" style={INP2}/>
              </div>
              <div onClick={()=>tTitle.trim()&&thermoRef.current?.click()} style={{ border:`2px dashed ${tTitle.trim()?"#ea580c":"#e5e7eb"}`, borderRadius:10, padding:"16px", textAlign:"center" as const, cursor:tTitle.trim()?"pointer":"not-allowed", background:"#fafafa", opacity:tTitle.trim()?1:0.6 }}>
                <i className="ri-upload-cloud-line" style={{ fontSize:22, color:"#ea580c", display:"block", marginBottom:4 }}/>
                <span style={{ fontSize:11, color:"#9ca3af" }}>{tTitle.trim()?"Click to browse thermographic image":"Enter a title first"}</span>
                <input ref={thermoRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleThermoUpload}/>
              </div>
            </div>
          )}
          {thermos.length===0 && !showThermoForm && (
            <div style={{ textAlign:"center", padding:"16px 0", color:"#9ca3af", fontSize:12 }}>
              <i className="ri-temp-hot-line" style={{ fontSize:24, display:"block", marginBottom:4, opacity:0.3 }}/>No thermographic images uploaded
            </div>
          )}
          {thermos.length>0 && (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(140px,1fr))", gap:10 }}>
              {thermos.map(img=>(
                <div key={img.id} style={{ border:"1px solid #e5e7eb", borderRadius:10, overflow:"hidden" }}>
                  <div style={{ position:"relative", width:"100%", paddingBottom:"75%" }}>
                    <img src={img.dataUrl} alt={img.title} style={{ position:"absolute", top:0, left:0, width:"100%", height:"100%", objectFit:"cover" as const }}/>
                    <button onClick={()=>setThermos(p=>p.filter(x=>x.id!==img.id))} style={{ position:"absolute", top:4, right:4, width:22, height:22, borderRadius:5, border:"none", background:"rgba(220,38,38,0.85)", color:"#fff", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <i className="ri-delete-bin-line" style={{ fontSize:11 }}/>
                    </button>
                  </div>
                  <div style={{ padding:"6px 8px" }}>
                    <div style={{ fontSize:11, fontWeight:700, color:"#111827" }}>{img.title}</div>
                    <div style={{ fontSize:10, color:"#9ca3af" }}>{img.fileName}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary + Save */}
        <div style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:12, padding:"12px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap" as const, gap:10 }}>
          <div style={{ display:"flex", gap:18 }}>
            {[
              { label:"Auto",    count:`${autoRecs.filter(r=>r.visible).length}/${autoRecs.length}`,   color:"#2563eb" },
              { label:"Q-Based", count:`${qRecs.filter(r=>r.visible).length}/${qRecs.length}`,         color:"#b45309" },
              { label:"Manual",  count:manualRecs.length,                                               color:"#7c3aed" },
              { label:"Thermo",  count:thermos.length,                                                  color:"#ea580c" },
            ].map(s=>(
              <div key={s.label} style={{ textAlign:"center" }}>
                <div style={{ fontSize:17, fontWeight:800, color:s.color }}>{s.count}</div>
                <div style={{ fontSize:10, color:"#9ca3af", fontWeight:600 }}>{s.label}</div>
              </div>
            ))}
          </div>
          <button onClick={()=>{ setSaved(true); setTimeout(()=>setSaved(false),3000); }} style={PB2}>
            <i className="ri-save-line"/>{saved?"Saved!":"Save Step 15"}
          </button>
        </div>

      </div>{/* end left */}

      {/* ── RIGHT SIDE PANEL: Step 14 references (W73) — never printed in the PDF (W53) ── */}
      <div style={{ position:"sticky", top:80, display:"flex", flexDirection:"column", gap:12 }}>
        {([
          { key:"handwritten", title:"Handwritten Remark", icon:"ri-draft-line",  photo: handwritten },
          { key:"layout",      title:"Branch Layout / SLD", icon:"ri-map-2-line", photo: layout },
        ] as const).map(ref => (
          <div key={ref.key} style={{ background:"#fff", border:"1px solid #e5e7eb", borderRadius:14, overflow:"hidden" }}>
            <div style={{ background:"#1e293b", padding:"10px 14px", display:"flex", alignItems:"center", gap:8 }}>
              <i className={ref.icon} style={{ color:"#fbbf24", fontSize:15 }}/>
              <span style={{ fontSize:12, fontWeight:700, color:"#fff" }}>{ref.title}</span>
              <span style={{ marginLeft:"auto", fontSize:10, color:"rgba(255,255,255,0.5)", fontWeight:500 }}>From Step 14</span>
            </div>
            <div style={{ padding:"12px" }}>
              {ref.photo.src ? (
                <button type="button" onClick={() => setLightbox(ref.photo)} aria-label={`Enlarge ${ref.title}`}
                  style={{ width:"100%", position:"relative", borderRadius:10, overflow:"hidden", border:"1px solid #e2e8f0", cursor:"zoom-in", background:"#f8fafc", height:230, display:"flex", alignItems:"center", justifyContent:"center", padding:0 }}>
                  <RotatedImage photo={ref.photo} alt={ref.title} box={220}/>
                  <span style={{ position:"absolute", bottom:0, left:0, right:0, background:"rgba(0,0,0,0.5)", padding:"6px 10px", display:"flex", alignItems:"center", gap:5, color:"#fff", fontSize:11, fontWeight:600 }}>
                    <i className="ri-zoom-in-line" style={{ fontSize:13 }}/>Click to enlarge
                  </span>
                </button>
              ) : (
                <div style={{ border:"2px dashed #cbd5e1", borderRadius:10, padding:"22px 12px", textAlign:"center" as const, background:"#f8fafc" }}>
                  <i className="ri-image-line" style={{ fontSize:24, color:"#94a3b8", display:"block", marginBottom:4 }}/>
                  <span style={{ fontSize:11, color:"#94a3b8" }}>{ref.title} not uploaded in Step 14.</span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div style={{ fontSize:10, color:"#9ca3af", lineHeight:1.6, padding:"0 4px" }}>
          Reference only — these photos help you write recommendations and are not printed in the report.
        </div>
      </div>{/* end right */}

      {/* Lightbox */}
      {lightbox?.src && (
        <div onClick={() => setLightbox(null)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.85)", zIndex:9999, display:"flex", alignItems:"center", justifyContent:"center", cursor:"zoom-out" }}>
          <div style={{ position:"relative", width:"86vmin", height:"86vmin", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <img src={lightbox.src} alt="Step 14 reference enlarged"
              style={{ maxWidth: lightbox.rotation % 180 ? "86vmin" : "90vw", maxHeight:"86vmin", objectFit:"contain" as const, borderRadius:10, transform:`rotate(${lightbox.rotation}deg)` }}/>
            <button onClick={() => setLightbox(null)} aria-label="Close" style={{ position:"absolute", top:-12, right:-12, width:30, height:30, borderRadius:"50%", background:"#fff", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, fontWeight:700 }}>×</button>
          </div>
        </div>
      )}

    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT PAGE — Multi-Step Audit Form
// ═══════════════════════════════════════════════════════════════════════════════
const MOCK_BRANCH_DATA: BranchData = {
  bankCode: BANK_LIST[0].code,
  ifscSuffix: "0000519",
  ifscData: {
    BRANCH:"HET BHOPAL", ADDRESS:"H.E.T. BHOPAL, PIPLANI BHOPAL, MADHYA PRADESH, PIN 462021",
    CITY:"BHOPAL", DISTRICT:"BHOPAL", STATE:"MADHYA PRADESH",
    MICR:"462002011", CONTACT:"", BANK:BANK_LIST[0].name, BANKCODE:BANK_LIST[0].code,
    IFSC:"SBIN0000519", CENTRE:"", ISO3166:"",
  },
  gps:{ lat:23.2286, lng:77.4087 },
  htlt:"LT", sld:"Yes", circle:"", rbo:"", branchType:"Urban", openingYear:"", floors:"", branchStatus:"Active",
};

export default function AuditFormPage() {
  const [currentStep, setCurrentStep] = useState<Step>("capture-branch");
  const [branchData, setBranchData]   = useState<BranchData | null>(MOCK_BRANCH_DATA);
  const [completedSteps, setCompletedSteps] = useState<Set<Step>>(new Set());
  // Step 14 photos lifted so Step 15 can show the handwritten note + branch layout
  const [step14, setStep14] = useState<Step14Photos>(EMPTY_STEP14);
  // UPS Q answers lifted here so Questionnaire step can show pre-fills
  // Edit mode: pre-seed from MOCK_Q_ANSWERS so UPS-link banners render correctly
  const [upsQAnswers, setUpsQAnswers] = useState<Record<number, string>>(
    Object.fromEntries(Object.entries(MOCK_Q_ANSWERS).map(([no, v]) => [Number(no), v.answer]))
  );
  const onUpsQAnswer = (no: number, answer: string) =>
    setUpsQAnswers(prev => ({ ...prev, [no]: answer }));

  const currentIdx = STEPS.findIndex(s => s.id === currentStep);

  // ── TESTING MODE: all steps freely navigable ──────────────────────────────
  const goToStep = (stepId: Step) => {
    setCurrentStep(stepId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNext = () => {
    const next = STEPS[currentIdx + 1];
    if (next) goToStep(next.id);
  };

  const handleBranchComplete = (data: BranchData) => {
    setBranchData(data);
    setCompletedSteps(prev => new Set([...prev, "capture-branch"]));
    goToStep("branch-photo");
  };

  const branchDisplayName = branchData?.ifscData
    ? `${BANK_LIST.find(b=>b.code===branchData.bankCode)?.name?.split(" ").slice(0,2).join(" ")} — ${branchData.ifscData.BRANCH}`
    : "Branch not yet captured";

  const active = STEPS.find(s => s.id === currentStep)!;

  return (
    <div style={{ padding:"24px 0" }}>

      {/* Page header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
        <div>
          <h4 style={{ fontSize:22, fontWeight:800, color:"#111827", margin:0 }}>Audit Form</h4>
          <div style={{ fontSize:12, color:"#9ca3af", marginTop:3 }}>
            Dashboard / Audits / <span style={{ color:active.color, fontWeight:600 }}>Edit Audit</span>
          </div>
        </div>
        {branchData && (
          <div style={{ fontSize:12, fontWeight:700, color:"#6b7280", background:"#f3f4f6", borderRadius:8, padding:"6px 14px", display:"flex", alignItems:"center", gap:6 }}>
            <i className="ri-building-2-line"/>{branchDisplayName}
          </div>
        )}
      </div>

      {/* ── Step Indicator ──────────────────────────────────────────────────── */}
      <div style={{ display:"flex", gap:0, marginBottom:28, position:"relative" }}>
        {STEPS.map((step, idx) => {
            const isDone    = completedSteps.has(step.id);
          const isCurrent = step.id === currentStep;
          const canClick  = true; // testing mode — all steps freely accessible

          return (
            <React.Fragment key={step.id}>
              <button
                onClick={() => canClick && goToStep(step.id)}
                style={{
                  flex:1, border:"1px solid #e5e7eb",
                  borderRadius: idx===0 ? "12px 0 0 12px" : idx===STEPS.length-1 ? "0 12px 12px 0" : "0",
                  borderRight: idx<STEPS.length-1 ? "none" : "1px solid #e5e7eb",
                  padding:"12px 10px", cursor: canClick ? "pointer" : "not-allowed",
                  outline:"none", transition:"all 0.15s",
                  background: isCurrent ? `${step.color}10` : isDone ? "#f0fdf4" : "#fff",
                  borderTop: isCurrent ? `3px solid ${step.color}` : isDone ? "3px solid #16a34a" : "3px solid transparent",
                  boxShadow: isCurrent ? "0 2px 8px rgba(0,0,0,0.08)" : "0 1px 3px rgba(0,0,0,0.04)",
                  position:"relative",
                }}
              >
                <div style={{ display:"flex", alignItems:"center", gap:8, justifyContent:"center" }}>
                  <div style={{
                    width:26, height:26, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0,
                    background: isDone ? "#16a34a" : isCurrent ? step.color : "#e5e7eb",
                  }}>
                    {isDone
                      ? <i className="ri-check-line" style={{ color:"#fff", fontSize:13, fontWeight:900 }}/>
                      : isCurrent
                        ? <i className={step.icon} style={{ color:"#fff", fontSize:13 }}/>
                        : <span style={{ fontSize:11, fontWeight:800, color:"#9ca3af" }}>{idx+1}</span>
                    }
                  </div>
                  <div style={{ textAlign:"left" }}>
                    <div style={{ fontSize:11, fontWeight:800, color: isCurrent ? step.color : isDone ? "#16a34a" : "#9ca3af", lineHeight:1.2 }}>{step.shortLabel}</div>
                    <div style={{ fontSize:10, color:"#9ca3af", marginTop:1, display: isCurrent ? "block" : "none" }}>{step.desc}</div>
                  </div>
                </div>
              </button>
            </React.Fragment>
          );
        })}
      </div>

      {/* ── Active Step Header ───────────────────────────────────────────────── */}
      <div style={{ background:"#fff", borderRadius:12, border:"1px solid #e5e7eb", padding:"16px 20px", marginBottom:20, display:"flex", alignItems:"center", justifyContent:"space-between", boxShadow:"0 1px 3px rgba(0,0,0,0.05)", borderLeft:`4px solid ${active.color}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:40, height:40, borderRadius:10, background:`${active.color}15`, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <i className={active.icon} style={{ fontSize:20, color:active.color }}/>
          </div>
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:9, fontWeight:800, color:active.color, background:`${active.color}15`, borderRadius:20, padding:"2px 9px", textTransform:"uppercase", letterSpacing:"0.06em" }}>Step {currentIdx+1} of {STEPS.length}</span>
            </div>
            <div style={{ fontSize:16, fontWeight:900, color:"#111827", marginTop:3 }}>{active.label}</div>
            <div style={{ fontSize:12, color:"#9ca3af", marginTop:1 }}>{active.desc}</div>
          </div>
        </div>
        {/* Back nav */}
        {currentIdx > 0 && (
          <button
            onClick={() => goToStep(STEPS[currentIdx-1].id)}
            style={{ fontSize:12, fontWeight:700, color:"#6b7280", background:"#f3f4f6", border:"none", borderRadius:8, padding:"7px 14px", cursor:"pointer", display:"flex", alignItems:"center", gap:5 }}>
            <i className="ri-arrow-left-line"/>Back
          </button>
        )}
      </div>

      {/* ── Step Content ──────────────────────────────────────────────────────── */}
      {currentStep === "capture-branch" && (
        <CaptureBranchStep onComplete={handleBranchComplete} />
      )}
      {currentStep === "branch-photo" && (
        <BranchPhotoSection
          branchName={branchDisplayName}
          onContinue={() => { setCompletedSteps(prev => new Set([...prev, "branch-photo"])); goNext(); }}
        />
      )}
      {currentStep === "meter-details" && (
        <MeterDetailsSection branchName={branchDisplayName} />
      )}
      {currentStep === "load-sheet" && (
        <LoadSheetSection branchName={branchDisplayName} />
      )}
      {currentStep === "final-submit" && (
        <FinalSubmitSection branchName={branchDisplayName} />
      )}
      {currentStep === "attendance-sheet" && (
        <AttendanceSheetSection branchName={branchDisplayName} photos={step14} onChange={setStep14} />
      )}
      {currentStep === "ups-parameters" && (
        <UPSParametersSection branchName={branchDisplayName} />
      )}
      {currentStep === "ups-sld" && (
        <UPSSLDSection branchName={branchDisplayName} />
      )}
      {currentStep === "ups-questionnaire" && (
        <UPSQuestionnaireSection branchName={branchDisplayName} onAnswerChange={onUpsQAnswer} />
      )}
      {currentStep === "electrical-parameters" && (
        <ElectricalParametersSection branchName={branchDisplayName} />
      )}
      {currentStep === "elec-sld" && (
        <ElecSLDSection branchName={branchDisplayName} />
      )}
      {currentStep === "questionnaire" && (
        <QuestionnaireSection branchName={branchDisplayName} upsQAnswers={upsQAnswers} />
      )}
      {currentStep === "onsite-atm" && (
        <OnsiteATMSection branchName={branchDisplayName} />
      )}
      {currentStep === "dg-solar" && (
        <DGSolarSection branchName={branchDisplayName} />
      )}
      {currentStep === "recommendations" && (
        <RecommendationsStep handwritten={step14.handwritten} layout={step14.layout} />
      )}

      {/* ── Next Step Navigation (not capture-branch, branch-photo, attendance-sheet or the final recommendations step) */}
      {currentStep !== "capture-branch" && currentStep !== "branch-photo" && currentStep !== "attendance-sheet" && currentStep !== "recommendations" && (
        <div style={{ display:"flex", justifyContent:"flex-end", marginTop:20 }}>
          <button
            onClick={() => { setCompletedSteps(prev => new Set([...prev, currentStep])); goNext(); }}
            style={{ padding:"12px 28px", borderRadius:10, border:"none", background:active.color, color:"#fff", fontSize:13, fontWeight:800, cursor:"pointer", display:"flex", alignItems:"center", gap:8, boxShadow:`0 4px 14px ${active.color}55` }}>
            <i className="ri-arrow-right-line"/>Next — {STEPS[currentIdx+1]?.label}
          </button>
        </div>
      )}

      {/* Spin animation */}
      <style>{`
        @keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { -webkit-appearance:none; margin:0 }
        input[type=number] { -moz-appearance:textfield }
      `}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATABASE SCHEMA — UPS Parameters (Step 3)
// For developer reference. All tables use PostgreSQL + Prisma ORM.
// branch_unique_id is the UUID from the `branches` table and is the
// primary foreign key linking every audit record back to the branch.
// ═══════════════════════════════════════════════════════════════════════════════

/*
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  ENTITY RELATIONSHIP OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  branches (existing)
    └── audit_sessions          [1 branch : many audit sessions]
          └── audit_ups_units   [1 session : many UPS units]

  branch_unique_id flows through EVERY table so that any record can be
  directly queried by branch without joining through audit_sessions.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  POSTGRESQL — RAW SQL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

-- ── ENUMS ───────────────────────────────────────────────────────────────────

CREATE TYPE ups_type_enum      AS ENUM ('Branch', 'ATM');
CREATE TYPE ups_device_enum    AS ENUM ('UPS', 'Inverter');
CREATE TYPE ups_phase_enum     AS ENUM ('1-Phase', '3-Phase');
CREATE TYPE audit_status_enum  AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED', 'SUBMITTED', 'APPROVED', 'REJECTED');

-- ── audit_sessions ───────────────────────────────────────────────────────────
-- One row per audit visit to a branch.
-- All step data (UPS, Electrical, Meters, Questionnaire…) hangs off this table.

CREATE TABLE audit_sessions (
  id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_unique_id  UUID          NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  auditor_id        UUID          NOT NULL REFERENCES users(id),
  audit_date        DATE          NOT NULL,
  status            audit_status_enum NOT NULL DEFAULT 'DRAFT',

  -- GPS at time of audit (from Step 1 GPS capture)
  audit_lat         DOUBLE PRECISION,
  audit_lng         DOUBLE PRECISION,

  -- Timestamps
  submitted_at      TIMESTAMPTZ,
  approved_at       TIMESTAMPTZ,
  approved_by       UUID          REFERENCES users(id),
  created_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ   -- soft delete
);

CREATE INDEX idx_audit_sessions_branch   ON audit_sessions(branch_unique_id);
CREATE INDEX idx_audit_sessions_auditor  ON audit_sessions(auditor_id);
CREATE INDEX idx_audit_sessions_date     ON audit_sessions(audit_date);
CREATE INDEX idx_audit_sessions_status   ON audit_sessions(status);

-- ── audit_ups_units ──────────────────────────────────────────────────────────
-- One row per UPS/Inverter unit captured during the audit.
-- A branch may have multiple UPS units (UPS 1, UPS 2 …).
-- UPS 1 (unit_index = 1) TYPE is always 'Branch'.
-- UPS 2+ can be 'Branch' or 'ATM'.

CREATE TABLE audit_ups_units (
  id                    UUID          PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Reference keys
  audit_session_id      UUID          NOT NULL REFERENCES audit_sessions(id) ON DELETE CASCADE,
  branch_unique_id      UUID          NOT NULL REFERENCES branches(id),        -- denormalised for fast branch queries

  -- Identity / ordering
  unit_index            SMALLINT      NOT NULL DEFAULT 1,                       -- 1-based display order
  unit_name             VARCHAR(50)   NOT NULL DEFAULT 'UPS 1',                 -- editable label e.g. "UPS 1", "UPS 2"

  -- Classification (Step 3 header dropdowns)
  ups_type              ups_type_enum,                                          -- Branch | ATM
  device_type           ups_device_enum,                                        -- UPS | Inverter

  -- ── Spec Table ─────────────────────────────────────────────────────────────
  make                  VARCHAR(100),                                            -- UPS/Inverter Make   e.g. "APC", "Emerson"
  capacity_kva          NUMERIC(10,3),                                           -- Capacity in KVA     e.g. 10.000
  phase_type            ups_phase_enum,                                          -- 1-Phase | 3-Phase   drives reading table layout
  battery_make          VARCHAR(100),                                            -- Make of Batteries   e.g. "Exide", "Amara Raja"
  battery_capacity_ah   NUMERIC(8,2),                                            -- Battery capacity Ah e.g. 42.00
  battery_count         SMALLINT,                                                -- Number of batteries e.g. 8

  -- UPS spec photo (stored as S3/MinIO object key; resolve to URL via CDN)
  spec_photo_key        TEXT,                                                    -- e.g. "audits/{session_id}/ups/{id}/spec.jpg"

  -- ── Readings — SHARED (both 1-Phase and 3-Phase) ──────────────────────────
  -- Input side
  input_ne_earthing_v   NUMERIC(8,3),  -- Input N-E Earthing (V). This value auto-fills Output N-E Earthing.

  -- Output side
  output_voltage_pn_v   NUMERIC(8,3),  -- Output Voltage P-N (V)
  output_ne_earthing_v  NUMERIC(8,3),  -- Output N-E Earthing (V). Default = input_ne_earthing_v. Store separately for audit trail.
  output_ne_photo_key   TEXT,          -- Photo evidence for Output N-E Earthing

  -- Frequency
  frequency_hz          NUMERIC(6,2),  -- Output frequency (Hz) e.g. 50.00

  -- ── Readings — 1-Phase ONLY ───────────────────────────────────────────────
  -- (NULL when phase_type = '3-Phase')
  input_voltage_pn_v    NUMERIC(8,3),  -- Input Voltage P-N (V)
  current_reading_a     NUMERIC(8,3),  -- Current Reading (A)

  -- ── Readings — 3-Phase ONLY ───────────────────────────────────────────────
  -- (NULL when phase_type = '1-Phase')
  input_voltage_rn_v    NUMERIC(8,3),  -- Input Voltage R-N (V)
  input_voltage_yn_v    NUMERIC(8,3),  -- Input Voltage Y-N (V)
  input_voltage_bn_v    NUMERIC(8,3),  -- Input Voltage B-N (V)
  current_r_phase_a     NUMERIC(8,3),  -- Current R Phase (A)
  current_y_phase_a     NUMERIC(8,3),  -- Current Y Phase (A)
  current_b_phase_a     NUMERIC(8,3),  -- Current B Phase (A)

  -- ── Audit trail ───────────────────────────────────────────────────────────
  created_by            UUID          REFERENCES users(id),
  updated_by            UUID          REFERENCES users(id),
  created_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  deleted_at            TIMESTAMPTZ,  -- soft delete

  -- Constraints
  CONSTRAINT unique_ups_per_session UNIQUE (audit_session_id, unit_index),
  CONSTRAINT ups_index_positive     CHECK  (unit_index >= 1),
  CONSTRAINT ups_kva_positive       CHECK  (capacity_kva IS NULL OR capacity_kva > 0),
  CONSTRAINT ups_batt_positive      CHECK  (battery_capacity_ah IS NULL OR battery_capacity_ah > 0),
  CONSTRAINT ups_batt_count_pos     CHECK  (battery_count IS NULL OR battery_count > 0)
);

-- Indexes
CREATE INDEX idx_ups_session          ON audit_ups_units(audit_session_id);
CREATE INDEX idx_ups_branch           ON audit_ups_units(branch_unique_id);           -- direct branch lookup
CREATE INDEX idx_ups_branch_session   ON audit_ups_units(branch_unique_id, audit_session_id);
CREATE INDEX idx_ups_phase            ON audit_ups_units(phase_type);
CREATE INDEX idx_ups_type             ON audit_ups_units(ups_type);
CREATE INDEX idx_ups_deleted          ON audit_ups_units(deleted_at) WHERE deleted_at IS NULL;

-- Trigger: auto-copy input_ne_earthing_v → output_ne_earthing_v if output not explicitly set
CREATE OR REPLACE FUNCTION fn_ups_ne_earthing_default()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.output_ne_earthing_v IS NULL AND NEW.input_ne_earthing_v IS NOT NULL THEN
    NEW.output_ne_earthing_v := NEW.input_ne_earthing_v;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_ups_ne_earthing_default
  BEFORE INSERT OR UPDATE ON audit_ups_units
  FOR EACH ROW EXECUTE FUNCTION fn_ups_ne_earthing_default();


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  PRISMA SCHEMA  (schema.prisma)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

enum UpsType {
  Branch
  ATM
}

enum UpsDevice {
  UPS
  Inverter
}

enum UpsPhase {
  OnePhase   @map("1-Phase")
  ThreePhase @map("3-Phase")
}

enum AuditStatus {
  DRAFT
  IN_PROGRESS
  COMPLETED
  SUBMITTED
  APPROVED
  REJECTED
}

model AuditSession {
  id               String      @id @default(uuid())
  branchUniqueId   String      @map("branch_unique_id")
  auditorId        String      @map("auditor_id")
  auditDate        DateTime    @map("audit_date") @db.Date
  status           AuditStatus @default(DRAFT)

  auditLat         Float?      @map("audit_lat")
  auditLng         Float?      @map("audit_lng")

  submittedAt      DateTime?   @map("submitted_at")
  approvedAt       DateTime?   @map("approved_at")
  approvedBy       String?     @map("approved_by")

  createdAt        DateTime    @default(now()) @map("created_at")
  updatedAt        DateTime    @updatedAt      @map("updated_at")
  deletedAt        DateTime?   @map("deleted_at")

  // Relations
  branch           Branch      @relation(fields: [branchUniqueId], references: [id])
  auditor          User        @relation("AuditSessionAuditor", fields: [auditorId], references: [id])
  upsUnits         AuditUpsUnit[]

  @@index([branchUniqueId])
  @@index([auditorId])
  @@index([auditDate])
  @@index([status])
  @@map("audit_sessions")
}

model AuditUpsUnit {
  id                  String      @id @default(uuid())

  // Reference keys
  auditSessionId      String      @map("audit_session_id")
  branchUniqueId      String      @map("branch_unique_id")   // denormalised

  // Identity
  unitIndex           Int         @map("unit_index")          @db.SmallInt
  unitName            String      @map("unit_name")           @db.VarChar(50)

  // Classification
  upsType             UpsType?    @map("ups_type")
  deviceType          UpsDevice?  @map("device_type")

  // Spec table
  make                String?     @db.VarChar(100)
  capacityKva         Decimal?    @map("capacity_kva")        @db.Decimal(10, 3)
  phaseType           UpsPhase?   @map("phase_type")
  batteryMake         String?     @map("battery_make")        @db.VarChar(100)
  batteryCapacityAh   Decimal?    @map("battery_capacity_ah") @db.Decimal(8, 2)
  batteryCount        Int?        @map("battery_count")       @db.SmallInt
  specPhotoKey        String?     @map("spec_photo_key")

  // Shared readings
  inputNeEarthingV    Decimal?    @map("input_ne_earthing_v") @db.Decimal(8, 3)
  outputVoltagePnV    Decimal?    @map("output_voltage_pn_v") @db.Decimal(8, 3)
  outputNeEarthingV   Decimal?    @map("output_ne_earthing_v")@db.Decimal(8, 3) // default = inputNeEarthingV via trigger
  outputNePhotoKey    String?     @map("output_ne_photo_key")
  frequencyHz         Decimal?    @map("frequency_hz")        @db.Decimal(6, 2)

  // 1-Phase only
  inputVoltagePnV     Decimal?    @map("input_voltage_pn_v")  @db.Decimal(8, 3)
  currentReadingA     Decimal?    @map("current_reading_a")   @db.Decimal(8, 3)

  // 3-Phase only
  inputVoltageRnV     Decimal?    @map("input_voltage_rn_v")  @db.Decimal(8, 3)
  inputVoltageYnV     Decimal?    @map("input_voltage_yn_v")  @db.Decimal(8, 3)
  inputVoltageBnV     Decimal?    @map("input_voltage_bn_v")  @db.Decimal(8, 3)
  currentRPhaseA      Decimal?    @map("current_r_phase_a")   @db.Decimal(8, 3)
  currentYPhaseA      Decimal?    @map("current_y_phase_a")   @db.Decimal(8, 3)
  currentBPhaseA      Decimal?    @map("current_b_phase_a")   @db.Decimal(8, 3)

  // Audit trail
  createdBy           String?     @map("created_by")
  updatedBy           String?     @map("updated_by")
  createdAt           DateTime    @default(now()) @map("created_at")
  updatedAt           DateTime    @updatedAt      @map("updated_at")
  deletedAt           DateTime?   @map("deleted_at")

  // Relations
  auditSession        AuditSession @relation(fields: [auditSessionId], references: [id], onDelete: Cascade)
  branch              Branch       @relation(fields: [branchUniqueId], references: [id])

  @@unique([auditSessionId, unitIndex])
  @@index([branchUniqueId])
  @@index([branchUniqueId, auditSessionId])
  @@index([phaseType])
  @@index([upsType])
  @@map("audit_ups_units")
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  FIELD REFERENCE — For developer mapping UI → DB
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  UI Label                    DB Column                    Type          Notes
  ─────────────────────────────────────────────────────────────────────────────
  [Branch Unique ID]           branch_unique_id             UUID          FK → branches.id
  [Audit Session ID]           audit_session_id             UUID          FK → audit_sessions.id
  UPS 1 / UPS 2 (label)        unit_name                    VARCHAR(50)
  Order / sequence             unit_index                   SMALLINT      1-based
  TYPE dropdown                ups_type                     UpsType       'Branch'|'ATM'
  Is it UPS/Inverter?          device_type                  UpsDevice     'UPS'|'Inverter'
  UPS/Inverter Make            make                         VARCHAR(100)
  Capacity in KVA              capacity_kva                 DECIMAL(10,3)
  1-Phase or 3-Phase           phase_type                   UpsPhase      drives reading layout
  Make of Batteries            battery_make                 VARCHAR(100)
  Capacity of Batteries Ah     battery_capacity_ah          DECIMAL(8,2)
  Number of Batteries          battery_count                SMALLINT
  UPS Photo                    spec_photo_key               TEXT          S3/MinIO object key
  ─ 1-Phase readings ──────────────────────────────────────────────────────────
  Input Voltage P-N            input_voltage_pn_v           DECIMAL(8,3)  V
  Input N-E Earthing           input_ne_earthing_v          DECIMAL(8,3)  V  ← auto-fills output
  Output Voltage P-N           output_voltage_pn_v          DECIMAL(8,3)  V
  Output N-E Earthing          output_ne_earthing_v         DECIMAL(8,3)  V  ← default = input_ne_earthing_v
  Output N-E Photo             output_ne_photo_key          TEXT
  Current Reading              current_reading_a            DECIMAL(8,3)  A
  Frequency                    frequency_hz                 DECIMAL(6,2)  Hz
  ─ 3-Phase readings ──────────────────────────────────────────────────────────
  Input Voltage R-N            input_voltage_rn_v           DECIMAL(8,3)  V
  Input Voltage Y-N            input_voltage_yn_v           DECIMAL(8,3)  V
  Input Voltage B-N            input_voltage_bn_v           DECIMAL(8,3)  V
  Input N-E Earthing           input_ne_earthing_v          DECIMAL(8,3)  V  ← same as 1-phase
  Output Voltage P-N           output_voltage_pn_v          DECIMAL(8,3)  V  ← same as 1-phase
  Output N-E Earthing          output_ne_earthing_v         DECIMAL(8,3)  V  ← same as 1-phase
  Output N-E Photo             output_ne_photo_key          TEXT          same as 1-phase
  Current R Phase              current_r_phase_a            DECIMAL(8,3)  A
  Current Y Phase              current_y_phase_a            DECIMAL(8,3)  A
  Current B Phase              current_b_phase_a            DECIMAL(8,3)  A
  Frequency                    frequency_hz                 DECIMAL(6,2)  Hz  same as 1-phase

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  SAMPLE API PAYLOAD  (POST /api/v1/audits/{session_id}/ups)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  {
    "branchUniqueId":     "b1a2c3d4-e5f6-7890-abcd-ef1234567890",
    "auditSessionId":     "a9b8c7d6-e5f4-3210-fedc-ba0987654321",
    "units": [
      {
        "unitIndex":          1,
        "unitName":           "UPS 1",
        "upsType":            "Branch",
        "deviceType":         "UPS",
        "make":               "APC",
        "capacityKva":        10.0,
        "phaseType":          "3-Phase",
        "batteryMake":        "Exide",
        "batteryCapacityAh":  42,
        "batteryCount":       8,
        "specPhotoKey":       "audits/a9b8c.../ups/1/spec.jpg",
        "inputVoltageRnV":    230.5,
        "inputVoltageYnV":    231.0,
        "inputVoltageBnV":    229.8,
        "inputNeEarthingV":   1.2,
        "outputVoltagePnV":   230.0,
        "outputNeEarthingV":  1.2,
        "outputNePhotoKey":   "audits/a9b8c.../ups/1/ne.jpg",
        "currentRPhaseA":     12.4,
        "currentYPhaseA":     11.9,
        "currentBPhaseA":     12.1,
        "frequencyHz":        50.0
      }
    ]
  }

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  NOTES FOR DEVELOPER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  1. branch_unique_id is denormalised into audit_ups_units intentionally.
     This allows a direct `WHERE branch_unique_id = ?` without joining
     audit_sessions — critical for dashboard and reporting queries.

  2. Photos are stored as object KEYS (not full URLs). Resolve to signed
     CDN URLs at query time via S3/MinIO presigned URL.

  3. output_ne_earthing_v defaults to input_ne_earthing_v via a DB trigger.
     The API should still accept an explicit value (override case).
     The frontend pre-fills it in green as "auto" until overridden.

  4. 1-Phase columns (input_voltage_pn_v, current_reading_a) will be NULL
     for 3-Phase UPS records, and vice versa. Add a CHECK constraint or
     application-layer validation to ensure consistency with phase_type.

  5. unit_index = 1 must always have ups_type = 'Branch'. Enforce this
     in the API service layer, not just the frontend.

  6. Soft deletes: always filter `WHERE deleted_at IS NULL` in queries.
     Use a Prisma middleware or global query scope to enforce this.

  7. Migration order: audit_sessions → audit_ups_units (foreign key dependency).
*/
