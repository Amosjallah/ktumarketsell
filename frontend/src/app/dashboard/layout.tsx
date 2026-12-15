import { DashboardHubNav } from "@/components/dashboard-hub-nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <DashboardHubNav />
      {children}
    </div>
  );
}
