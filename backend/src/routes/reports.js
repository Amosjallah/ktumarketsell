import express from 'express';
import { getSupabase } from '../lib/supabase.js';
import { protect, allowRoles } from '../middleware/auth.js';
import { loadVendor } from '../middleware/vendor.js';
import { toLegacy } from '../utils/legacy.js';

const router = express.Router();

/** Helper function to get target vendor ID based on user role & query */
async function getTargetVendorId(req) {
  const sb = getSupabase();
  if (req.user.role === 'admin') {
    if (req.query.vendorId) return req.query.vendorId;
    return null; // Admin viewing all if no vendor specified
  }
  
  // For vendor, lookup their vendor ID
  const userId = req.user._id || req.user.id;
  const { data: v } = await sb.from('Vendor').select('id').eq('userId', userId).maybeSingle();
  return v?.id || null;
}

// ----------------------------------------------------
// 1. LEGACY / QUICK INVENTORY REPORT
// ----------------------------------------------------
router.get('/inventory', protect, loadVendor, async (req, res) => {
  try {
    const sb = getSupabase();
    const vendorId = await getTargetVendorId(req);

    let query = sb.from('Product').select('id, title, stock, price, categoryId, vendorId, Vendor(storeName)');
    if (vendorId) {
      query = query.eq('vendorId', vendorId);
    }

    const { data: products, error } = await query;
    if (error) throw error;

    let totalProducts = 0;
    let totalStockValue = 0;
    const lowStockAlerts = [];
    const outOfStockAlerts = [];
    const LOW_STOCK_THRESHOLD = 20;

    for (const p of products || []) {
      totalProducts++;
      totalStockValue += (Number(p.price) || 0) * (Number(p.stock) || 0);

      if (p.stock === 0 || p.stock === null) {
        outOfStockAlerts.push(p);
      } else if (p.stock < LOW_STOCK_THRESHOLD) {
        lowStockAlerts.push(p);
      }
    }

    res.json({
      summary: {
        totalProducts,
        totalStockValue: Math.round(totalStockValue * 100) / 100,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
        lowStockCount: lowStockAlerts.length,
        outOfStockCount: outOfStockAlerts.length,
      },
      lowStockAlerts,
      outOfStockAlerts,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ----------------------------------------------------
// 2. VENDOR REPORTS
// ----------------------------------------------------

/** GET /api/reports/vendor/sales */
router.get('/vendor/sales', protect, allowRoles('vendor', 'admin'), loadVendor, async (req, res) => {
  try {
    const sb = getSupabase();
    const vendorId = await getTargetVendorId(req);

    if (!vendorId && req.user.role !== 'admin') {
      return res.status(404).json({ message: 'Vendor profile not found' });
    }

    const { startDate, endDate } = req.query;

    // Fetch suborders for this vendor
    let subQuery = sb.from('OrderSuborder').select('*, Order(*)');
    if (vendorId) {
      subQuery = subQuery.eq('vendorId', vendorId);
    }

    const { data: suborders, error } = await subQuery;
    if (error) throw error;

    // Filter by date range if supplied
    const start = startDate ? new Date(startDate) : new Date(0);
    const end = endDate ? new Date(endDate) : new Date('2099-01-01');

    let totalGrossSales = 0;
    let totalNetEarnings = 0;
    let totalCommissionDeducted = 0;
    let totalOrdersCount = 0;
    const statusCounts = { pending: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
    const timelineMap = {};

    for (const sub of suborders || []) {
      const orderDate = new Date(sub.Order?.createdAt || sub.createdAt || Date.now());
      if (orderDate < start || orderDate > end) continue;

      totalOrdersCount++;
      const subtotal = Number(sub.subtotal) || 0;
      const commission = Number(sub.commissionTotal) || 0;
      const payout = Number(sub.vendorPayoutTotal) || (subtotal - commission);

      totalGrossSales += subtotal;
      totalCommissionDeducted += commission;
      totalNetEarnings += payout;

      const st = sub.status || 'pending';
      if (statusCounts[st] !== undefined) {
        statusCounts[st]++;
      }

      // Group timeline by YYYY-MM-DD
      const dayKey = orderDate.toISOString().split('T')[0];
      if (!timelineMap[dayKey]) {
        timelineMap[dayKey] = { date: dayKey, grossSales: 0, netEarnings: 0, ordersCount: 0 };
      }
      timelineMap[dayKey].grossSales += subtotal;
      timelineMap[dayKey].netEarnings += payout;
      timelineMap[dayKey].ordersCount += 1;
    }

    const averageOrderValue = totalOrdersCount > 0 ? totalGrossSales / totalOrdersCount : 0;
    const timeline = Object.values(timelineMap).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      summary: {
        totalGrossSales: Math.round(totalGrossSales * 100) / 100,
        totalNetEarnings: Math.round(totalNetEarnings * 100) / 100,
        totalCommissionDeducted: Math.round(totalCommissionDeducted * 100) / 100,
        totalOrdersCount,
        averageOrderValue: Math.round(averageOrderValue * 100) / 100,
        statusCounts,
      },
      timeline,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/** GET /api/reports/vendor/inventory */
router.get('/vendor/inventory', protect, allowRoles('vendor', 'admin'), async (req, res) => {
  try {
    const sb = getSupabase();
    const vendorId = await getTargetVendorId(req);

    let query = sb.from('Product').select('*, Category(name), Vendor(storeName)');
    if (vendorId) {
      query = query.eq('vendorId', vendorId);
    }

    const { data: products, error } = await query;
    if (error) throw error;

    let totalStockValue = 0;
    let totalProducts = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    const LOW_STOCK_THRESHOLD = 20;

    const items = (products || []).map((p) => {
      totalProducts++;
      const val = (Number(p.price) || 0) * (Number(p.stock) || 0);
      totalStockValue += val;

      let stockStatus = 'in_stock';
      if (p.stock === 0 || p.stock === null) {
        stockStatus = 'out_of_stock';
        outOfStockCount++;
      } else if (p.stock < LOW_STOCK_THRESHOLD) {
        stockStatus = 'low_stock';
        lowStockCount++;
      }

      return {
        id: p.id,
        title: p.title,
        sku: p.sku || 'N/A',
        category: p.Category?.name || 'Uncategorized',
        storeName: p.Vendor?.storeName || 'N/A',
        price: p.price,
        stock: p.stock ?? 0,
        stockValue: Math.round(val * 100) / 100,
        stockStatus,
        active: p.active,
      };
    });

    res.json({
      summary: {
        totalProducts,
        totalStockValue: Math.round(totalStockValue * 100) / 100,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
        lowStockCount,
        outOfStockCount,
      },
      items,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/** GET /api/reports/vendor/products */
router.get('/vendor/products', protect, allowRoles('vendor', 'admin'), async (req, res) => {
  try {
    const sb = getSupabase();
    const vendorId = await getTargetVendorId(req);

    // Fetch line items to calculate units sold & revenue
    let lineQuery = sb.from('OrderLineItem').select('*');
    if (vendorId) {
      lineQuery = lineQuery.eq('vendorId', vendorId);
    }
    const { data: lineItems } = await lineQuery;

    // Fetch vendor's products
    let prodQuery = sb.from('Product').select('*, Category(name)');
    if (vendorId) {
      prodQuery = prodQuery.eq('vendorId', vendorId);
    }
    const { data: products } = await prodQuery;

    const salesByProd = {};
    for (const item of lineItems || []) {
      if (!salesByProd[item.productId]) {
        salesByProd[item.productId] = { unitsSold: 0, totalRevenue: 0 };
      }
      salesByProd[item.productId].unitsSold += item.quantity || 0;
      salesByProd[item.productId].totalRevenue += Number(item.lineTotal) || 0;
    }

    const report = (products || []).map((p) => {
      const sales = salesByProd[p.id] || { unitsSold: 0, totalRevenue: 0 };
      return {
        id: p.id,
        title: p.title,
        category: p.Category?.name || 'Uncategorized',
        price: p.price,
        stock: p.stock,
        unitsSold: sales.unitsSold,
        totalRevenue: Math.round(sales.totalRevenue * 100) / 100,
        averageRating: p.averageRating || 0,
        reviewCount: p.reviewCount || 0,
      };
    });

    report.sort((a, b) => b.totalRevenue - a.totalRevenue);

    res.json({ products: report });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/** GET /api/reports/vendor/payouts */
router.get('/vendor/payouts', protect, allowRoles('vendor', 'admin'), async (req, res) => {
  try {
    const sb = getSupabase();
    const vendorId = await getTargetVendorId(req);

    let query = sb.from('OrderSuborder').select('*, Order(orderNumber, status, createdAt, paymentProvider)');
    if (vendorId) {
      query = query.eq('vendorId', vendorId);
    }

    const { data: suborders, error } = await query;
    if (error) throw error;

    let totalSubtotal = 0;
    let totalCommission = 0;
    let totalNetPayout = 0;
    let deliveredPayouts = 0;
    let pendingPayouts = 0;

    const statementItems = (suborders || []).map((sub) => {
      const subtotal = Number(sub.subtotal) || 0;
      const commission = Number(sub.commissionTotal) || 0;
      const payout = Number(sub.vendorPayoutTotal) || (subtotal - commission);

      totalSubtotal += subtotal;
      totalCommission += commission;
      totalNetPayout += payout;

      if (sub.status === 'delivered') {
        deliveredPayouts += payout;
      } else {
        pendingPayouts += payout;
      }

      return {
        id: sub.id,
        orderNumber: sub.Order?.orderNumber || 'N/A',
        orderDate: sub.Order?.createdAt || sub.createdAt,
        suborderStatus: sub.status,
        paymentProvider: sub.Order?.paymentProvider || 'stripe',
        subtotal: Math.round(subtotal * 100) / 100,
        commissionTotal: Math.round(commission * 100) / 100,
        vendorPayoutTotal: Math.round(payout * 100) / 100,
      };
    });

    res.json({
      summary: {
        totalSubtotal: Math.round(totalSubtotal * 100) / 100,
        totalCommission: Math.round(totalCommission * 100) / 100,
        totalNetPayout: Math.round(totalNetPayout * 100) / 100,
        deliveredPayouts: Math.round(deliveredPayouts * 100) / 100,
        pendingPayouts: Math.round(pendingPayouts * 100) / 100,
      },
      statementItems,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/** GET /api/reports/vendor/notifications */
router.get('/vendor/notifications', protect, allowRoles('vendor', 'admin'), async (req, res) => {
  try {
    const sb = getSupabase();
    const userId = req.user._id || req.user.id;

    const { data: notifications, error } = await sb
      .from('Notification')
      .select('*')
      .eq('userId', userId)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    let totalCount = 0;
    let unreadCount = 0;
    const typeBreakdown = { order: 0, message: 0, low_stock: 0, out_of_stock: 0, order_status: 0, system: 0, other: 0 };

    for (const n of notifications || []) {
      totalCount++;
      if (!n.read) unreadCount++;
      const t = n.type || 'other';
      if (typeBreakdown[t] !== undefined) {
        typeBreakdown[t]++;
      } else {
        typeBreakdown.other++;
      }
    }

    res.json({
      summary: {
        totalCount,
        unreadCount,
        readCount: totalCount - unreadCount,
        typeBreakdown,
      },
      recent: (notifications || []).slice(0, 20).map((n) => toLegacy(n)),
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ----------------------------------------------------
// 3. PLATFORM ADMIN REPORTS
// ----------------------------------------------------

/** GET /api/reports/admin/financial */
router.get('/admin/financial', protect, allowRoles('admin'), async (req, res) => {
  try {
    const sb = getSupabase();

    const { data: orders, error } = await sb
      .from('Order')
      .select('*, OrderSuborder(commissionTotal, vendorPayoutTotal, subtotal)');
    if (error) throw error;

    let totalGMV = 0;
    let totalPlatformCommission = 0;
    let totalDiscounts = 0;
    let totalTax = 0;
    let totalShipping = 0;
    const providerBreakdown = {};

    for (const o of orders || []) {
      if (['cancelled'].includes(o.status)) continue;

      const gmv = Number(o.total) || 0;
      totalGMV += gmv;
      totalDiscounts += Number(o.discountTotal) || 0;
      totalTax += Number(o.taxTotal) || 0;
      totalShipping += Number(o.shippingTotal) || 0;

      const provider = o.paymentProvider || 'manual';
      if (!providerBreakdown[provider]) providerBreakdown[provider] = { count: 0, total: 0 };
      providerBreakdown[provider].count += 1;
      providerBreakdown[provider].total += gmv;

      for (const sub of o.OrderSuborder || []) {
        totalPlatformCommission += Number(sub.commissionTotal) || 0;
      }
    }

    res.json({
      summary: {
        totalGMV: Math.round(totalGMV * 100) / 100,
        totalPlatformCommission: Math.round(totalPlatformCommission * 100) / 100,
        netVendorPayouts: Math.round((totalGMV - totalPlatformCommission) * 100) / 100,
        totalDiscounts: Math.round(totalDiscounts * 100) / 100,
        totalTax: Math.round(totalTax * 100) / 100,
        totalShipping: Math.round(totalShipping * 100) / 100,
        totalOrdersCount: orders?.length || 0,
      },
      providerBreakdown,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/** GET /api/reports/admin/vendors */
router.get('/admin/vendors', protect, allowRoles('admin'), async (req, res) => {
  try {
    const sb = getSupabase();

    const { data: vendors, error } = await sb.from('Vendor').select('*, User(name, email)');
    if (error) throw error;

    const { data: suborders } = await sb.from('OrderSuborder').select('*');

    const vendorSalesMap = {};
    for (const s of suborders || []) {
      if (!vendorSalesMap[s.vendorId]) {
        vendorSalesMap[s.vendorId] = { totalSales: 0, totalCommission: 0, count: 0 };
      }
      vendorSalesMap[s.vendorId].totalSales += Number(s.subtotal) || 0;
      vendorSalesMap[s.vendorId].totalCommission += Number(s.commissionTotal) || 0;
      vendorSalesMap[s.vendorId].count += 1;
    }

    let approvedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    const auditList = (vendors || []).map((v) => {
      if (v.approvalStatus === 'approved') approvedCount++;
      else if (v.approvalStatus === 'pending') pendingCount++;
      else if (v.approvalStatus === 'rejected') rejectedCount++;

      const stats = vendorSalesMap[v.id] || { totalSales: 0, totalCommission: 0, count: 0 };

      return {
        id: v.id,
        storeName: v.storeName,
        ownerName: v.User?.name || 'N/A',
        ownerEmail: v.User?.email || 'N/A',
        approvalStatus: v.approvalStatus,
        commissionOverridePercent: v.commissionOverridePercent ?? 'Standard (10%)',
        subordersCount: stats.count,
        totalGMV: Math.round(stats.totalSales * 100) / 100,
        platformCommissionCollected: Math.round(stats.totalCommission * 100) / 100,
        createdAt: v.createdAt,
      };
    });

    auditList.sort((a, b) => b.totalGMV - a.totalGMV);

    res.json({
      summary: {
        totalVendors: vendors?.length || 0,
        approvedCount,
        pendingCount,
        rejectedCount,
      },
      vendors: auditList,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/** GET /api/reports/admin/categories */
router.get('/admin/categories', protect, allowRoles('admin'), async (req, res) => {
  try {
    const sb = getSupabase();

    const { data: categories } = await sb.from('Category').select('*');
    const { data: products } = await sb.from('Product').select('id, categoryId, price');
    const { data: lineItems } = await sb.from('OrderLineItem').select('productId, quantity, lineTotal');

    const catStats = {};
    for (const c of categories || []) {
      catStats[c.id] = { name: c.name, productCount: 0, unitsSold: 0, revenue: 0 };
    }

    const prodToCat = {};
    for (const p of products || []) {
      prodToCat[p.id] = p.categoryId;
      if (catStats[p.categoryId]) {
        catStats[p.categoryId].productCount += 1;
      }
    }

    for (const item of lineItems || []) {
      const catId = prodToCat[item.productId];
      if (catId && catStats[catId]) {
        catStats[catId].unitsSold += item.quantity || 0;
        catStats[catId].revenue += Number(item.lineTotal) || 0;
      }
    }

    const categoryList = Object.values(catStats).map((c) => ({
      ...c,
      revenue: Math.round(c.revenue * 100) / 100,
    }));

    categoryList.sort((a, b) => b.revenue - a.revenue);

    res.json({ categories: categoryList });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ----------------------------------------------------
// 4. CUSTOMER REPORTS
// ----------------------------------------------------

/** GET /api/reports/customer/summary */
router.get('/customer/summary', protect, async (req, res) => {
  try {
    const sb = getSupabase();
    const userId = req.user._id || req.user.id;

    const { data: orders, error } = await sb
      .from('Order')
      .select('*, OrderSuborder(*, OrderLineItem(*))')
      .eq('userId', userId)
      .order('createdAt', { ascending: false });

    if (error) throw error;

    let totalSpent = 0;
    let totalOrdersCount = orders?.length || 0;
    let completedOrdersCount = 0;

    const itemsList = [];

    for (const o of orders || []) {
      if (o.status === 'delivered' || o.status === 'paid') {
        completedOrdersCount++;
      }
      if (o.status !== 'cancelled') {
        totalSpent += Number(o.total) || 0;
      }

      itemsList.push({
        id: o.id,
        orderNumber: o.orderNumber,
        date: o.createdAt,
        status: o.status,
        total: Math.round((Number(o.total) || 0) * 100) / 100,
        paymentProvider: o.paymentProvider,
        itemCount: o.OrderSuborder?.reduce(
          (acc, sub) => acc + (sub.OrderLineItem?.length || 0),
          0
        ) || 0,
      });
    }

    res.json({
      summary: {
        totalSpent: Math.round(totalSpent * 100) / 100,
        totalOrdersCount,
        completedOrdersCount,
      },
      orders: itemsList,
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

export default router;
