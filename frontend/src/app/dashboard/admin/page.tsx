"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { SITE_NAME_SHORT } from "@/lib/site";
import { formatPrice } from "@/lib/currency";
import { toast } from "sonner";

// ── Types ─────────────────────────────────────────────────────────────

type AdminTab =
  | "overview"
  | "vendors"
  | "products"
  | "orders"
  | "users"
  | "coupons"
  | "categories";

type Analytics = {
  users: number;
  vendors: number;
  products: number;
  orders: number;
  grossRevenue: number;
  platformCommission: number;
};

type VendorRow = {
  _id: string;
  id?: string;
  storeName: string;
  slug: string;
  description?: string;
  logo?: string;
  banner?: string;
  approvalStatus: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  commissionOverridePercent?: number | null;
  createdAt: string;
  user?: { name?: string; email?: string; phone?: string; createdAt?: string };
};

type ProductRow = {
  _id: string;
  id?: string;
  title: string;
  slug: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  featured: boolean;
  active: boolean;
  images: string[];
  vendor?: { storeName: string; slug: string };
  category?: { name: string; slug: string };
  createdAt: string;
};

type OrderRow = {
  _id?: string;
  id: string;
  orderNumber: string;
  total: number;
  subtotal: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  user?: { name?: string; email?: string };
  shippingName?: string;
  shippingAddress?: string;
  shippingCity?: string;
  shippingPhone?: string;
  suborders?: Array<{
    id: string;
    subtotal: number;
    commissionTotal: number;
    vendorPayoutTotal: number;
    status: string;
    vendor?: { storeName: string };
    items?: Array<{
      id: string;
      title: string;
      price: number;
      quantity: number;
      lineTotal: number;
      productImage?: string;
    }>;
  }>;
};

type UserRow = {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: "customer" | "vendor" | "admin";
  phone?: string;
  avatar?: string;
  createdAt: string;
};

type CouponRow = {
  _id: string;
  id?: string;
  code: string;
  discountType: "percent" | "fixed";
  discountValue: number;
  minOrderAmount?: number;
  maxUses?: number;
  usesCount: number;
  expiresAt?: string;
  active: boolean;
  description?: string;
  createdAt: string;
};

type CategoryRow = {
  _id: string;
  id?: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
};

