"use client";

import React, { useState } from "react";
import {
  Ship,
  Package,
  LayoutGrid,
  List,
  ShoppingBasket,
  FileSpreadsheet,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Plus,
  Check,
  Database,
  Mail,
  Lock,
  Activity,
  Server,
  Trash2,
} from "lucide-react";

type ActiveTab = "catalog" | "rfq" | "security";
type ViewMode = "grid" | "list";

interface CatalogSampleItem {
  sku: string;
  name: string;
  categoryCode: string;
  category: string;
  division: string;
  standard: string;
  uom: string;
  defaultImpa: string;
  defaultOem: string;
}

interface RfqDraftLine {
  sku: string;
  name: string;
  impaOrIssaCode: string;
  oemPartNumber: string;
  quantity: number;
  uom: string;
}

const CATALOG_SAMPLES: CatalogSampleItem[] = [
  {
    sku: "CAT01-01",
    name: "Engine Oil Filters",
    categoryCode: "CAT-01",
    category: "Marine Spare Parts",
    division: "Engine & Machinery",
    standard: "Maker Part Number Cross-Reference",
    uom: "PCS",
    defaultImpa: "IMPA Engine Room Filtration",
    defaultOem: "OEM Filter Ref.",
  },
  {
    sku: "CAT02-01",
    name: "Mooring & Rigging Shackles",
    categoryCode: "CAT-02",
    category: "Deck Equipment",
    division: "Deck & Rigging",
    standard: "Forged Alloy Bow / Dee Type (WLL)",
    uom: "PCS",
    defaultImpa: "IMPA 21-Series",
    defaultOem: "WLL Spec Required",
  },
  {
    sku: "CAT03-01",
    name: "Marine Lifebuoy Rings",
    categoryCode: "CAT-03",
    category: "Marine Safety & PPE",
    division: "LSA & FFE Safety",
    standard: "SOLAS / LSA Code Specification",
    uom: "PCS",
    defaultImpa: "IMPA 33-Series",
    defaultOem: "SOLAS Retro-Reflective",
  },
  {
    sku: "CAT05-01",
    name: "Marine Gate Valves",
    categoryCode: "CAT-05",
    category: "Valves & Piping",
    division: "JIS / DIN / ANSI Valves",
    standard: "JIS 5K/10K/16K · DIN PN16 · ANSI 150#",
    uom: "PCS",
    defaultImpa: "IMPA Section 75",
    defaultOem: "DN80 JIS 10K",
  },
  {
    sku: "CAT06-01",
    name: "Centrifugal Pumps",
    categoryCode: "CAT-06",
    category: "Pumps & Machinery",
    division: "Pumps & Machinery",
    standard: "Duty Point or Nameplate Reference",
    uom: "UNIT",
    defaultImpa: "Auxiliary Machinery",
    defaultOem: "Pump Nameplate Spec",
  },
  {
    sku: "CAT09-01",
    name: "Industrial Degreasers & Cleaning Chemicals",
    categoryCode: "CAT-09",
    category: "Marine Paint & Chemicals",
    division: "Marine Coatings & Chemicals",
    standard: "20L Pail / 200L Drum Supply",
    uom: "DRUM",
    defaultImpa: "IMPA Section 55",
    defaultOem: "20L / 200L Pack",
  },
];

const DIVISION_FILTERS = [
  "All Divisions",
  "Engine & Machinery",
  "Deck & Rigging",
  "LSA & FFE Safety",
  "JIS / DIN / ANSI Valves",
  "Pumps & Machinery",
  "Marine Coatings & Chemicals",
];

