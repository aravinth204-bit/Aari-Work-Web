"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, RefreshCw, Menu } from "lucide-react";
import OrderDetailDrawer from "@/components/OrderDetailDrawer";
import AtelierInvoiceBill from "@/components/AtelierInvoiceBill";
import CustomerDetailDrawer from "@/components/CustomerDetailDrawer";
import LoginScreen from "@/components/admin/LoginScreen";
import AdminSidebar from "@/components/admin/AdminSidebar";
import DashboardTab from "@/components/admin/DashboardTab";
import OrdersTab from "@/components/admin/OrdersTab";
import CustomersTab from "@/components/admin/CustomersTab";
import GalleryTab from "@/components/admin/GalleryTab";
import RevenueTab from "@/components/admin/RevenueTab";
import CreateOrderModal from "@/components/admin/CreateOrderModal";
import {
  ADMIN_TABS,
  statusOptions,
  type AdminTab,
  type CustomerProfile,
  type CustomerTypeFilter,
  type EnquiryRecord,
  type GalleryItem,
} from "@/components/admin/types";
import {
  buildCustomerProfiles,
  computeMetrics,
  generateWhatsAppMessage,
  isoDate,
  tomorrowIso,
} from "@/components/admin/utils";

type SessionState = "checking" | "loggedOut" | "loggedIn";

const TAB_TITLES: Record<AdminTab, string> = {
  dashboard: "Atelier Overview",
  orders: "Order & Delivery Hub",
  customers: "Customer Directory & Repeat Brides",
  gallery: "Live Gallery Studio",
  revenue: "Financial Analytics",
};