// ── Main Admin Dashboard Component ─────────────────────────────────────

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [loading, setLoading] = useState(true);

  // Data states
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [usersList, setUsersList] = useState<UserRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);

  // Search & Filter States
  const [vendorFilter, setVendorFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [vendorSearch, setVendorSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");

  // Vendor Action Modals
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectModalVendor, setRejectModalVendor] = useState<VendorRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [commissionModalVendor, setCommissionModalVendor] = useState<VendorRow | null>(null);
  const [commissionValue, setCommissionValue] = useState<string>("");

  // Order Details Modal & Status Update
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<OrderRow | null>(null);
  const [orderUpdatingStatus, setOrderUpdatingStatus] = useState(false);

  // Delete Confirmation Modal (replaces browser confirm() which can be blocked)
  const [deleteConfirm, setDeleteConfirm] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // User Modals (Create & Edit)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"customer" | "vendor" | "admin">("customer");
  const [newUserPhone, setNewUserPhone] = useState("");

  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserPhone, setEditUserPhone] = useState("");
  const [editUserRole, setEditUserRole] = useState<"customer" | "vendor" | "admin">("customer");
  const [editUserPassword, setEditUserPassword] = useState("");

  // Coupon Creation Modal
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percent" | "fixed">("percent");
  const [newCouponValue, setNewCouponValue] = useState("");
  const [newCouponMinOrder, setNewCouponMinOrder] = useState("");
  const [newCouponMaxUses, setNewCouponMaxUses] = useState("");
  const [newCouponExpiry, setNewCouponExpiry] = useState("");
  const [newCouponDesc, setNewCouponDesc] = useState("");

  // Category Creation & Edit Modals
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatSlug, setNewCatSlug] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatImage, setNewCatImage] = useState("");

  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatSlug, setEditCatSlug] = useState("");
  const [editCatDesc, setEditCatDesc] = useState("");
  const [editCatImage, setEditCatImage] = useState("");

  // ── Fetching Data ──────────────────────────────────────────────────

  const loadAllData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [
        analyticsRes,
        vendorsRes,
        productsRes,
        ordersRes,
        usersRes,
        couponsRes,
        categoriesRes,
      ] = await Promise.all([
        apiFetch<Analytics>("/admin/analytics", { token }).catch(() => null),
        apiFetch<VendorRow[]>("/admin/vendors", { token }).catch(() => []),
        apiFetch<ProductRow[]>("/admin/products", { token }).catch(() => []),
        apiFetch<OrderRow[]>("/admin/orders", { token }).catch(() => []),
        apiFetch<UserRow[]>("/admin/users", { token }).catch(() => []),
        apiFetch<CouponRow[]>("/coupons", { token }).catch(() => []),
        apiFetch<CategoryRow[]>("/categories").catch(() => []),
      ]);

      if (analyticsRes) setAnalytics(analyticsRes);
      setVendors(vendorsRes || []);
      setProducts(productsRes || []);
      setOrders(ordersRes || []);
      setUsersList(usersRes || []);
      setCoupons(couponsRes || []);
      setCategories(categoriesRes || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // ── Vendor Actions ─────────────────────────────────────────────────

  const handleApproveVendor = async (id: string) => {
    setActionLoading(id);
    try {
      await apiFetch(`/admin/vendors/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ approvalStatus: "approved" }),
        token,
      });
      toast.success("Vendor store approved successfully!");
      loadAllData();
    } catch (e: any) {
      toast.error(e.message || "Approval failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectVendor = async () => {
    if (!rejectModalVendor) return;
    const id = rejectModalVendor._id || rejectModalVendor.id!;
    setActionLoading(id);
    try {
      await apiFetch(`/admin/vendors/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          approvalStatus: "rejected",
          rejectionReason: rejectReason || "Store application did not meet platform guidelines.",
        }),
        token,
      });
      toast.success("Vendor application rejected.");
      setRejectModalVendor(null);
      setRejectReason("");
      loadAllData();
    } catch (e: any) {
      toast.error(e.message || "Rejection failed");
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveCommission = async () => {
    if (!commissionModalVendor) return;
    const id = commissionModalVendor._id || commissionModalVendor.id!;
    setActionLoading(id);
    try {
      const val = commissionValue.trim() === "" ? null : Number(commissionValue);
      await apiFetch(`/admin/vendors/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ commissionOverridePercent: val }),
        token,
      });
      toast.success("Commission rate updated for store.");
      setCommissionModalVendor(null);
      loadAllData();
    } catch (e: any) {
      toast.error(e.message || "Commission update failed");
    } finally {
      setActionLoading(null);
    }
  };

  // ── Product Actions ────────────────────────────────────────────────

  const handleToggleProductFeatured = async (product: ProductRow) => {
    const id = product._id || product.id!;
    try {
      await apiFetch(`/admin/products/${id}/featured`, {
        method: "PATCH",
        body: JSON.stringify({ featured: !product.featured }),
        token,
      });
      toast.success(product.featured ? "Product unfeatured" : "Product marked as Featured!");
      setProducts((prev) =>
        prev.map((p) => ((p._id || p.id) === id ? { ...p, featured: !p.featured } : p))
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to update product");
    }
  };

  const handleToggleProductActive = async (product: ProductRow) => {
    const id = product._id || product.id!;
    try {
      await apiFetch(`/admin/products/${id}/active`, {
        method: "PATCH",
        body: JSON.stringify({ active: !product.active }),
        token,
      });
      toast.success(product.active ? "Product hidden from catalog" : "Product published to catalog");
      setProducts((prev) =>
        prev.map((p) => ((p._id || p.id) === id ? { ...p, active: !p.active } : p))
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to update status");
    }
  };

  const handleDeleteProduct = (id: string, title: string) => {
    setDeleteConfirm({
      title: "Delete Product",
      message: `Permanently delete "${title}" from the catalog? This cannot be undone.`,
      onConfirm: async () => {
        setDeleteConfirm(null);
        try {
          await apiFetch(`/admin/products/${id}`, { method: "DELETE", token });
          toast.success("Product deleted successfully");
          setProducts((prev) => prev.filter((p) => (p._id || p.id) !== id));
          if (analytics) setAnalytics({ ...analytics, products: Math.max(0, analytics.products - 1) });
        } catch (e: any) {
          toast.error(e.message || "Failed to delete product");
        }
      },
    });
  };

  // ── Order Status Update Action ─────────────────────────────────────

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    setOrderUpdatingStatus(true);
    try {
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
        token,
      });
      toast.success(`Order status updated to ${newStatus}`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrderDetails && selectedOrderDetails.id === orderId) {
        setSelectedOrderDetails({ ...selectedOrderDetails, status: newStatus });
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to update order status");
    } finally {
      setOrderUpdatingStatus(false);
    }
  };

  // ── User Management Actions (Create, Edit, Role, Delete) ──────────

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword) {
      toast.error("Name, email, and password are required");
      return;
    }
    try {
      const created = await apiFetch<UserRow>("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: newUserName.trim(),
          email: newUserEmail.trim(),
          password: newUserPassword,
          role: newUserRole,
          phone: newUserPhone.trim(),
        }),
        token,
      });
      toast.success(`User "${created.name}" created successfully`);
      setIsUserModalOpen(false);
      setNewUserName("");
      setNewUserEmail("");
      setNewUserPassword("");
      setNewUserRole("customer");
      setNewUserPhone("");
      loadAllData();
    } catch (e: any) {
      toast.error(e.message || "Failed to create user account");
    }
  };

  const handleOpenEditUser = (u: UserRow) => {
    setEditingUser(u);
    setEditUserName(u.name || "");
    setEditUserEmail(u.email || "");
    setEditUserPhone(u.phone || "");
    setEditUserRole(u.role || "customer");
    setEditUserPassword("");
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const id = editingUser._id || editingUser.id!;
    try {
      const body: any = {
        name: editUserName.trim(),
        email: editUserEmail.trim(),
        phone: editUserPhone.trim(),
        role: editUserRole,
      };
      if (editUserPassword.trim()) {
        body.password = editUserPassword.trim();
      }
      const updated = await apiFetch<UserRow>(`/admin/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
        token,
      });
      toast.success(`Account details updated for ${updated.name}`);
      setEditingUser(null);
      setUsersList((prev) =>
        prev.map((u) => ((u._id || u.id) === id ? { ...u, ...updated } : u))
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to update account");
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: "customer" | "vendor" | "admin") => {
    try {
      await apiFetch(`/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
        token,
      });
      toast.success(`User role updated to ${newRole}`);
      setUsersList((prev) =>
        prev.map((u) => ((u._id || u.id) === userId ? { ...u, role: newRole } : u))
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to change user role");
    }
  };

  const handleDeleteUser = (userId: string, userName: string) => {
    const currentAdminId = (user as any)?._id || (user as any)?.id;
    if (currentAdminId === userId) {
      toast.error("You cannot delete your own admin account.");
      return;
    }
    setDeleteConfirm({
      title: "Delete User Account",
      message: `Permanently remove "${userName}"? This will delete their profile and unassign all associated data. This cannot be undone.`,
      onConfirm: async () => {
        setDeleteConfirm(null);
        try {
          await apiFetch(`/admin/users/${userId}`, { method: "DELETE", token });
          toast.success(`User "${userName}" deleted successfully`);
          setUsersList((prev) => prev.filter((u) => (u._id || u.id) !== userId));
          if (analytics) setAnalytics({ ...analytics, users: Math.max(0, analytics.users - 1) });
        } catch (e: any) {
          toast.error(e.message || "Failed to delete user account");
        }
      },
    });
  };

  // ── Coupon Actions ─────────────────────────────────────────────────

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim() || !newCouponValue) {
      toast.error("Please provide code and discount value");
      return;
    }
    try {
      const body = {
        code: newCouponCode.trim().toUpperCase(),
        discountType: newCouponType,
        discountValue: Number(newCouponValue),
        minOrderAmount: newCouponMinOrder ? Number(newCouponMinOrder) : undefined,
        maxUses: newCouponMaxUses ? Number(newCouponMaxUses) : undefined,
        expiresAt: newCouponExpiry ? new Date(newCouponExpiry).toISOString() : undefined,
        description: newCouponDesc,
      };
      await apiFetch("/coupons", {
        method: "POST",
        body: JSON.stringify(body),
        token,
      });
      toast.success(`Coupon ${newCouponCode.toUpperCase()} created!`);
      setIsCouponModalOpen(false);
      setNewCouponCode("");
      setNewCouponValue("");
      setNewCouponMinOrder("");
      setNewCouponMaxUses("");
      setNewCouponExpiry("");
      setNewCouponDesc("");
      loadAllData();
    } catch (e: any) {
      toast.error(e.message || "Failed to create coupon");
    }
  };

  const handleToggleCoupon = async (coupon: CouponRow) => {
    const id = coupon._id || coupon.id!;
    try {
      await apiFetch(`/admin/coupons/${id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify({ active: !coupon.active }),
        token,
      });
      toast.success(coupon.active ? "Coupon deactivated" : "Coupon activated");
      setCoupons((prev) =>
        prev.map((c) => ((c._id || c.id) === id ? { ...c, active: !c.active } : c))
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to toggle coupon");
    }
  };

  const handleDeleteCoupon = (id: string, code: string) => {
    setDeleteConfirm({
      title: "Delete Coupon",
      message: `Delete coupon code "${code}"? It will no longer be redeemable by customers.`,
      onConfirm: async () => {
        setDeleteConfirm(null);
        try {
          await apiFetch(`/coupons/${id}`, { method: "DELETE", token });
          toast.success("Coupon deleted");
          setCoupons((prev) => prev.filter((c) => (c._id || c.id) !== id));
        } catch (e: any) {
          toast.error(e.message || "Failed to delete coupon");
        }
      },
    });
  };

  // ── Category Actions (Create, Edit, Delete) ─────────────────────────

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) {
      toast.error("Category name is required");
      return;
    }
    const slug = newCatSlug.trim() || newCatName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    try {
      await apiFetch("/categories", {
        method: "POST",
        body: JSON.stringify({
          name: newCatName.trim(),
          slug,
          description: newCatDesc,
          image: newCatImage.trim() || undefined,
        }),
        token,
      });
      toast.success(`Category "${newCatName}" created!`);
      setIsCategoryModalOpen(false);
      setNewCatName("");
      setNewCatSlug("");
      setNewCatDesc("");
      setNewCatImage("");
      loadAllData();
    } catch (e: any) {
      toast.error(e.message || "Failed to create category");
    }
  };

  const handleOpenEditCategory = (cat: CategoryRow) => {
    setEditingCategory(cat);
    setEditCatName(cat.name || "");
    setEditCatSlug(cat.slug || "");
    setEditCatDesc(cat.description || "");
    setEditCatImage(cat.image || "");
  };

  const handleSaveEditCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    const id = editingCategory._id || editingCategory.id!;
    if (!editCatName.trim()) {
      toast.error("Category name is required");
      return;
    }
    try {
      const updated = await apiFetch<CategoryRow>(`/categories/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editCatName.trim(),
          slug: editCatSlug.trim() || editCatName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          description: editCatDesc,
          image: editCatImage.trim() || undefined,
        }),
        token,
      });
      toast.success(`Category "${updated.name}" updated!`);
      setEditingCategory(null);
      setCategories((prev) =>
        prev.map((c) => ((c._id || c.id) === id ? { ...c, ...updated } : c))
      );
    } catch (e: any) {
      toast.error(e.message || "Failed to update category");
    }
  };

  const handleDeleteCategory = (id: string, name: string) => {
    setDeleteConfirm({
      title: "Delete Category",
      message: `Delete category "${name}"? Existing catalog products may lose their category association.`,
      onConfirm: async () => {
        setDeleteConfirm(null);
        try {
          await apiFetch(`/categories/${id}`, { method: "DELETE", token });
          toast.success(`Category "${name}" deleted`);
          setCategories((prev) => prev.filter((c) => (c._id || c.id) !== id));
        } catch (e: any) {
          toast.error(e.message || "Failed to delete category");
        }
      },
    });
  };

  // ── Filtered Computations ─────────────────────────────────────────

  const pendingVendors = useMemo(() => {
    return vendors.filter((v) => v.approvalStatus === "pending");
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      if (vendorFilter !== "all" && v.approvalStatus !== vendorFilter) return false;
      if (vendorSearch) {
        const q = vendorSearch.toLowerCase();
        const matchName = v.storeName?.toLowerCase().includes(q);
        const matchEmail = v.user?.email?.toLowerCase().includes(q);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [vendors, vendorFilter, vendorSearch]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (productSearch) {
        const q = productSearch.toLowerCase();
        const matchTitle = p.title?.toLowerCase().includes(q);
        const matchVendor = p.vendor?.storeName?.toLowerCase().includes(q);
        const matchCat = p.category?.name?.toLowerCase().includes(q);
        if (!matchTitle && !matchVendor && !matchCat) return false;
      }
      return true;
    });
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
      if (orderSearch) {
        const q = orderSearch.toLowerCase();
        const matchNum = o.orderNumber?.toLowerCase().includes(q);
        const matchEmail = o.user?.email?.toLowerCase().includes(q);
        const matchName = o.user?.name?.toLowerCase().includes(q);
        if (!matchNum && !matchEmail && !matchName) return false;
      }
      return true;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u) => {
      if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
      if (userSearch) {
        const q = userSearch.toLowerCase();
        const matchName = u.name?.toLowerCase().includes(q);
        const matchEmail = u.email?.toLowerCase().includes(q);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [usersList, userRoleFilter, userSearch]);

  // ── Authentication Checks ──────────────────────────────────────────

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
          <ShieldIcon className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Admin Authentication Required</h1>
        <p className="mt-2 text-sm text-zinc-500">Sign in with a platform administrator account to access this workspace.</p>
        <Link
          href="/admin/login"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-amber-600 dark:bg-amber-600 dark:text-zinc-950"
        >
          <span>Admin Sign In</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
          <LockIcon className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Restricted Platform Area</h1>
        <p className="mt-2 text-sm text-zinc-500">
          You are currently signed in as a <span className="font-semibold capitalize text-zinc-800 dark:text-zinc-200">{user.role}</span>. This portal is strictly restricted to platform administrators.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            Back to Marketplace
          </Link>
          <Link
            href="/admin/login"
            className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 dark:bg-amber-600 dark:text-zinc-950"
          >
            Switch to Admin
          </Link>
        </div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-zinc-50/60 pb-20 dark:bg-zinc-950">
      
      {/* ── Top Executive Header ── */}
      <div className="border-b border-zinc-200/90 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/90 sticky top-16 z-40 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" />
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Control Center
                </span>
                <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-800 dark:bg-purple-950/60 dark:text-purple-300">
                  Platform Admin
                </span>
              </div>
              <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                {SITE_NAME_SHORT} Administrator Suite
              </h1>
            </div>

            {/* Top Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={loadAllData}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                title="Refresh live data"
              >
                <RefreshIcon className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Sync Data</span>
              </button>

              <Link
                href="/dashboard/admin/reports"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-500 active:scale-95"
              >
                <ChartIcon className="h-3.5 w-3.5" />
                <span>Executive Reports</span>
              </Link>

              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <span>Live Marketplace</span>
                <ExternalLinkIcon className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
            </div>
          </div>

          {/* ── Sub-Navigation Tabs ── */}
          <div className="mt-5 -mb-4 flex gap-2 overflow-x-auto pb-4 no-scrollbar border-t border-zinc-100 pt-3 dark:border-zinc-800">
            <TabButton
              id="overview"
              label="Overview"
              icon={<HomeIcon className="h-4 w-4" />}
              active={activeTab === "overview"}
              onClick={() => setActiveTab("overview")}
            />
            <TabButton
              id="vendors"
              label="Vendors & Stores"
              icon={<StoreIcon className="h-4 w-4" />}
              badge={pendingVendors.length > 0 ? `${pendingVendors.length} new` : undefined}
              badgeColor="amber"
              active={activeTab === "vendors"}
              onClick={() => setActiveTab("vendors")}
            />
            <TabButton
              id="products"
              label="Catalog Oversight"
              icon={<PackageIcon className="h-4 w-4" />}
              badge={products.length ? String(products.length) : undefined}
              active={activeTab === "products"}
              onClick={() => setActiveTab("products")}
            />
            <TabButton
              id="orders"
              label="Live Orders"
              icon={<CartIcon className="h-4 w-4" />}
              badge={orders.length ? String(orders.length) : undefined}
              active={activeTab === "orders"}
              onClick={() => setActiveTab("orders")}
            />
            <TabButton
              id="users"
              label="Users & Staff"
              icon={<UsersIcon className="h-4 w-4" />}
              badge={usersList.length ? String(usersList.length) : undefined}
              active={activeTab === "users"}
              onClick={() => setActiveTab("users")}
            />
            <TabButton
              id="coupons"
              label="Discounts & Coupons"
              icon={<TagIcon className="h-4 w-4" />}
              active={activeTab === "coupons"}
              onClick={() => setActiveTab("coupons")}
            />
            <TabButton
              id="categories"
              label="Categories"
              icon={<FolderIcon className="h-4 w-4" />}
              active={activeTab === "categories"}
              onClick={() => setActiveTab("categories")}
            />
          </div>
        </div>
      </div>

      {/* ── Main Container ── */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">

        {/* ══════════════════════════════════════════════════════════════
            TAB 1: OVERVIEW & PLATFORM PULSE
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-in fade-in duration-200">
            
            {/* Urgent Alerts Banner (if any pending vendors) */}
            {pendingVendors.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5 shadow-sm dark:border-amber-800/80 dark:bg-amber-950/40">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow">
                    <StoreIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                      {pendingVendors.length} Vendor Application{pendingVendors.length > 1 ? "s" : ""} Awaiting Review
                    </h3>
                    <p className="mt-0.5 text-xs text-amber-800/80 dark:text-amber-300/80">
                      Stores cannot publish products or take orders until reviewed and approved by admin.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("vendors");
                    setVendorFilter("pending");
                  }}
                  className="inline-flex items-center justify-center rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-500 transition"
                >
                  Review Applications Now
                </button>
              </div>
            )}

            {/* KPI Cards Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-zinc-900 dark:text-white">Platform Performance Indicators</h2>
                <span className="text-xs text-zinc-500">Live Synchronized Ledger</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatMetricCard
                  title="Gross Platform Volume"
                  value={analytics ? formatPrice(analytics.grossRevenue) : "—"}
                  subtitle="Total customer checkout spend"
                  accent="amber"
                  icon={<CurrencyIcon className="h-6 w-6" />}
                />
                <StatMetricCard
                  title="Earned Platform Commission"
                  value={analytics ? formatPrice(analytics.platformCommission) : "—"}
                  subtitle="Net platform revenue retainage"
                  accent="emerald"
                  icon={<CashIcon className="h-6 w-6" />}
                />
                <StatMetricCard
                  title="Total Processed Orders"
                  value={analytics ? String(analytics.orders) : "—"}
                  subtitle="All completed & active orders"
                  icon={<CartIcon className="h-6 w-6" />}
                />
                <StatMetricCard
                  title="Active Stores & Vendors"
                  value={analytics ? String(analytics.vendors) : "—"}
                  subtitle={`${pendingVendors.length} awaiting approval`}
                  icon={<StoreIcon className="h-6 w-6" />}
                />
                <StatMetricCard
                  title="Catalog Products"
                  value={analytics ? String(analytics.products) : "—"}
                  subtitle="Listed live merchandise"
                  icon={<PackageIcon className="h-6 w-6" />}
                />
                <StatMetricCard
                  title="Registered Users"
                  value={analytics ? String(analytics.users) : "—"}
                  subtitle="Customers, vendors, & admins"
                  icon={<UsersIcon className="h-6 w-6" />}
                />
              </div>
            </div>

            {/* Quick Actions & Recent Orders Snapshot */}
            <div className="grid gap-6 lg:grid-cols-3">
              
              {/* Quick Actions Column */}
              <div className="space-y-4 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Admin Quick Dispatch</h3>
                <p className="text-xs text-zinc-500">Rapid administrative tools & shortcuts</p>
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("users");
                      setIsUserModalOpen(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-200/80 p-3 text-left transition hover:border-amber-500/60 hover:bg-amber-50/50 dark:border-zinc-800 dark:hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400">
                        <UsersIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-white">Provision User / Staff</p>
                        <p className="text-[10px] text-zinc-500">Create new administrator or account</p>
                      </div>
                    </div>
                    <PlusIcon className="h-4 w-4 text-zinc-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("coupons");
                      setIsCouponModalOpen(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-200/80 p-3 text-left transition hover:border-amber-500/60 hover:bg-amber-50/50 dark:border-zinc-800 dark:hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                        <TagIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-white">Create Promo Coupon</p>
                        <p className="text-[10px] text-zinc-500">Add percentage or fixed platform deal</p>
                      </div>
                    </div>
                    <PlusIcon className="h-4 w-4 text-zinc-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("categories");
                      setIsCategoryModalOpen(true);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-200/80 p-3 text-left transition hover:border-amber-500/60 hover:bg-amber-50/50 dark:border-zinc-800 dark:hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400">
                        <FolderIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-white">Add Catalog Category</p>
                        <p className="text-[10px] text-zinc-500">Define marketplace departments</p>
                      </div>
                    </div>
                    <PlusIcon className="h-4 w-4 text-zinc-400" />
                  </button>

                  <Link
                    href="/dashboard/admin/reports"
                    className="flex w-full items-center justify-between rounded-xl border border-zinc-200/80 p-3 text-left transition hover:border-amber-500/60 hover:bg-amber-50/50 dark:border-zinc-800 dark:hover:bg-zinc-800"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                        <ChartIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-zinc-900 dark:text-white">Export Financial Audit</p>
                        <p className="text-[10px] text-zinc-500">Download CSV & printable ledgers</p>
                      </div>
                    </div>
                    <ArrowRightIcon className="h-4 w-4 text-zinc-400" />
                  </Link>
                </div>
              </div>

              {/* Recent Orders Snapshot (2 Columns) */}
              <div className="lg:col-span-2 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">Recent Customer Transactions</h3>
                    <p className="text-xs text-zinc-500">Latest platform orders & status</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                  >
                    View All Orders →
                  </button>
                </div>

                {orders.length === 0 ? (
                  <div className="py-10 text-center text-xs text-zinc-500">No orders recorded yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-100 text-[11px] font-semibold text-zinc-400 dark:border-zinc-800">
                          <th className="pb-2">Order</th>
                          <th className="pb-2">Customer</th>
                          <th className="pb-2">Total</th>
                          <th className="pb-2">Status</th>
                          <th className="pb-2 text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                        {orders.slice(0, 5).map((o) => (
                          <tr key={o.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                            <td className="py-2.5 font-semibold text-zinc-900 dark:text-white">
                              {o.orderNumber}
                            </td>
                            <td className="py-2.5 text-zinc-600 dark:text-zinc-300 truncate max-w-[120px]">
                              {o.user?.name || o.user?.email || "Guest"}
                            </td>
                            <td className="py-2.5 font-bold text-amber-700 dark:text-amber-400">
                              {formatPrice(o.total)}
                            </td>
                            <td className="py-2.5">
                              <OrderStatusBadge status={o.status} />
                            </td>
                            <td className="py-2.5 text-right text-zinc-400">
                              {new Date(o.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 2: VENDORS & STORE OVERSIGHT
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "vendors" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            
            {/* Header & Sub-filters */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Store & Vendor Management</h2>
                <p className="text-xs text-zinc-500">Manage seller applications, active store profiles, and commission rates.</p>
              </div>

              {/* Search & Filter pills */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Search store name, email..."
                  value={vendorSearch}
                  onChange={(e) => setVendorSearch(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />

                <div className="flex rounded-xl border border-zinc-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900 text-xs font-semibold">
                  <button
                    onClick={() => setVendorFilter("all")}
                    className={`rounded-lg px-3 py-1 transition ${vendorFilter === "all" ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"}`}
                  >
                    All ({vendors.length})
                  </button>
                  <button
                    onClick={() => setVendorFilter("pending")}
                    className={`rounded-lg px-3 py-1 transition flex items-center gap-1.5 ${vendorFilter === "pending" ? "bg-amber-600 text-white" : "text-amber-700 hover:text-amber-900 dark:text-amber-400"}`}
                  >
                    <span>Pending</span>
                    {pendingVendors.length > 0 && (
                      <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] font-bold text-amber-900">
                        {pendingVendors.length}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setVendorFilter("approved")}
                    className={`rounded-lg px-3 py-1 transition ${vendorFilter === "approved" ? "bg-emerald-600 text-white" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"}`}
                  >
                    Approved
                  </button>
                  <button
                    onClick={() => setVendorFilter("rejected")}
                    className={`rounded-lg px-3 py-1 transition ${vendorFilter === "rejected" ? "bg-red-600 text-white" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400"}`}
                  >
                    Rejected
                  </button>
                </div>
              </div>
            </div>

            {/* Vendor Cards/Table */}
            {filteredVendors.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center dark:border-zinc-800">
                <StoreIcon className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-500">No vendor stores matching your current filter.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredVendors.map((v) => {
                  const id = v._id || v.id!;
                  const isPending = v.approvalStatus === "pending";
                  const isApproved = v.approvalStatus === "approved";
                  return (
                    <div
                      key={id}
                      className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div>
                        {/* Store Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 font-bold text-white shadow-inner text-sm">
                              {v.storeName?.[0]?.toUpperCase() || "S"}
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-zinc-900 dark:text-white line-clamp-1">
                                {v.storeName}
                              </h3>
                              <p className="text-[11px] text-zinc-400">/{v.slug}</p>
                            </div>
                          </div>
                          <VendorStatusBadge status={v.approvalStatus} />
                        </div>

                        {/* Store Description / Details */}
                        <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2">
                          {v.description || "Campus seller on KTU E-MARKET."}
                        </p>

                        {/* Owner Metadata */}
                        <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500 dark:border-zinc-800">
                          <p className="flex items-center justify-between">
                            <span>Owner:</span>
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">{v.user?.name || "—"}</span>
                          </p>
                          <p className="flex items-center justify-between">
                            <span>Email:</span>
                            <span className="font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[170px]">{v.user?.email || "—"}</span>
                          </p>
                          <p className="flex items-center justify-between">
                            <span>Commission Rate:</span>
                            <span className="font-bold text-amber-700 dark:text-amber-400">
                              {v.commissionOverridePercent != null
                                ? `${v.commissionOverridePercent}% (Custom)`
                                : "10% (Platform Standard)"}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="mt-5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                        {isPending ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={actionLoading === id}
                              onClick={() => handleApproveVendor(id)}
                              className="flex-1 rounded-xl bg-emerald-600 py-2 text-center text-xs font-bold text-white shadow-sm hover:bg-emerald-500 transition disabled:opacity-50"
                            >
                              {actionLoading === id ? "Approving…" : "Approve Store"}
                            </button>
                            <button
                              type="button"
                              disabled={actionLoading === id}
                              onClick={() => {
                                setRejectModalVendor(v);
                                setRejectReason("");
                              }}
                              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 transition dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCommissionModalVendor(v);
                                setCommissionValue(v.commissionOverridePercent != null ? String(v.commissionOverridePercent) : "");
                              }}
                              className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 transition dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                              Set Commission %
                            </button>

                            {isApproved && (
                              <Link
                                href={`/vendor/${v.slug}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 hover:underline dark:text-amber-400"
                              >
                                <span>Visit Store</span>
                                <ExternalLinkIcon className="h-3 w-3" />
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 3: PRODUCT CATALOG OVERSIGHT
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "products" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Catalog Product Oversight</h2>
                <p className="text-xs text-zinc-500">Monitor all items published across platform stores, toggle featured items, or moderate listings.</p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search product, seller, category..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
            </div>

            {/* Products Table */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center dark:border-zinc-800">
                <PackageIcon className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-500">No products found.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50/80 text-[11px] font-bold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50">
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Store / Vendor</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3 text-center">Featured</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                      {filteredProducts.map((p) => {
                        const id = p._id || p.id!;
                        const firstImage = p.images?.[0] || "/placeholder-product.png";
                        const vendorSlug = p.vendor?.slug || "store";
                        return (
                          <tr key={id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition">
                            <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-white">
                              <div className="flex items-center gap-3">
                                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                                  <Image
                                    src={firstImage}
                                    alt={p.title}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                  />
                                </div>
                                <div>
                                  <p className="font-semibold line-clamp-1 max-w-[200px]">{p.title}</p>
                                  <span className="text-[10px] text-zinc-400">/{p.slug}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                              <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold dark:bg-zinc-800">
                                {p.vendor?.storeName || "Platform"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {p.category?.name || "General"}
                            </td>
                            <td className="px-4 py-3 font-bold text-amber-700 dark:text-amber-400">
                              {formatPrice(p.price)}
                            </td>
                            <td className="px-4 py-3">
                              {p.stock > 10 ? (
                                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{p.stock} units</span>
                              ) : p.stock > 0 ? (
                                <span className="text-amber-700 dark:text-amber-400 font-semibold">{p.stock} low</span>
                              ) : (
                                <span className="text-red-600 font-semibold">Out of Stock</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleToggleProductFeatured(p)}
                                title={p.featured ? "Remove from Featured" : "Mark as Featured"}
                                className={`rounded-lg p-1.5 transition ${p.featured ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300" : "text-zinc-300 hover:text-amber-500 dark:text-zinc-600"}`}
                              >
                                <StarIcon className="h-4 w-4" filled={p.featured} />
                              </button>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleToggleProductActive(p)}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.active !== false ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"}`}
                              >
                                {p.active !== false ? "Active" : "Hidden"}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Link
                                  href={`/product/${vendorSlug}/${p.slug}`}
                                  target="_blank"
                                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800"
                                  title="View on live store"
                                >
                                  <ExternalLinkIcon className="h-4 w-4" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(id, p.title)}
                                  className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/50"
                                  title="Delete product"
                                >
                                  <TrashIcon className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 4: LIVE GLOBAL ORDERS LEDGER
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "orders" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Live Platform Order Ledger</h2>
                <p className="text-xs text-zinc-500">Track all customer orders, split suborders, and platform commission settlement.</p>
              </div>

              {/* Order Search & Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Order #, customer email..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="pending_payment">Pending Payment</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Orders Table */}
            {filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center dark:border-zinc-800">
                <CartIcon className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-500">No orders match your filter criteria.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50/80 text-[11px] font-bold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50">
                        <th className="px-4 py-3">Order Number</th>
                        <th className="px-4 py-3">Customer</th>
                        <th className="px-4 py-3">Payment Method</th>
                        <th className="px-4 py-3">Gross Total</th>
                        <th className="px-4 py-3">Order Status</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition">
                          <td className="px-4 py-3 font-bold text-zinc-900 dark:text-white">
                            {o.orderNumber}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-zinc-900 dark:text-white">{o.user?.name || "Guest"}</p>
                            <p className="text-[10px] text-zinc-400">{o.user?.email || "—"}</p>
                          </td>
                          <td className="px-4 py-3 capitalize text-zinc-600 dark:text-zinc-300">
                            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium dark:bg-zinc-800">
                              {o.paymentMethod?.replace("_", " ") || "Card"}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-amber-700 dark:text-amber-400">
                            {formatPrice(o.total)}
                          </td>
                          <td className="px-4 py-3">
                            <OrderStatusBadge status={o.status} />
                          </td>
                          <td className="px-4 py-3 text-zinc-500">
                            {new Date(o.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedOrderDetails(o)}
                              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 5: USERS & STAFF ACCESS
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "users" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">User Accounts & Access Control</h2>
                <p className="text-xs text-zinc-500">Manage member privileges, switch user roles (customer, vendor, admin), provision new staff, or edit profiles.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-500 transition"
                >
                  <PlusIcon className="h-4 w-4" />
                  <span>Provision Account</span>
                </button>

                <input
                  type="text"
                  placeholder="Search name, email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />

                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                >
                  <option value="all">All Roles</option>
                  <option value="customer">Customers</option>
                  <option value="vendor">Vendors</option>
                  <option value="admin">Administrators</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            {filteredUsers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center dark:border-zinc-800">
                <UsersIcon className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-500">No users found.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50/80 text-[11px] font-bold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50">
                        <th className="px-4 py-3">Member</th>
                        <th className="px-4 py-3">Email Address</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Joined Date</th>
                        <th className="px-4 py-3">Role Privilege</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                      {filteredUsers.map((u) => {
                        const id = u._id || u.id!;
                        const currentAdminId = (user as any)?._id;
                        const isSelf = currentAdminId === id;
                        return (
                          <tr key={id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition">
                            <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-white">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-200 text-[11px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                                  {u.name?.[0]?.toUpperCase() || "U"}
                                </div>
                                <div>
                                  <p className="font-semibold">{u.name}</p>
                                  {isSelf && (
                                    <span className="text-[9px] text-amber-600 font-bold uppercase">(You)</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                              {u.email}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {u.phone || "—"}
                            </td>
                            <td className="px-4 py-3 text-zinc-500">
                              {new Date(u.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={u.role}
                                disabled={isSelf}
                                onChange={(e) =>
                                  handleUpdateUserRole(id, e.target.value as "customer" | "vendor" | "admin")
                                }
                                className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold capitalize text-zinc-800 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 disabled:opacity-60"
                              >
                                <option value="customer">Customer</option>
                                <option value="vendor">Vendor</option>
                                <option value="admin">Admin</option>
                              </select>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditUser(u)}
                                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-400"
                                  title="Edit profile & permissions"
                                >
                                  <EditIcon className="h-4 w-4" />
                                </button>
                                {!isSelf && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(id, u.name)}
                                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/50"
                                    title="Delete user"
                                  >
                                    <TrashIcon className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 6: PROMOTIONS & COUPONS STUDIO
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "coupons" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Discount Coupons & Promo Engine</h2>
                <p className="text-xs text-zinc-500">Create promotional voucher codes, set usage limits, minimum checkout thresholds, and monitor redemptions.</p>
              </div>

              <button
                type="button"
                onClick={() => setIsCouponModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-500 transition"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Create New Coupon</span>
              </button>
            </div>

            {/* Coupons List */}
            {coupons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center dark:border-zinc-800">
                <TagIcon className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-500">No active coupon codes created yet.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {coupons.map((c) => {
                  const id = c._id || c.id!;
                  const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date();
                  return (
                    <div
                      key={id}
                      className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm transition dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-sm font-black text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                              {c.code}
                            </span>
                            <p className="mt-2 text-xs text-zinc-500">{c.description || "Platform promotion"}</p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              isExpired
                                ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                                : c.active
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"
                            }`}
                          >
                            {isExpired ? "Expired" : c.active ? "Active" : "Disabled"}
                          </span>
                        </div>

                        <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800">
                          <p className="flex justify-between text-zinc-600 dark:text-zinc-400">
                            <span>Discount:</span>
                            <span className="font-bold text-amber-700 dark:text-amber-400">
                              {c.discountType === "percent" ? `${c.discountValue}% OFF` : `${formatPrice(c.discountValue)} OFF`}
                            </span>
                          </p>
                          {c.minOrderAmount != null && (
                            <p className="flex justify-between text-zinc-600 dark:text-zinc-400">
                              <span>Min Spend:</span>
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200">{formatPrice(c.minOrderAmount)}</span>
                            </p>
                          )}
                          <p className="flex justify-between text-zinc-600 dark:text-zinc-400">
                            <span>Usage:</span>
                            <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                              {c.usesCount} {c.maxUses ? `/ ${c.maxUses} max` : "uses"}
                            </span>
                          </p>
                          {c.expiresAt && (
                            <p className="flex justify-between text-zinc-600 dark:text-zinc-400">
                              <span>Expires:</span>
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                                {new Date(c.expiresAt).toLocaleDateString()}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c)}
                          className="text-xs font-semibold text-zinc-600 hover:text-amber-600 dark:text-zinc-400 dark:hover:text-amber-400"
                        >
                          {c.active ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(id, c.code)}
                          className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            TAB 7: CATEGORIES MANAGEMENT (Add, Edit, Delete, View)
        ══════════════════════════════════════════════════════════════ */}
        {activeTab === "categories" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Product Categories & Departments</h2>
                <p className="text-xs text-zinc-500">Create, edit, organize and manage marketplace product departments.</p>
              </div>

              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-500 transition"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Add Category</span>
              </button>
            </div>

            {/* Categories Grid */}
            {categories.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center dark:border-zinc-800">
                <FolderIcon className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                <p className="mt-2 text-sm text-zinc-500">No categories found.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {categories.map((cat) => {
                  const id = cat._id || cat.id!;
                  return (
                    <div
                      key={id}
                      className="group flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div>
                        {cat.image && (
                          <div className="relative mb-3 h-28 w-full overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                            <Image
                              src={cat.image}
                              alt={cat.name}
                              fill
                              className="object-cover transition duration-300 group-hover:scale-105"
                              unoptimized
                            />
                          </div>
                        )}
                        <h3 className="font-bold text-zinc-900 dark:text-white">{cat.name}</h3>
                        <p className="text-[11px] text-zinc-400">slug: /{cat.slug}</p>
                        {cat.description && (
                          <p className="mt-2 text-xs text-zinc-500 line-clamp-2">{cat.description}</p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
                        <Link
                          href={`/marketplace?category=${encodeURIComponent(cat.slug)}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                        >
                          <span>View in Shop</span>
                          <ExternalLinkIcon className="h-3 w-3" />
                        </Link>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCategory(cat)}
                            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-400"
                            title="Edit category"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(id, cat.name)}
                            className="rounded-lg p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50"
                            title="Delete category"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════
          MODALS & DRAWERS
      ══════════════════════════════════════════════════════════════ */}

      {/* ── Provision User Modal ── */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">Provision New User Account</h3>
              <button onClick={() => setIsUserModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. user@ktu-emarket.local"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Role Privilege</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as "customer" | "vendor" | "admin")}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Phone (Optional)</label>
                  <input
                    type="tel"
                    placeholder="+233..."
                    value={newUserPhone}
                    onChange={(e) => setNewUserPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Initial Password</label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-500 transition"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit User Modal ── */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">Edit User Profile & Role</h3>
              <button onClick={() => setEditingUser(null)} className="text-zinc-400 hover:text-zinc-600">
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditUser} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Full Name</label>
                <input
                  type="text"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={editUserEmail}
                  onChange={(e) => setEditUserEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Role Privilege</label>
                  <select
                    value={editUserRole}
                    onChange={(e) => setEditUserRole(e.target.value as "customer" | "vendor" | "admin")}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="customer">Customer</option>
                    <option value="vendor">Vendor</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Phone</label>
                  <input
                    type="tel"
                    value={editUserPhone}
                    onChange={(e) => setEditUserPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Reset Password (leave empty to keep current)</label>
                <input
                  type="password"
                  placeholder="New password (optional)"
                  value={editUserPassword}
                  onChange={(e) => setEditUserPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-500 transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Category Modal ── */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">Edit Category</h3>
              <button onClick={() => setEditingCategory(null)} className="text-zinc-400 hover:text-zinc-600">
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditCategory} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Category Name</label>
                <input
                  type="text"
                  required
                  value={editCatName}
                  onChange={(e) => setEditCatName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Slug</label>
                <input
                  type="text"
                  required
                  value={editCatSlug}
                  onChange={(e) => setEditCatSlug(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Image URL / Path</label>
                <input
                  type="text"
                  placeholder="e.g. /images/products/... or https://..."
                  value={editCatImage}
                  onChange={(e) => setEditCatImage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Description</label>
                <textarea
                  rows={2}
                  value={editCatDesc}
                  onChange={(e) => setEditCatDesc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-500 transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Reject Reason Modal ── */}
      {rejectModalVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Reject Application: {rejectModalVendor.storeName}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Provide feedback explaining what needs adjustment so the applicant can correct and re-apply.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Please upload clear shop photos or verify business registration details."
              className="mt-4 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalVendor(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading !== null}
                onClick={handleRejectVendor}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-60"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Commission Override Modal ── */}
      {commissionModalVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              Custom Commission Rate: {commissionModalVendor.storeName}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Default platform commission is 10%. Enter a custom percentage override for this specific vendor store (e.g. 8 for 8%), or leave blank for default.
            </p>
            <div className="mt-4">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Commission Rate (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                placeholder="10"
                value={commissionValue}
                onChange={(e) => setCommissionValue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCommissionModalVendor(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading !== null}
                onClick={handleSaveCommission}
                className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-500 disabled:opacity-60"
              >
                Save Rate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Order Inspection & Status Modal ── */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4 dark:border-zinc-800">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                  Order #{selectedOrderDetails.orderNumber}
                </h3>
                <p className="text-xs text-zinc-400">Placed on {new Date(selectedOrderDetails.createdAt).toLocaleString()}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Status Updater */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  Update Order Fulfillment Status
                </span>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">Change processing stage for this customer order.</p>
              </div>
              <select
                disabled={orderUpdatingStatus}
                value={selectedOrderDetails.status}
                onChange={(e) => handleUpdateOrderStatus(selectedOrderDetails.id, e.target.value)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-zinc-900 focus:outline-none dark:border-amber-700 dark:bg-zinc-900 dark:text-white"
              >
                <option value="pending_payment">Pending Payment</option>
                <option value="paid">Paid</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-800/60">
                <p className="font-bold text-zinc-900 dark:text-white mb-1">Customer Information</p>
                <p><span className="text-zinc-400">Name:</span> {selectedOrderDetails.user?.name || selectedOrderDetails.shippingName || "—"}</p>
                <p><span className="text-zinc-400">Email:</span> {selectedOrderDetails.user?.email || "—"}</p>
                <p><span className="text-zinc-400">Phone:</span> {selectedOrderDetails.shippingPhone || "—"}</p>
              </div>
              <div className="rounded-xl bg-zinc-50 p-3.5 dark:bg-zinc-800/60">
                <p className="font-bold text-zinc-900 dark:text-white mb-1">Delivery Destination</p>
                <p><span className="text-zinc-400">Address:</span> {selectedOrderDetails.shippingAddress || "Campus Delivery"}</p>
                <p><span className="text-zinc-400">City/Campus:</span> {selectedOrderDetails.shippingCity || "Koforidua"}</p>
                <p><span className="text-zinc-400">Payment:</span> {selectedOrderDetails.paymentMethod?.replace("_", " ") || "Card"}</p>
              </div>
            </div>

            {/* Suborders and Line Items */}
            <div className="mt-5 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Vendor Suborders & Items</h4>
              {selectedOrderDetails.suborders?.map((sub, i) => (
                <div key={sub.id || i} className="rounded-xl border border-zinc-200/80 p-3.5 dark:border-zinc-800">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-2 text-xs dark:border-zinc-800">
                    <span className="font-bold text-zinc-900 dark:text-white">{sub.vendor?.storeName || "Store Fulfillment"}</span>
                    <span className="text-amber-700 dark:text-amber-400 font-bold">Payout: {formatPrice(sub.vendorPayoutTotal)}</span>
                  </div>
                  <div className="mt-2 space-y-2">
                    {sub.items?.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs">
                        <span className="text-zinc-700 dark:text-zinc-300">{item.title} × {item.quantity}</span>
                        <span className="font-semibold text-zinc-900 dark:text-white">{formatPrice(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
              <span className="text-xs font-semibold text-zinc-500">Gross Customer Checkout:</span>
              <span className="text-base font-black text-amber-700 dark:text-amber-400">{formatPrice(selectedOrderDetails.total)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Create Coupon Modal ── */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">Create Promotional Coupon</h3>
              <button onClick={() => setIsCouponModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCoupon} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Coupon Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CAMPUS20"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 font-mono uppercase text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Discount Type</label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as "percent" | "fixed")}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (GHS)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="e.g. 15"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Min Spend (GHS)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={newCouponMinOrder}
                    onChange={(e) => setNewCouponMinOrder(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="font-semibold text-zinc-700 dark:text-zinc-300">Max Redemptions</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={newCouponMaxUses}
                    onChange={(e) => setNewCouponMaxUses(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Expiry Date</label>
                <input
                  type="date"
                  value={newCouponExpiry}
                  onChange={(e) => setNewCouponExpiry(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Description</label>
                <input
                  type="text"
                  placeholder="e.g. 15% Welcome Discount for Semester Start"
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-500 transition"
                >
                  Publish Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Create Category Modal ── */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">Add Catalog Category</h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Electronics & Gadgets"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Custom Slug (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. electronics-gadgets"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Image URL / Path (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. /images/products/electronics.png or https://..."
                  value={newCatImage}
                  onChange={(e) => setNewCatImage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div>
                <label className="font-semibold text-zinc-700 dark:text-zinc-300">Description (optional)</label>
                <textarea
                  rows={2}
                  placeholder="Brief description of merchandise in this category..."
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="rounded-xl border border-zinc-200 px-4 py-2 font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-600 px-5 py-2 font-bold text-white hover:bg-amber-500 transition"
                >
                  Create Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Universal Delete Confirmation Modal ── */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-100 dark:bg-red-950/50 mb-4">
              <TrashIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              {deleteConfirm.title}
            </h3>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {deleteConfirm.message}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteConfirm.onConfirm}
                className="rounded-xl bg-red-600 px-5 py-2 text-sm font-bold text-white hover:bg-red-500 transition active:scale-95"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Supporting Visual Components ────────────────────────────────────────

function TabButton({
  label,
  icon,
  badge,
  badgeColor,
  active,
  onClick,
}: {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
  badgeColor?: "amber" | "zinc";
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
        active
          ? "bg-zinc-900 text-white shadow dark:bg-white dark:text-zinc-950"
          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-white"
      }`}
    >
      <span className={active ? "text-amber-400 dark:text-amber-600" : "text-zinc-400 group-hover:text-zinc-700 dark:group-hover:text-zinc-300"}>
        {icon}
      </span>
      <span>{label}</span>
      {badge && (
        <span
          className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
            active
              ? "bg-white/20 text-white dark:bg-zinc-900 dark:text-white"
              : badgeColor === "amber"
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300"
              : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function StatMetricCard({
  title,
  value,
  subtitle,
  icon,
  accent,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  accent?: "amber" | "emerald";
}) {
  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${
        accent === "amber"
          ? "border-amber-200/80 bg-gradient-to-br from-amber-50/70 to-white dark:border-amber-900/40 dark:from-amber-950/30 dark:to-zinc-900"
          : accent === "emerald"
          ? "border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 to-white dark:border-emerald-900/40 dark:from-emerald-950/30 dark:to-zinc-900"
          : "border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{title}</span>
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            accent === "amber"
              ? "bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-400"
              : accent === "emerald"
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400"
              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          }`}
        >
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-black text-zinc-900 dark:text-white tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-zinc-400">{subtitle}</p>
    </div>
  );
}

function VendorStatusBadge({ status }: { status: string }) {
  if (status === "approved") {
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        Approved
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-950/60 dark:text-red-300">
        Rejected
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
      Pending Review
    </span>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  if (s === "delivered" || s === "paid") {
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold capitalize text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
        {status}
      </span>
    );
  }
  if (s === "processing" || s === "shipped") {
    return (
      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold capitalize text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
        {status}
      </span>
    );
  }
  if (s === "cancelled") {
    return (
      <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-bold capitalize text-red-800 dark:bg-red-950/60 dark:text-red-300">
        Cancelled
      </span>
    );
  }
  return (
    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold capitalize text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
      {status.replace("_", " ")}
    </span>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────

function HomeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
    </svg>
  );
}

function StoreIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
    </svg>
  );
}

function PackageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
    </svg>
  );
}

function CartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/>
    </svg>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
    </svg>
  );
}

function TagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/>
    </svg>
  );
}

function FolderIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
    </svg>
  );
}

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
    </svg>
  );
}

function CurrencyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  );
}

function CashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/>
    </svg>
  );
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
    </svg>
  );
}

function ExternalLinkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
    </svg>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
    </svg>
  );
}

function EditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
    </svg>
  );
}

function StarIcon({ className, filled }: { className?: string; filled?: boolean }) {
  return (
    <svg className={className} fill={filled ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/>
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/>
    </svg>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
    </svg>
  );
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
    </svg>
  );
}