const SECURITY_LAYERS = [
  {
    layer: "HTTP Security Headers",
    scope: "next.config.ts · /:path*",
    detail:
      "Production CSP (no unsafe-eval), Strict-Transport-Security preload, Cross-Origin-Opener-Policy (same-origin), Cross-Origin-Resource-Policy (same-origin), and X-Frame-Options: DENY.",
  },
  {
    layer: "Next.js 16 Anti-Scanner Proxy",
    scope: "src/proxy.ts",
    detail:
      "Blocks disallowed HTTP methods (TRACE, TRACK, CONNECT), 21 automated probe paths (.env, .git, wp-admin, phpmyadmin), 17 vulnerability scanner signatures, and headless API requests missing User-Agent.",
  },
  {
    layer: "API Abuse & CSRF Protection",
    scope: "POST /api/rfq",
    detail:
      "Enforces 500 KB actual stream byte cap, Origin/CSRF verification, honeypot anti-spam trap, and 1.5s minimum human fill timing check.",
  },
  {
    layer: "3-Tier PostgreSQL Rate Limiting",
    scope: "Neon PostgreSQL · RateLimitEntry",
    detail:
      "Serverless-compatible rate limiting across IP (10/10 min), buyer email (5/60 min), and global hourly quota (120/60 min) using fail-closed 64-hex salted SHA-256 IP hashing.",
  },
  {
    layer: "Domain & Email Authentication",
    scope: "Cloudflare DNS + Resend",
    detail:
      "DNSSEC enabled at Cloudflare alongside DMARC enforcement for verified @akarumarine.com transactional email dispatch.",
  },
];

