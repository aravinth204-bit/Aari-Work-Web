import { PackageCheck, PhoneCall, Scissors, Shirt, Sparkle, Wallet, type LucideIcon } from "lucide-react";

export interface EnquiryRecord {
  id: number;
  name: string;
  mobile: string;
  workType: string;
  functionDate: string | null;
  budget: string | null;
  city: string | null;
  message: string | null;
  adminNotes?: string | null;
  status: string;
  orderAmount?: number;
  advanceAmount?: number;
  deliveryDate?: string | null;
  orderSource?: string;
  measurements?: string | null;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  src: string;
  cat: string;
  title: string;
  desc?: string;
  price?: string;
  tags?: string;
  isPinned?: boolean;
}

export interface CustomerProfile {
  mobile: string;
  name: string;
  city: string;
  orders: EnquiryRecord[];
  totalSpent: number;
  totalAdvance: number;
  firstOrderDate: string;
  isRepeat: boolean;
}

export interface StatusOption {
  key: string;
  label: string;
  color: string;
  /** Lucide icon shown with the label (colour is never the only signal). */
  icon: LucideIcon;
}

export type AdminTab = "dashboard" | "orders" | "customers" | "gallery" | "revenue";
export const ADMIN_TABS: AdminTab[] = ["dashboard", "orders", "customers", "gallery", "revenue"];

export type CustomerTypeFilter = "all" | "repeat" | "pending" | "high_value";

export interface AdminMetrics {
  totalOrders: number;
  monthlyRevenue: number;
  monthlyAdvance: number;
  pendingBalance: number;
  todayDeliveriesCount: number;
  tomorrowDeliveriesCount: number;
  overdueDeliveriesCount: number;
  upcomingDeliveriesCount: number;
  inFrameCount: number;
  repeatCount: number;
  repeatRate: number;
}

// Must match ORDER_STATUSES in src/app/api/enquiry/route.ts.
export const statusOptions: StatusOption[] = [
  { key: "new", label: "New Lead", color: "bg-amber-50 text-amber-800 border-amber-200", icon: Sparkle },
  { key: "contacted", label: "Contacted / Quoted", color: "bg-blue-50 text-blue-800 border-blue-200", icon: PhoneCall },
  { key: "advance_paid", label: "Advance Paid", color: "bg-purple-50 text-purple-800 border-purple-200", icon: Wallet },
  { key: "in_progress", label: "In Wooden Frame", color: "bg-indigo-50 text-indigo-800 border-indigo-200", icon: Scissors },
  { key: "fitting_fixed", label: "Trial Fixed", color: "bg-pink-50 text-pink-800 border-pink-200", icon: Shirt },
  { key: "completed", label: "Delivered", color: "bg-emerald-50 text-emerald-800 border-emerald-200", icon: PackageCheck },
];

export { galleryCategories as GALLERY_CATEGORIES } from "@/lib/site";
