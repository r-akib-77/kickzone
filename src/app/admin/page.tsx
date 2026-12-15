"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/pending");
  }, [router]);

  return (
    <div className="admin-app flex min-h-screen items-center justify-center">
      <div className="admin-skeleton h-8 w-40" aria-label="Loading admin panel" />
    </div>
  );
}