export default function AdminPage() {
  const [session, setSession] = useState<SessionState>("checking");
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Orders
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Orders search & filter (kept here so the dashboard can jump to a filter)
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Customer directory search & filter
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [customerTypeFilter, setCustomerTypeFilter] = useState<CustomerTypeFilter>("all");

  // Drawers & modals
  const [selectedOrder, setSelectedOrder] = useState<EnquiryRecord | null>(null);
  const [jobCardOrder, setJobCardOrder] = useState<EnquiryRecord | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);

  // Gallery
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);

  const handleSessionExpired = useCallback(() => {
    setSession("loggedOut");
    setEnquiries([]);
    setError("Your session has expired. Please log in again.");
  }, []);

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/enquiry");
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (!res.ok) {
        setError("Failed to load records from server.");
        return;
      }
      const data = await res.json();
      setEnquiries(data.enquiries || []);
    } catch {
      setError("Network error connecting to API.");
    } finally {
      setLoading(false);
    }
  }, [handleSessionExpired]);

  // The server returns pinned (featured) items first.
  const fetchGallery = useCallback(async () => {
    try {
      const res = await fetch("/api/gallery", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setGalleryItems(data.items || []);
      }
    } catch (err) {
      console.error("Fetch gallery error:", err);
    }
  }, []);

  const loadAll = useCallback(async () => {
    await Promise.all([fetchEnquiries(), fetchGallery()]);
  }, [fetchEnquiries, fetchGallery]);

  // One-time setup on mount: restore the tab from the URL hash / browser
  // storage (this page is prerendered, so it cannot read them during render)
  // and ask the server whether the session cookie is still valid.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    // Older versions kept the admin token and pins in localStorage.
    localStorage.removeItem("aari_admin_token");
    localStorage.removeItem("aari_pinned_gallery_ids");

    const hash = window.location.hash.replace("#", "") as AdminTab;
    const savedTab = (localStorage.getItem("aari_admin_tab") || "") as AdminTab;
    if (ADMIN_TABS.includes(hash)) {
      setActiveTab(hash);
    } else if (ADMIN_TABS.includes(savedTab)) {
      setActiveTab(savedTab);
    }

    fetch("/api/admin/session")
      .then((res) => res.json())
      .then((data) => {
        if (data?.loggedIn) {
          setSession("loggedIn");
          loadAll();
        } else {
          setSession("loggedOut");
        }
      })
      .catch(() => setSession("loggedOut"));
  }, [loadAll]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function switchTab(tab: AdminTab) {
    setActiveTab(tab);
    localStorage.setItem("aari_admin_tab", tab);
    window.location.hash = tab;
  }

  async function handleLogin(token: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Could not log in.");
        return;
      }
      setSession("loggedIn");
      await loadAll();
    } catch {
      setError("Network error connecting to API.");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    setSession("loggedOut");
    setEnquiries([]);
    setError("");
  }

  async function updateRecord(id: number, updates: Partial<EnquiryRecord>) {
    try {
      const res = await fetch("/api/enquiry", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });

      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        alert(data?.error || "Could not save the order. Please try again.");
        return;
      }

      setEnquiries((prev) => prev.map((item) => (item.id === id ? { ...item, ...updates } : item)));
      setSelectedOrder((prev) => (prev && prev.id === id ? { ...prev, ...updates } : prev));
    } catch (err) {
      console.error("Status update error", err);
      alert("Network error. The change was not saved.");
    }
  }

  // -------------------------------------------------------------
  // Derived data
  // -------------------------------------------------------------
  const todayStr = useMemo(() => isoDate(new Date()), []);
  const customerProfiles = useMemo(() => buildCustomerProfiles(enquiries), [enquiries]);
  const metrics = useMemo(
    () => computeMetrics(enquiries, customerProfiles, todayStr),
    [enquiries, customerProfiles, todayStr],
  );

  const filteredCustomerProfiles = useMemo(() => {
    let list = customerProfiles;

    if (customerSearchQuery.trim()) {
      const q = customerSearchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.mobile.includes(q) ||
          (c.city && c.city.toLowerCase().includes(q)),
      );
    }

    if (customerTypeFilter === "repeat") {
      list = list.filter((c) => c.isRepeat);
    } else if (customerTypeFilter === "pending") {
      list = list.filter((c) => c.totalSpent - c.totalAdvance > 0);
    } else if (customerTypeFilter === "high_value") {
      list = list.filter((c) => c.totalSpent >= 5000);
    }

    return list;
  }, [customerProfiles, customerSearchQuery, customerTypeFilter]);

  const filteredEnquiries = useMemo(() => {
    const tomorrowStr = tomorrowIso();
    const q = searchQuery.toLowerCase();

    return enquiries.filter((e) => {
      const matchSearch =
        e.name.toLowerCase().includes(q) ||
        e.mobile.includes(searchQuery) ||
        (e.city && e.city.toLowerCase().includes(q)) ||
        e.workType.toLowerCase().includes(q);

      if (!matchSearch) return false;

      if (statusFilter === "all") return true;
      if (statusFilter === "today_delivery") return e.deliveryDate === todayStr;
      if (statusFilter === "tomorrow_delivery") return e.deliveryDate === tomorrowStr;
      if (statusFilter === "overdue_delivery") return Boolean(e.deliveryDate && e.deliveryDate < todayStr && e.status !== "completed");
      return e.status === statusFilter;
    });
  }, [enquiries, searchQuery, statusFilter, todayStr]);

  // -------------------------------------------------------------
  // Screens
  // -------------------------------------------------------------
  if (session === "checking") {
    return <div className="min-h-screen bg-[#F8F3EC]" aria-busy="true" />;
  }

  if (session === "loggedOut") {
    return <LoginScreen error={error} loading={loading} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#F8F3EC] flex flex-col md:flex-row text-[#3A2025]">
      <AdminSidebar
        activeTab={activeTab}
        isOpen={isMobileMenuOpen}
        todayDeliveries={metrics.todayDeliveriesCount}
        customerCount={customerProfiles.length}
        galleryCount={galleryItems.length}
        onSelectTab={switchTab}
        onClose={() => setIsMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex-1 md:pl-72 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-[#FFFFFF]/90 backdrop-blur-md border-b border-[#D8C19A]/40 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-[#F8F3EC] text-[#3A2025] ring-1 ring-[#D8C19A] hover:bg-[#F1E7DC]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-serif-display text-xl sm:text-2xl font-bold text-[#3A2025] capitalize">
                {TAB_TITLES[activeTab]}
              </h1>
              <p className="text-[11px] text-[#7E5C30] font-medium hidden sm:block">
                {activeTab === "customers"
                  ? `Total ${customerProfiles.length} clients registered • ${metrics.repeatCount} returning customers`
                  : "Gobichettipalayam Studio • Handcrafted Bridal Management"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button onClick={() => setIsCreateOrderOpen(true)} className="btn-atelier-primary">
              <Plus className="w-4 h-4 text-[#D8C19A]" />
              <span className="hidden sm:inline">New Walk-in Order</span>
            </button>

            <button onClick={loadAll} className="btn-atelier-subtle" title="Refresh Records">
              <RefreshCw className="w-3.5 h-3.5 text-[#B08A57]" />
              <span className="hidden sm:inline">Sync DB</span>
            </button>
          </div>
        </header>

        {error && (
          <p className="mx-4 sm:mx-8 mt-4 text-xs text-red-600 bg-red-50 p-3 rounded-xl border border-red-200 font-medium">
            {error}
          </p>
        )}

        <main className="p-4 sm:p-8 flex-1">
          {activeTab === "dashboard" && (
            <DashboardTab
              enquiries={enquiries}
              metrics={metrics}
              galleryCount={galleryItems.length}
              todayStr={todayStr}
              onSelectTab={switchTab}
              onShowTodayDeliveries={() => {
                switchTab("orders");
                setStatusFilter("today_delivery");
              }}
              onOpenOrder={setSelectedOrder}
            />
          )}

          {activeTab === "orders" && (
            <OrdersTab
              orders={filteredEnquiries}
              metrics={metrics}
              todayStr={todayStr}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              onSearchChange={setSearchQuery}
              onStatusFilterChange={setStatusFilter}
              onOpenOrder={setSelectedOrder}
              onPrintOrder={setJobCardOrder}
            />
          )}

          {activeTab === "customers" && (
            <CustomersTab
              allCustomers={customerProfiles}
              customers={filteredCustomerProfiles}
              searchQuery={customerSearchQuery}
              typeFilter={customerTypeFilter}
              onSearchChange={setCustomerSearchQuery}
              onTypeFilterChange={setCustomerTypeFilter}
              onOpenCustomer={setSelectedCustomer}
            />
          )}

          {/* Kept mounted while hidden so an uploaded-but-unpublished photo
              and the form draft survive switching tabs. */}
          <div hidden={activeTab !== "gallery"}>
            <GalleryTab
              items={galleryItems}
              onChanged={fetchGallery}
              onSessionExpired={handleSessionExpired}
            />
          </div>

          {activeTab === "revenue" && <RevenueTab enquiries={enquiries} metrics={metrics} />}
        </main>
      </div>

      <CreateOrderModal
        open={isCreateOrderOpen}
        onClose={() => setIsCreateOrderOpen(false)}
        onCreated={fetchEnquiries}
        onSessionExpired={() => {
          setIsCreateOrderOpen(false);
          handleSessionExpired();
        }}
      />

      {selectedOrder && (
        <OrderDetailDrawer
          order={selectedOrder}
          statusOptions={statusOptions}
          onClose={() => setSelectedOrder(null)}
          onPrint={(ord) => setJobCardOrder(ord)}
          onUpdate={updateRecord}
          generateWhatsAppUrl={generateWhatsAppMessage}
        />
      )}

      {jobCardOrder && (
        <AtelierInvoiceBill order={jobCardOrder} onClose={() => setJobCardOrder(null)} />
      )}

      {selectedCustomer && (
        <CustomerDetailDrawer
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          onSelectOrder={(ord) => {
            setSelectedCustomer(null);
            setSelectedOrder(ord);
          }}
        />
      )}
    </div>
  );
}
