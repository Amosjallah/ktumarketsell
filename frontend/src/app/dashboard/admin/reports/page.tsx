"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/currency";
import { exportToCsv } from "@/lib/exportCsv";
import Link from "next/link";

type AdminReportType = "financial" | "vendors" | "categories";

export default function AdminReportsPage() {
  const { user, token } = useAuth();
  const [reportType, setReportType] = useState<AdminReportType>("financial");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [financialData, setFinancialData] = useState<any>(null);
  const [vendorData, setVendorData] = useState<any>(null);
  const [categoryData, setCategoryData] = useState<any>(null);

  const fetchReport = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      if (reportType === "financial") {
        const res = await apiFetch<any>("/reports/admin/financial", { token });
        setFinancialData(res);
      } else if (reportType === "vendors") {
        const res = await apiFetch<any>("/reports/admin/vendors", { token });
        setVendorData(res);
      } else if (reportType === "categories") {
        const res = await apiFetch<any>("/reports/admin/categories", { token });
        setCategoryData(res);
      }
    } catch (e: any) {
      setError(e.message || "Failed to load report data");
    } finally {
      setLoading(false);
    }
  }, [reportType, token]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    const timestamp = new Date().toISOString().split("T")[0];
    if (reportType === "financial" && financialData?.providerBreakdown) {
      const rows = Object.entries(financialData.providerBreakdown).map(([gateway, data]: [string, any]) => ({
        Gateway: gateway,
        TotalOrders: data.count,
        TotalVolume: data.total,
      }));
      exportToCsv(`platform_financial_report_${timestamp}`, rows);
    } else if (reportType === "vendors" && vendorData?.vendors) {
      exportToCsv(`platform_vendor_audit_${timestamp}`, vendorData.vendors);
    } else if (reportType === "categories" && categoryData?.categories) {
      exportToCsv(`platform_category_performance_${timestamp}`, categoryData.categories);
    } else {
      alert("No data available to export.");
    }
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p className="text-zinc-600 dark:text-zinc-400">This area is for platform administrators only.</p>
        <Link href="/admin/login" className="mt-4 inline-block text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
          Use admin sign-in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      {/* Screen Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-500 mb-1">
            <Link href="/dashboard/admin" className="hover:underline">Admin Workspace</Link>
            <span>/</span>
            <span>Reports Hub</span>
          </div>
          <h1 className="text-2xl font-black text-zinc-900 dark:text-white">Platform Executive Reports</h1>
          <p className="text-sm text-zinc-500">Comprehensive platform analytics, vendor audit ledgers, and market breakdown.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Export CSV
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-500 transition"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
            </svg>
            Print Report / Save PDF
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 print:hidden overflow-x-auto">
        {[
          { id: "financial", label: "Platform Financials & Gateways" },
          { id: "vendors", label: "Vendor Audit & Performance Ledger" },
          { id: "categories", label: "Category Performance" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setReportType(tab.id as AdminReportType)}
            className={`whitespace-nowrap border-b-2 px-5 py-3 text-sm font-semibold transition ${
              reportType === tab.id
                ? "border-amber-600 text-amber-700 dark:border-amber-500 dark:text-amber-400"
                : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Print Document Header */}
      <div className="hidden print:block mb-8 border-b pb-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-tight text-black">KTU E-MARKET (ERICA)</h1>
            <p className="text-xs text-zinc-600">Platform Executive Report • Generated on {new Date().toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold uppercase">{reportType.toUpperCase()} PLATFORM AUDIT</p>
            <p className="text-xs text-zinc-500">Confidential Administration Document</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center text-sm text-zinc-500">
          Compiling platform report...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      ) : (
        <>
          {/* FINANCIAL REPORT VIEW */}
          {reportType === "financial" && financialData && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Gross Merchandise Value (GMV)</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">
                    {formatPrice(financialData.summary.totalGMV)}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-950/20 print:border-black print:bg-white">
                  <p className="text-xs text-amber-800 dark:text-amber-400 font-medium uppercase print:text-black">Net Platform Commission</p>
                  <p className="mt-2 text-2xl font-black text-amber-700 dark:text-amber-300 print:text-black">
                    {formatPrice(financialData.summary.totalPlatformCommission)}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Net Vendor Disbursable</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">
                    {formatPrice(financialData.summary.netVendorPayouts)}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Total Orders Processed</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">
                    {financialData.summary.totalOrdersCount}
                  </p>
                </div>
              </div>

              {/* Payment Gateway Breakdown */}
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Payment Gateway Breakdown</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                      <tr>
                        <th className="px-6 py-3">Gateway Provider</th>
                        <th className="px-6 py-3">Transactions</th>
                        <th className="px-6 py-3">Processed GMV</th>
                        <th className="px-6 py-3">Share of Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                      {Object.entries(financialData.providerBreakdown || {}).map(([provider, details]: [string, any]) => (
                        <tr key={provider} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                          <td className="px-6 py-3 font-bold uppercase text-zinc-900 dark:text-white print:text-black">{provider}</td>
                          <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">{details.count}</td>
                          <td className="px-6 py-3 font-semibold text-zinc-900 dark:text-white print:text-black">{formatPrice(details.total)}</td>
                          <td className="px-6 py-3 text-zinc-500 print:text-black">
                            {financialData.summary.totalGMV > 0
                              ? `${((details.total / financialData.summary.totalGMV) * 100).toFixed(1)}%`
                              : "0%"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VENDORS AUDIT VIEW */}
          {reportType === "vendors" && vendorData && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Total Vendors</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">{vendorData.summary.totalVendors}</p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/30 dark:bg-emerald-950/20 print:border-black">
                  <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium uppercase print:text-black">Approved Stores</p>
                  <p className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-300 print:text-black">{vendorData.summary.approvedCount}</p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-950/20 print:border-black">
                  <p className="text-xs text-amber-800 dark:text-amber-400 font-medium uppercase print:text-black">Pending Review</p>
                  <p className="mt-2 text-2xl font-black text-amber-700 dark:text-amber-300 print:text-black">{vendorData.summary.pendingCount}</p>
                </div>
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/30 dark:bg-red-950/20 print:border-black">
                  <p className="text-xs text-red-800 dark:text-red-400 font-medium uppercase print:text-black">Rejected</p>
                  <p className="mt-2 text-2xl font-black text-red-700 dark:text-red-300 print:text-black">{vendorData.summary.rejectedCount}</p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Vendor Performance & Commission Audit</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                      <tr>
                        <th className="px-6 py-3">Store Name</th>
                        <th className="px-6 py-3">Owner & Email</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Commission Rate</th>
                        <th className="px-6 py-3">Sub-Orders</th>
                        <th className="px-6 py-3">Generated GMV</th>
                        <th className="px-6 py-3">Platform Commission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                      {vendorData.vendors.map((v: any) => (
                        <tr key={v.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                          <td className="px-6 py-3 font-bold text-zinc-900 dark:text-white print:text-black">{v.storeName}</td>
                          <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">
                            {v.ownerName} <span className="text-[10px] text-zinc-400">({v.ownerEmail})</span>
                          </td>
                          <td className="px-6 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                v.approvalStatus === "approved"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 print:bg-none print:text-black"
                                  : v.approvalStatus === "pending"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 print:bg-none print:text-black"
                                  : "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 print:bg-none print:text-black"
                              }`}
                            >
                              {v.approvalStatus}
                            </span>
                          </td>
                          <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">
                            {typeof v.commissionOverridePercent === "number"
                              ? `${v.commissionOverridePercent}% (Custom)`
                              : v.commissionOverridePercent}
                          </td>
                          <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{v.subordersCount}</td>
                          <td className="px-6 py-3 font-semibold text-zinc-900 dark:text-white print:text-black">{formatPrice(v.totalGMV)}</td>
                          <td className="px-6 py-3 font-bold text-amber-600 dark:text-amber-400 print:text-black">{formatPrice(v.platformCommissionCollected)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CATEGORIES VIEW */}
          {reportType === "categories" && categoryData && (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
              <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Category Sales & Product Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                    <tr>
                      <th className="px-6 py-3">Category Name</th>
                      <th className="px-6 py-3">Catalog Items</th>
                      <th className="px-6 py-3">Units Sold</th>
                      <th className="px-6 py-3">Total Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                    {categoryData.categories.map((c: any) => (
                      <tr key={c.name} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                        <td className="px-6 py-3 font-bold text-zinc-900 dark:text-white print:text-black">{c.name}</td>
                        <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">{c.productCount}</td>
                        <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{c.unitsSold}</td>
                        <td className="px-6 py-3 font-bold text-emerald-600 dark:text-emerald-400 print:text-black">{formatPrice(c.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Print Signature Footer */}
      <div className="hidden print:flex justify-between items-end mt-16 pt-8 border-t border-zinc-300">
        <div>
          <p className="text-xs text-zinc-500">Platform Chief Financial Officer Signature</p>
          <div className="mt-8 border-b border-zinc-400 w-48"></div>
          <p className="mt-1 text-[10px] text-zinc-400 uppercase">Authorized Officer Signature</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold">KTU E-MARKET PLATFORM ADMINISTRATION</p>
          <p className="text-[10px] text-zinc-400">Page 1 of 1</p>
        </div>
      </div>
    </div>
  );
}