export default function AkaruMarineDemo() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("catalog");
  const [selectedDivision, setSelectedDivision] = useState<string>("All Divisions");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [basket, setBasket] = useState<RfqDraftLine[]>([
    {
      sku: "CAT01-01",
      name: "Engine Oil Filters",
      impaOrIssaCode: "IMPA Engine Room Filtration",
      oemPartNumber: "OEM Filter Ref.",
      quantity: 12,
      uom: "PCS",
    },
    {
      sku: "CAT05-01",
      name: "Marine Gate Valves",
      impaOrIssaCode: "IMPA Section 75",
      oemPartNumber: "DN80 JIS 10K",
      quantity: 4,
      uom: "PCS",
    },
  ]);
  const [unlistedScope, setUnlistedScope] = useState<string>(
    "Require Mill Test Certificate 3.1 for JIS 10K gate valves + quote for 2x auxiliary heat exchanger gaskets (non-catalog item)."
  );
  const [simulatedRfqCode, setSimulatedRfqCode] = useState<string | null>(null);

  const visibleCatalog =
    selectedDivision === "All Divisions"
      ? CATALOG_SAMPLES
      : CATALOG_SAMPLES.filter((item) => item.division === selectedDivision);

  const isInBasket = (sku: string) => basket.some((b) => b.sku === sku);

  const handleToggleBasket = (item: CatalogSampleItem) => {
    setSimulatedRfqCode(null);
    setBasket((prev) => {
      if (prev.some((b) => b.sku === item.sku)) {
        return prev.filter((b) => b.sku !== item.sku);
      }
      return [
        ...prev,
        {
          sku: item.sku,
          name: item.name,
          impaOrIssaCode: item.defaultImpa,
          oemPartNumber: item.defaultOem,
          quantity: 2,
          uom: item.uom,
        },
      ];
    });
  };

  const handleUpdateLine = (
    sku: string,
    field: "impaOrIssaCode" | "oemPartNumber" | "quantity",
    value: string | number
  ) => {
    setSimulatedRfqCode(null);
    setBasket((prev) =>
      prev.map((line) => (line.sku === sku ? { ...line, [field]: value } : line))
    );
  };

  const handleRemoveLine = (sku: string) => {
    setSimulatedRfqCode(null);
    setBasket((prev) => prev.filter((line) => line.sku !== sku));
  };

  const handleSimulateRfq = () => {
    setSimulatedRfqCode("RFQ-AKM-DEMO-8F2A1C");
  };

  return (
    <div className="rounded-2xl border border-sky-500/25 bg-[#07111E] p-6 sm:p-8 text-slate-200 space-y-6 shadow-2xl">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-widest text-sky-400 font-bold">
              Interactive Platform Explorer // AKARU MARINE
            </span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            AKARU MARINE — B2B Marine &amp; Industrial Procurement
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            PT. Ahlul Karya Utama (Batam, Riau Islands) · 92-SKU Catalog across 10 Categories · Atomic Neon PostgreSQL RFQ
          </p>
        </div>

        <a
          href="https://akarumarine.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs font-mono transition-all shadow-lg shadow-amber-500/20 shrink-0 group"
        >
          <span>Visit akarumarine.com</span>
          <ExternalLink className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => setActiveTab("catalog")}
          className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === "catalog"
              ? "bg-sky-500/20 text-sky-300 border border-sky-500/50"
              : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800"
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>01. 92-SKU Catalog &amp; Basket</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("rfq")}
          className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === "rfq"
              ? "bg-sky-500/20 text-sky-300 border border-sky-500/50"
              : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800"
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>02. 2-Stage RFQ Portal ({basket.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("security")}
          className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold transition-all whitespace-nowrap flex items-center gap-2 ${
            activeTab === "security"
              ? "bg-sky-500/20 text-sky-300 border border-sky-500/50"
              : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>03. Enterprise Security Hardening</span>
        </button>
      </div>

      {/* Tab 1: Catalog & Basket Builder */}
      {activeTab === "catalog" && (
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {DIVISION_FILTERS.map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setSelectedDivision(div)}
                  className={`px-2.5 py-1 rounded-md font-mono text-[10px] transition-colors border ${
                    selectedDivision === div
                      ? "bg-amber-500/20 border-amber-400/60 text-amber-300 font-bold"
                      : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto">
              <div className="flex items-center rounded-lg bg-slate-900 border border-slate-800 p-0.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors ${
                    viewMode === "grid"
                      ? "bg-sky-500/20 text-sky-300 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors ${
                    viewMode === "list"
                      ? "bg-sky-500/20 text-sky-300 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <List className="w-3 h-3" />
                  <span>Compact List</span>
                </button>
              </div>
            </div>
          </div>

          {/* Catalog Sample Grid / List */}
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleCatalog.map((item) => {
                const added = isInBasket(item.sku);
                return (
                  <div
                    key={item.sku}
                    className="rounded-xl bg-slate-950/70 border border-slate-800 hover:border-sky-500/40 p-4 flex flex-col justify-between gap-4 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/30 text-sky-300 font-bold">
                          {item.categoryCode} · {item.sku}
                        </span>
                        <span className="text-slate-400">{item.uom}</span>
                      </div>
                      <h4 className="font-bold text-sm text-white leading-snug">
                        {item.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {item.category} · {item.standard}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleBasket(item)}
                      className={`w-full py-2 px-3 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        added
                          ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                          : "bg-slate-900 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 text-amber-300"
                      }`}
                    >
                      {added ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>In RFQ Basket</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to RFQ Basket</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950/70 divide-y divide-slate-800/70">
              {visibleCatalog.map((item) => {
                const added = isInBasket(item.sku);
                return (
                  <div
                    key={item.sku}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-900/40 transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/30 text-sky-300 font-bold">
                        {item.sku}
                      </span>
                      <span className="text-xs font-bold text-white">{item.name}</span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        ({item.category} · {item.standard})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleBasket(item)}
                      className={`px-3 py-1.5 rounded-lg font-mono text-[10px] font-bold flex items-center gap-1.5 shrink-0 transition-colors ${
                        added
                          ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                          : "bg-slate-900 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 text-amber-300"
                      }`}
                    >
                      {added ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                      <span>{added ? "In Basket" : "Add to RFQ"}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Basket Summary Bar */}
          <div className="p-4 rounded-xl bg-slate-950/90 border border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <ShoppingBasket className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-slate-300">
                Sample Catalog Preview (6 of 92 live SKUs across 10 categories) ·{" "}
                <strong className="text-white">{basket.length} line item(s)</strong> in RFQ Basket
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("rfq")}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-mono text-xs font-bold transition-colors shrink-0"
            >
              Review 2-Stage RFQ →
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: 2-Stage RFQ Portal */}
      {activeTab === "rfq" && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                  Stage 1 · Itemized Requisition Lines
                </span>
                <h4 className="text-sm font-bold text-white mt-0.5">
                  IMPA / ISSA Code &amp; OEM Part Number Specification
                </h4>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {basket.length} Active Line(s)
              </span>
            </div>

            {basket.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No catalog items selected. Add items from Tab 01 or enter unlisted requirements in Section 4 below.
              </p>
            ) : (
              <div className="space-y-3">
                {basket.map((line, index) => (
                  <div
                    key={line.sku}
                    className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-4">
                      <span className="font-mono text-[10px] text-sky-400 block">
                        LINE #{index + 1} · {line.sku}
                      </span>
                      <span className="text-xs font-bold text-white">{line.name}</span>
                    </div>
                    <div className="md:col-span-3">
                      <label className="font-mono text-[9px] uppercase text-slate-400 block mb-1">
                        IMPA / ISSA Code
                      </label>
                      <input
                        type="text"
                        value={line.impaOrIssaCode}
                        onChange={(e) =>
                          handleUpdateLine(line.sku, "impaOrIssaCode", e.target.value)
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="font-mono text-[9px] uppercase text-slate-400 block mb-1">
                        OEM Part Number
                      </label>
                      <input
                        type="text"
                        value={line.oemPartNumber}
                        onChange={(e) =>
                          handleUpdateLine(line.sku, "oemPartNumber", e.target.value)
                        }
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-end gap-2">
                      <div className="flex-1">
                        <label className="font-mono text-[9px] uppercase text-slate-400 block mb-1">
                          Qty ({line.uom})
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={line.quantity}
                          onChange={(e) =>
                            handleUpdateLine(
                              line.sku,
                              "quantity",
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-400"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(line.sku)}
                        className="p-2 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-400 transition-colors"
                        aria-label={`Remove ${line.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Section 4 Unlisted Items & Technical Certificates */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <label className="font-mono text-[10px] uppercase tracking-wider text-sky-400 font-bold block">
                Stage 2 · Section 4: Unlisted Items &amp; Technical Certificate Requirements
              </label>
              <textarea
                rows={2}
                value={unlistedScope}
                onChange={(e) => {
                  setSimulatedRfqCode(null);
                  setUnlistedScope(e.target.value);
                }}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <span className="font-mono text-[10px] text-slate-400">
                Portfolio Simulation · Production writes atomically to Neon PostgreSQL &amp; dispatches via Resend
              </span>
              <button
                type="button"
                onClick={handleSimulateRfq}
                className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-bold transition-colors shrink-0"
              >
                Simulate Atomic RFQ Submission
              </button>
            </div>
          </div>

          {simulatedRfqCode && (
            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>PORTFOLIO SIMULATION COMPLETE · {simulatedRfqCode}</span>
                </div>
                <a
                  href="https://akarumarine.com/contact"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-300 hover:text-amber-200 underline"
                >
                  <span>Open Live RFQ Desk</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] font-mono">
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-sky-400 mt-0.5 shrink-0" />
                  <span>Origin/CSRF, 1.5s fill timing &amp; 3-tier PostgreSQL rate limits verified</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-start gap-2">
                  <Database className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                  <span>prisma.$transaction committed RFQ, {basket.length} LineItem(s) &amp; StatusHistory</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                  <span>Dual Resend emails queued: procurement@akarumarine.com + buyer receipt</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Enterprise Security Hardening */}
      {activeTab === "security" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SECURITY_LAYERS.map((sec) => (
              <div
                key={sec.layer}
                className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 hover:border-emerald-500/40 space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-white flex items-center gap-2">
                    <Server className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{sec.layer}</span>
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
                    {sec.scope}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{sec.detail}</p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-300">
            <span className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-400" />
              <span>Deployed on Vercel + Cloudflare DNSSEC/DMARC + Neon PostgreSQL</span>
            </span>
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <Ship className="w-3.5 h-3.5" />
              <span>Fail-Closed Production Controls</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
