import type { Metadata } from "next";
import { Noto_Sans_Bengali } from "next/font/google";
import "./admin.css";
import { AdminThemeProvider } from "@/admin/components/AdminThemeProvider";

const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KickZone Admin",
  description: "Manage bookings, slots, payments and reports for KickZone.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={bengali.variable}>
      <script
        dangerouslySetInnerHTML={{
          __html:
            "(function(){try{var t=localStorage.getItem('kz_admin_theme');t=t==='dark'?'dark':'light';document.body.classList.add('admin-body');document.body.dataset.adminTheme=t;}catch(e){}})();",
        }}
      />
      <AdminThemeProvider>{children}</AdminThemeProvider>
    </div>
  );
}
