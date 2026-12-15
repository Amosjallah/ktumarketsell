"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { toast } from "sonner";
import { SITE_NAME } from "@/lib/site";
import { SiteLogoFull } from "@/components/site-logo";

/* ── Default domain for vendor/admin accounts ── */
const STAFF_EMAIL_DOMAIN = "ktu-emarket.local";

/* ── Role types ── */
type LoginRole = "customer" | "vendor" | "admin";
type RegisterRole = "customer" | "vendor";

/* ── Icons ── */

function ShoppingBagIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function StorefrontIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 9l1-4h16l1 4" />
      <path d="M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9" />
      <path d="M9 21V13h6v8" />
      <path d="M3 9a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0 3 3" />
    </svg>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    </svg>
  );
}

/* ── Role Tab Button (Pill Design) ── */
function RoleTab({
  active,
  label,
  desc,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  desc?: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        group relative flex flex-1 min-w-0 items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl px-2 py-1.5 sm:py-2 text-center transition-all duration-200
        ${active
          ? "bg-white shadow-sm ring-1 ring-amber-500/50 text-zinc-900 dark:bg-zinc-800 dark:ring-amber-400/50 dark:text-white"
          : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700/40 dark:hover:text-zinc-200"
        }
      `}
    >
      <Icon
        className={`h-4 w-4 shrink-0 transition-colors ${
          active
            ? "text-amber-600 dark:text-amber-400"
            : "text-zinc-400 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
        }`}
      />
      <div className="flex min-w-0 flex-col items-start text-left leading-tight">
        <span className="text-[11px] sm:text-xs font-semibold truncate max-w-full">
          {label}
        </span>
        {desc && (
          <span className={`text-[9px] sm:text-[10px] truncate max-w-full hidden xs:inline-block ${
            active ? "text-zinc-500 dark:text-zinc-400" : "text-zinc-400 dark:text-zinc-500"
          }`}>
            {desc}
          </span>
        )}
      </div>
    </button>
  );
}

/* ── Domain suffix input component ── */
function UsernameWithDomain({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const handleChange = (val: string) => {
    let clean = val.trim().toLowerCase();
    // If the user pastes or types full @ktu-emarket.local email, trim suffix for clean display
    if (clean.endsWith(`@${STAFF_EMAIL_DOMAIN}`)) {
      clean = clean.slice(0, -(STAFF_EMAIL_DOMAIN.length + 1));
    }
    onChange(clean);
  };

  const isFullOtherEmail = value.includes("@");

  return (
    <div className="mt-1 flex items-stretch overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50/60 transition-all focus-within:border-amber-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:focus-within:border-amber-500 dark:focus-within:bg-zinc-950">
      <input
        type="text"
        required
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder || "username or email"}
        className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-white"
      />
      {!isFullOtherEmail && (
        <span className="flex shrink-0 items-center border-l border-zinc-200 bg-zinc-100/80 px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-300 select-none">
          @{STAFF_EMAIL_DOMAIN}
        </span>
      )}
    </div>
  );
}

/* ── Password input with toggle ── */
function PasswordInput({
  id,
  value,
  onChange,
  minLength,
  placeholder,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  minLength?: number;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="mt-1 flex items-stretch overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50/60 transition-all focus-within:border-amber-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:focus-within:border-amber-500 dark:focus-within:bg-zinc-950">
      <input
        id={id}
        type={show ? "text" : "password"}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        minLength={minLength}
        maxLength={72}
        title={minLength ? `At least ${minLength} characters` : undefined}
        placeholder={placeholder}
        className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-white"
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow(!show)}
        className="flex shrink-0 items-center px-3 text-zinc-400 transition-colors hover:text-zinc-600 dark:hover:text-zinc-200"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
      </button>
    </div>
  );
}

/* ── Main auth modal ── */
export function AuthModalHost() {
  const params = useSearchParams();
  const router = useRouter();
  const mode = params.get("auth");
  const { login, adminLogin, register } = useAuth();

  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [loginRole, setLoginRole] = useState<LoginRole>("customer");
  const [registerRole, setRegisterRole] = useState<RegisterRole>("customer");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode === "login" || mode === "register") {
      setOpen(true);
    } else {
      setOpen(false);
    }
  }, [mode]);

  // Lock background body scroll when modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const close = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("auth");
    router.replace(url.pathname + url.search);
    setOpen(false);
  };

  const resetFields = () => {
    setEmail("");
    setUsername("");
    setPassword("");
    setName("");
    setStoreName("");
  };

  if (!open) return null;

  const isLogin = mode === "login";

  /* Build the full email for vendor/admin from username + domain */
  const buildStaffEmail = () => {
    const raw = username.trim().toLowerCase();
    if (!raw) return "";
    if (raw.includes("@")) return raw;
    return `${raw}@${STAFF_EMAIL_DOMAIN}`;
  };

  /* ── Login handler ── */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (loginRole === "admin") {
        const fullEmail = buildStaffEmail();
        await adminLogin(fullEmail, password);
        toast.success("Welcome, Administrator");
      } else if (loginRole === "vendor") {
        const fullEmail = buildStaffEmail();
        await login(fullEmail, password);
        toast.success("Welcome back, Vendor");
      } else {
        await login(email.trim(), password);
        toast.success("Welcome back");
      }
      resetFields();
      close();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Register handler ── */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const finalEmail =
        registerRole === "vendor" ? buildStaffEmail() : email.trim();

      await register({
        name,
        email: finalEmail,
        password,
        role: registerRole,
        ...(registerRole === "vendor" ? { storeName, storeDescription: "" } : {}),
      });
      toast.success("Account created — welcome!");
      resetFields();
      close();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-2 sm:p-4 backdrop-blur-sm transition-all"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="relative my-auto flex w-full max-w-[450px] max-h-[calc(100dvh-1rem)] sm:max-h-[min(92dvh,720px)] flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-zinc-200/90 bg-white shadow-2xl transition-all dark:border-zinc-800 dark:bg-zinc-900"
        role="dialog"
        aria-modal="true"
      >
        {/* Unified Sleek Header: Logo + Title + Close button */}
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-100 bg-gradient-to-r from-amber-50/60 via-zinc-50/40 to-white px-4 py-2.5 sm:px-5 sm:py-3 dark:border-zinc-800 dark:from-amber-950/25 dark:via-zinc-900/50 dark:to-zinc-900">
          <div className="flex items-center gap-2.5">
            <SiteLogoFull compact />
            <div className="hidden xs:block h-5 w-[1px] bg-zinc-200 dark:bg-zinc-700" />
            <div className="hidden xs:block">
              <h2 className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white leading-tight">
                {isLogin ? "Sign in" : "Create account"}
              </h2>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-tight">
                {isLogin ? "Welcome back" : "Join the campus market"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white"
            aria-label="Close dialog"
          >
            <svg className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Form Body with clean padding and no overflow clipping */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 sm:px-5 sm:py-4">
          {/* ─────────── LOGIN ─────────── */}
          {isLogin ? (
            <form onSubmit={handleLogin} className="space-y-3">
              {/* Role selector */}
              <div>
                <label className="mb-1 block text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Select your role
                </label>
                <div className="flex gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-800/80">
                  <RoleTab
                    active={loginRole === "customer"}
                    label="Customer"
                    desc="Personal"
                    icon={ShoppingBagIcon}
                    onClick={() => { setLoginRole("customer"); setUsername(""); setEmail(""); }}
                  />
                  <RoleTab
                    active={loginRole === "vendor"}
                    label="Vendor"
                    desc="Store"
                    icon={StorefrontIcon}
                    onClick={() => { setLoginRole("vendor"); setEmail(""); setUsername(""); }}
                  />
                  <RoleTab
                    active={loginRole === "admin"}
                    label="Admin"
                    desc="Staff"
                    icon={ShieldIcon}
                    onClick={() => { setLoginRole("admin"); setEmail(""); setUsername(""); }}
                  />
                </div>
              </div>

              {/* Email / Username field */}
              <div>
                {loginRole === "customer" ? (
                  <>
                    <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Email address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-xs sm:text-sm text-zinc-900 transition-all placeholder:text-zinc-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-white dark:focus:bg-zinc-950"
                    />
                    <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                      Use your personal email (Gmail, Yahoo, Outlook, etc.)
                    </p>
                  </>
                ) : (
                  <>
                    <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {loginRole === "admin" ? "Admin username" : "Vendor username"}
                    </label>
                    <UsernameWithDomain
                      value={username}
                      onChange={setUsername}
                      placeholder={loginRole === "admin" ? "admin" : "yourstore"}
                    />
                    <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                      Platform domain is appended automatically
                    </p>
                  </>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                <PasswordInput value={password} onChange={setPassword} placeholder="Enter your password" />
              </div>

              {/* Submit Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-zinc-900 to-zinc-800 py-2.5 text-xs sm:text-sm font-semibold text-amber-100 shadow-md shadow-zinc-900/10 transition-all hover:from-black hover:to-zinc-900 active:scale-[0.99] disabled:opacity-60 dark:from-amber-500 dark:to-amber-600 dark:text-zinc-950 dark:shadow-amber-500/10"
                >
                  {submitting ? "Signing in…" : "Sign In to Account"}
                </button>
              </div>

              {/* Switch to register */}
              <p className="text-center text-[11px] sm:text-xs text-zinc-500 pb-1">
                New here?{" "}
                <button
                  type="button"
                  className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
                  onClick={() => {
                    resetFields();
                    router.replace("/?auth=register");
                  }}
                >
                  Create an account
                </button>
              </p>
            </form>
          ) : (
            /* ─────────── REGISTER ─────────── */
            <form onSubmit={handleRegister} className="space-y-3">
              {/* Role selector */}
              <div>
                <label className="mb-1 block text-[11px] sm:text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Register account as
                </label>
                <div className="flex gap-1.5 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-800/80">
                  <RoleTab
                    active={registerRole === "customer"}
                    label="Customer"
                    desc="Shop & buy products"
                    icon={ShoppingBagIcon}
                    onClick={() => { setRegisterRole("customer"); setUsername(""); setEmail(""); }}
                  />
                  <RoleTab
                    active={registerRole === "vendor"}
                    label="Vendor"
                    desc="Sell on marketplace"
                    icon={StorefrontIcon}
                    onClick={() => { setRegisterRole("vendor"); setEmail(""); setUsername(""); }}
                  />
                </div>
              </div>

              {/* Name & Store fields in responsive layout */}
              {registerRole === "customer" ? (
                <div>
                  <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Full name
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kwame Mensah"
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-xs sm:text-sm text-zinc-900 transition-all placeholder:text-zinc-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-white dark:focus:bg-zinc-950"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Full name
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Kwame Mensah"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-xs sm:text-sm text-zinc-900 transition-all placeholder:text-zinc-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-white dark:focus:bg-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Store name
                    </label>
                    <input
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Campus Tech Hub"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-xs sm:text-sm text-zinc-900 transition-all placeholder:text-zinc-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-white dark:focus:bg-zinc-950"
                    />
                  </div>
                </div>
              )}

              {/* Email / Username */}
              <div>
                {registerRole === "customer" ? (
                  <>
                    <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Email address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-xs sm:text-sm text-zinc-900 transition-all placeholder:text-zinc-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-950/60 dark:text-white dark:focus:bg-zinc-950"
                    />
                    <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                      Use any personal email (Gmail, Yahoo, Outlook, etc.)
                    </p>
                  </>
                ) : (
                  <>
                    <label className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Vendor username
                    </label>
                    <UsernameWithDomain
                      value={username}
                      onChange={setUsername}
                      placeholder="yourstore"
                    />
                    <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                      Default platform domain is applied automatically
                    </p>
                  </>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="reg-password" className="text-[11px] sm:text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Password (min 6 characters)
                </label>
                <PasswordInput
                  id="reg-password"
                  value={password}
                  onChange={setPassword}
                  minLength={6}
                  placeholder="Create a secure password"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-zinc-900 to-zinc-800 py-2.5 text-xs sm:text-sm font-semibold text-amber-100 shadow-md shadow-zinc-900/10 transition-all hover:from-black hover:to-zinc-900 active:scale-[0.99] disabled:opacity-60 dark:from-amber-500 dark:to-amber-600 dark:text-zinc-950 dark:shadow-amber-500/10"
                >
                  {submitting ? "Creating account…" : "Complete Registration"}
                </button>
              </div>

              {/* Switch to login */}
              <p className="text-center text-[11px] sm:text-xs text-zinc-500 pb-1">
                Already have an account?{" "}
                <button
                  type="button"
                  className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
                  onClick={() => {
                    resetFields();
                    router.replace("/?auth=login");
                  }}
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
