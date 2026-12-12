import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";

// Lets the admin be added to a phone's home screen and open like an app.
// Only admin pages link this manifest, so customers are never offered the admin.
export const metadata: Metadata = {
  title: `Admin | ${site.name}`,
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Threads Admin" },
};

export const viewport: Viewport = { themeColor: "#F8F3EC" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
