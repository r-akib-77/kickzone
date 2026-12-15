"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAdminLoggedIn } from "@/admin/utils/auth";
import { AdminShell } from "@/admin/components/layout/AdminShell";
import { ToastProvider } from "@/admin/components/ui/Toast";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAdminLoggedIn()) {
      router.replace("/admin/login");
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="admin-app flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="mb-5 flex items-center gap-3">
            <div className="admin-brand-mark">KZ</div>
            <div>
              <div className="admin-skeleton h-4 w-24" />
              <div className="admin-skeleton mt-2 h-3 w-32" />
            </div>
          </div>
          <div className="admin-card space-y-4 p-5" aria-busy="true">
            <div className="admin-skeleton h-6 w-44" />
            <div className="admin-skeleton h-4 w-full" />
            <div className="admin-skeleton h-4 w-3/4" />
            <div className="admin-skeleton h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <AdminShell>{children}</AdminShell>
    </ToastProvider>
  );
}
