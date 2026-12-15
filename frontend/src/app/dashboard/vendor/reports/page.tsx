"use client";

import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/currency";
import { exportToCsv } from "@/lib/exportCsv";

type ReportType = "sales" | "inventory" | "products" | "payouts" | "notifications";

export default function VendorReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("sales");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [salesData, setSalesData] = useState<any>(null);
  const [inventoryData, setInventoryData] = useState<any>(null);
  const [productData, setProductData] = useState<any>(null);
  const [payoutData, setPayoutData] = useState<any>(null);
  const [notificationData, setNotificationData] = useState<any>(null);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (reportType === "sales") {
        const query = new URLSearchParams();
        if (startDate) query.append("startDate", startDate);
        if (endDate) query.append("endDate", endDate);
        const res = await apiFetch<any>(`/reports/vendor/sales?${query.toString()}`);
        setSalesData(res);
      } else if (reportType === "inventory") {
        const res = await apiFetch<any>(`/reports/vendor/inventory`);
        setInventoryData(res);
      } else if (reportType === "products") {
        const res = await apiFetch<any>(`/reports/vendor/products`);
        setProductData(res);
      } else if (reportType === "payouts") {
        const res = await apiFetch<any>(`/reports/vendor/payouts`);
        setPayoutData(res);
      } else if (reportType === "notifications") {
        const res = await apiFetch<any>(`/reports/vendor/notifications`);
        setNotificationData(res);
      }
    } catch (e: any) {
      setError(e.message || "Failed to load report data");
    } finally {
      setLoading(false);
    }
  }, [reportType, startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    const timestamp = new Date().toISOString().split("T")[0];
    if (reportType === "sales" && salesData?.timeline) {
      exportToCsv(`vendor_sales_report_${timestamp}`, salesData.timeline);
    } else if (reportType === "inventory" && inventoryData?.items) {
      exportToCsv(`vendor_inventory_report_${timestamp}`, inventoryData.items);
    } else if (reportType === "products" && productData?.products) {
      exportToCsv(`vendor_product_performance_${timestamp}`, productData.products);
    } else if (reportType === "payouts" && payoutData?.statementItems) {
      exportToCsv(`vendor_payout_settlement_${timestamp}`, payoutData.statementItems);
    } else {
      alert("No data available to export.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Non-printable screen header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-black text-zinc-900 dark:text-white">Reports & Analytics Hub</h1>
          <p className="text-sm text-zinc-500">Generate, analyze, export, and print operational reports for your store.</p>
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

      {/* Tabs */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 print:hidden overflow-x-auto">
        {[
          { id: "sales", label: "Sales & Financials" },
          { id: "inventory", label: "Inventory & Stock" },
          { id: "products", label: "Product Performance" },
          { id: "payouts", label: "Payout Settlement" },
          { id: "notifications", label: "Notifications & Alerts" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setReportType(tab.id as ReportType)}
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

      {/* Date Filter (Sales report) */}
      {reportType === "sales" && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 print:hidden">
          <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Filter Range:</span>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-600 dark:text-zinc-400">From:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-600 dark:text-zinc-400">To:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>
          {(startDate || endDate) && (
            <button
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="text-xs text-amber-600 hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>
      )}

      {/* Printable Report Header (Visible when printing) */}
      <div className="hidden print:block mb-8 border-b pb-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold uppercase tracking-tight text-black">KTU E-MARKET (ERICA)</h1>
            <p className="text-xs text-zinc-600">Official Merchant Report • Generated on {new Date().toLocaleString()}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold uppercase">{reportType.replace("_", " ")} REPORT</p>
            <p className="text-xs text-zinc-500">Store Vendor Audit Document</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center text-sm text-zinc-500">
          Generating report data...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      ) : (
        <>
          {/* SALES REPORT VIEW */}
          {reportType === "sales" && salesData && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Gross Sales</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">
                    {formatPrice(salesData.summary.totalGrossSales)}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-950/20 print:border-black print:bg-white">
                  <p className="text-xs text-amber-800 dark:text-amber-400 font-medium uppercase print:text-black">Net Store Earnings</p>
                  <p className="mt-2 text-2xl font-black text-amber-700 dark:text-amber-300 print:text-black">
                    {formatPrice(salesData.summary.totalNetEarnings)}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Platform Fees Deducted</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">
                    {formatPrice(salesData.summary.totalCommissionDeducted)}
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Total Orders / AOV</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">
                    {salesData.summary.totalOrdersCount} <span className="text-sm font-normal text-zinc-400">({formatPrice(salesData.summary.averageOrderValue)})</span>
                  </p>
                </div>
              </div>

              {/* Timeline Table */}
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Daily Sales Timeline</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                      <tr>
                        <th className="px-6 py-3">Date</th>
                        <th className="px-6 py-3">Orders</th>
                        <th className="px-6 py-3">Gross Sales</th>
                        <th className="px-6 py-3">Net Earnings</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                      {salesData.timeline.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-zinc-400">No sales recorded for the selected period.</td>
                        </tr>
                      ) : (
                        salesData.timeline.map((row: any) => (
                          <tr key={row.date} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                            <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{row.date}</td>
                            <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">{row.ordersCount}</td>
                            <td className="px-6 py-3 font-semibold text-zinc-900 dark:text-white print:text-black">{formatPrice(row.grossSales)}</td>
                            <td className="px-6 py-3 font-semibold text-emerald-600 dark:text-emerald-400 print:text-black">{formatPrice(row.netEarnings)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* INVENTORY REPORT VIEW */}
          {reportType === "inventory" && inventoryData && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Catalog Products</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">{inventoryData.summary.totalProducts}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Total Stock Valuation</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">{formatPrice(inventoryData.summary.totalStockValue)}</p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-950/20 print:border-black">
                  <p className="text-xs text-amber-800 dark:text-amber-400 font-medium uppercase print:text-black">Low Stock Alert (&lt;20)</p>
                  <p className="mt-2 text-2xl font-black text-amber-700 dark:text-amber-300 print:text-black">{inventoryData.summary.lowStockCount}</p>
                </div>
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/30 dark:bg-red-950/20 print:border-black">
                  <p className="text-xs text-red-800 dark:text-red-400 font-medium uppercase print:text-black">Out of Stock</p>
                  <p className="mt-2 text-2xl font-black text-red-700 dark:text-red-300 print:text-black">{inventoryData.summary.outOfStockCount}</p>
                </div>
              </div>

              {/* Product Inventory Table */}
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                      <tr>
                        <th className="px-6 py-3">Product Name</th>
                        <th className="px-6 py-3">SKU</th>
                        <th className="px-6 py-3">Category</th>
                        <th className="px-6 py-3">Price</th>
                        <th className="px-6 py-3">Stock Qty</th>
                        <th className="px-6 py-3">Valuation</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                      {inventoryData.items.map((item: any) => (
                        <tr key={item.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                          <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{item.title}</td>
                          <td className="px-6 py-3 text-zinc-500 print:text-black">{item.sku}</td>
                          <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">{item.category}</td>
                          <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{formatPrice(item.price)}</td>
                          <td className="px-6 py-3 font-bold text-zinc-900 dark:text-white print:text-black">{item.stock}</td>
                          <td className="px-6 py-3 font-semibold text-zinc-900 dark:text-white print:text-black">{formatPrice(item.stockValue)}</td>
                          <td className="px-6 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                item.stockStatus === "out_of_stock"
                                  ? "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 print:bg-none print:text-black"
                                  : item.stockStatus === "low_stock"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 print:bg-none print:text-black"
                                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 print:bg-none print:text-black"
                              }`}
                            >
                              {item.stockStatus.replace("_", " ")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCT PERFORMANCE VIEW */}
          {reportType === "products" && productData && (
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
              <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Best Sellers & Performance Breakdown</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                    <tr>
                      <th className="px-6 py-3">Product Name</th>
                      <th className="px-6 py-3">Category</th>
                      <th className="px-6 py-3">Price</th>
                      <th className="px-6 py-3">Units Sold</th>
                      <th className="px-6 py-3">Total Revenue</th>
                      <th className="px-6 py-3">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                    {productData.products.map((p: any) => (
                      <tr key={p.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                        <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{p.title}</td>
                        <td className="px-6 py-3 text-zinc-600 dark:text-zinc-400 print:text-black">{p.category}</td>
                        <td className="px-6 py-3 text-zinc-900 dark:text-white print:text-black">{formatPrice(p.price)}</td>
                        <td className="px-6 py-3 font-bold text-zinc-900 dark:text-white print:text-black">{p.unitsSold}</td>
                        <td className="px-6 py-3 font-bold text-emerald-600 dark:text-emerald-400 print:text-black">{formatPrice(p.totalRevenue)}</td>
                        <td className="px-6 py-3 text-amber-600 font-semibold print:text-black">
                          {p.averageRating > 0 ? `★ ${p.averageRating.toFixed(1)} (${p.reviewCount})` : "No reviews"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAYOUT SETTLEMENT VIEW */}
          {reportType === "payouts" && payoutData && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Gross Subtotal</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">{formatPrice(payoutData.summary.totalSubtotal)}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Platform Fees</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">{formatPrice(payoutData.summary.totalCommission)}</p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/30 dark:bg-emerald-950/20 print:border-black">
                  <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium uppercase print:text-black">Total Net Vendor Payout</p>
                  <p className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-300 print:text-black">{formatPrice(payoutData.summary.totalNetPayout)}</p>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Sub-Order Settlement Statement</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-zinc-200 bg-zinc-50 font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                      <tr>
                        <th className="px-6 py-3">Order Number</th>
                        <th className="px-6 py-3">Date</th>
                        <th className="px-6 py-3">Gateway</th>
                        <th className="px-6 py-3">Subtotal</th>
                        <th className="px-6 py-3">Commission</th>
                        <th className="px-6 py-3">Net Payout</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 print:divide-zinc-300">
                      {payoutData.statementItems.map((item: any) => (
                        <tr key={item.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                          <td className="px-6 py-3 font-medium text-zinc-900 dark:text-white print:text-black">{item.orderNumber}</td>
                          <td className="px-6 py-3 text-zinc-500 print:text-black">{new Date(item.orderDate).toLocaleDateString()}</td>
                          <td className="px-6 py-3 uppercase text-zinc-500 print:text-black">{item.paymentProvider}</td>
                          <td className="px-6 py-3 text-zinc-900 dark:text-white print:text-black">{formatPrice(item.subtotal)}</td>
                          <td className="px-6 py-3 text-zinc-500 print:text-black">{formatPrice(item.commissionTotal)}</td>
                          <td className="px-6 py-3 font-bold text-emerald-600 dark:text-emerald-400 print:text-black">{formatPrice(item.vendorPayoutTotal)}</td>
                          <td className="px-6 py-3 font-semibold uppercase text-zinc-700 dark:text-zinc-300 print:text-black">{item.suborderStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS & ALERTS VIEW */}
          {reportType === "notifications" && notificationData && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                  <p className="text-xs text-zinc-500 font-medium uppercase">Total Notifications</p>
                  <p className="mt-2 text-2xl font-black text-zinc-900 dark:text-white print:text-black">{notificationData.summary.totalCount}</p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/30 dark:bg-amber-950/20 print:border-black">
                  <p className="text-xs text-amber-800 dark:text-amber-400 font-medium uppercase print:text-black">Unread Alerts</p>
                  <p className="mt-2 text-2xl font-black text-amber-700 dark:text-amber-300 print:text-black">{notificationData.summary.unreadCount}</p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900/30 dark:bg-emerald-950/20 print:border-black">
                  <p className="text-xs text-emerald-800 dark:text-emerald-400 font-medium uppercase print:text-black">New Orders</p>
                  <p className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-300 print:text-black">{notificationData.summary.typeBreakdown?.order || 0}</p>
                </div>
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/30 dark:bg-red-950/20 print:border-black">
                  <p className="text-xs text-red-800 dark:text-red-400 font-medium uppercase print:text-black">Low Stock Alerts</p>
                  <p className="mt-2 text-2xl font-black text-red-700 dark:text-red-300 print:text-black">
                    {(notificationData.summary.typeBreakdown?.low_stock || 0) + (notificationData.summary.typeBreakdown?.out_of_stock || 0)}
                  </p>
                </div>
              </div>

              {/* Breakdown by Type */}
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
                <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">Notification Type Summary</h3>
                </div>
                <div className="p-6 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                  {Object.entries(notificationData.summary.typeBreakdown || {}).map(([type, count]) => (
                    <div key={type} className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-800/40">
                      <p className="font-semibold text-zinc-500 uppercase tracking-wider text-[10px]">{type.replace("_", " ")}</p>
                      <p className="mt-1 text-lg font-black text-zinc-900 dark:text-white">{count as number}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Signature block for printable documents */}
      <div className="hidden print:flex justify-between items-end mt-16 pt-8 border-t border-zinc-300">
        <div>
          <p className="text-xs text-zinc-500">Report Verified By Store Management</p>
          <div className="mt-8 border-b border-zinc-400 w-48"></div>
          <p className="mt-1 text-[10px] text-zinc-400 uppercase">Authorized Signature</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold">KTU E-MARKET AUTOMATED REPORTING ENGINE</p>
          <p className="text-[10px] text-zinc-400">Page 1 of 1</p>
        </div>
      </div>
    </div>
  );
}
