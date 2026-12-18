
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";
import api from "../../services/api";

// Currency formatting
const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// Date formatting
const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(String(value).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Full date and time formatting
const formatDateTime = (value) => {
  if (!value) return "Not updated yet";

  return value.toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
};

// Status formatting
const formatStatus = (status = "") =>
  status.charAt(0).toUpperCase() + status.slice(1);

const statusStyle = (status = "") => {
  const styles = {
    pending: "bg-amber-500/10 text-amber-300 border-amber-400/20",
    confirmed: "bg-blue-500/10 text-blue-300 border-blue-400/20",
    processing: "bg-violet-500/10 text-violet-300 border-violet-400/20",
    shipped: "bg-cyan-500/10 text-cyan-300 border-cyan-400/20",
    delivered: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
    cancelled: "bg-red-500/10 text-red-300 border-red-400/20",
  };

  return (
    styles[String(status).toLowerCase()] ||
    "bg-slate-500/10 text-slate-300 border-slate-400/20"
  );
};

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // Prevent overlapping API requests
  const requestInProgress = useRef(false);

  // Dashboard API loading
  const loadDashboard = useCallback(async (silent = false) => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;

    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/admin/orders");

      const data = response?.data ?? response;

      const list = data?.orders ?? data?.data?.orders;

      if (!data?.success || !Array.isArray(list)) {
        throw new Error(
          data?.message || "Unable to load dashboard data."
        );
      }

      setOrders(list);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Admin dashboard error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load dashboard data."
      );
    } finally {
      requestInProgress.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial dashboard loading
  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Automatic refresh every 60 seconds
  useEffect(() => {
    const refreshInterval = window.setInterval(() => {
      loadDashboard(true);
    }, 60000);

    return () => {
      window.clearInterval(refreshInterval);
    };
  }, [loadDashboard]);

  // Today's date
  const todayDate = useMemo(() => {
    return new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }, []);

  // Dashboard statistics
  const stats = useMemo(() => {
    const paidOrders = orders.filter(
      (order) => order.payment_status === "paid"
    );

    const paidRevenue = paidOrders.reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    );

    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      processing: orders.filter((o) => o.status === "processing").length,
      delivered: orders.filter((o) => o.status === "delivered").length,
      paidOrders: paidOrders.length,
      paidRevenue,
      averageOrderValue:
        paidOrders.length > 0
          ? paidRevenue / paidOrders.length
          : 0,
    };
  }, [orders]);

  // Latest six orders
  const recentOrders = useMemo(() => {
    return [...orders]
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      )
      .slice(0, 6);
  }, [orders]);

  // Seven-day revenue chart
  const revenueChart = useMemo(() => {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();

      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      days.push({
        key,
        label: date.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        revenue: 0,
      });
    }

    const dailyTotals = {};

    orders.forEach((order) => {
      if (order.payment_status !== "paid" || !order.created_at) return;

      const date = new Date(
        String(order.created_at).replace(" ", "T")
      );

      if (Number.isNaN(date.getTime())) return;

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      dailyTotals[key] =
        (dailyTotals[key] || 0) +
        Number(order.total_amount || 0);
    });

    return days.map((day) => ({
      ...day,
      revenue: dailyTotals[day.key] || 0,
    }));
  }, [orders]);

  const chartMaximum = Math.max(
    ...revenueChart.map((day) => day.revenue),
    1
  );

  // Statistics cards
  const cards = [
    {
      label: "Total Orders",
      value: stats.total,
      icon: "📦",
      glow: "rgba(59,130,246,.18)",
      accent: "text-blue-300",
    },
    {
      label: "Pending Orders",
      value: stats.pending,
      icon: "⏳",
      glow: "rgba(245,158,11,.18)",
      accent: "text-amber-300",
    },
    {
      label: "Processing",
      value: stats.processing,
      icon: "⚙️",
      glow: "rgba(139,92,246,.18)",
      accent: "text-violet-300",
    },
    {
      label: "Delivered",
      value: stats.delivered,
      icon: "🚚",
      glow: "rgba(16,185,129,.18)",
      accent: "text-emerald-300",
    },
    {
      label: "Paid Revenue",
      value: money(stats.paidRevenue),
      icon: "₹",
      glow: "rgba(249,115,22,.18)",
      accent: "text-orange-300",
    },
    {
      label: "Average Paid Order",
      value: money(stats.averageOrderValue),
      icon: "📈",
      glow: "rgba(6,182,212,.18)",
      accent: "text-cyan-300",
    },
  ];

  return (
    <div className="admin-3d min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px]">

        {/* Dashboard heading */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.25em] text-orange-300">
              MKS Admin Control Center
            </p>

            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              Dashboard{" "}
              <span className="text-orange-400">Overview</span>
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Monitor your MKS Crackers store performance and orders.
            </p>

            {/* Today's date */}
            <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-orange-300">
              <span>📅</span>
              {todayDate}
            </p>

            {/* Last updated and auto refresh */}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-gray-400">
              <span className="font-medium text-gray-300">
                Last updated:
              </span>

              <span className="text-white">
                {formatDateTime(lastUpdated)}
              </span>

              <span className="mx-1 text-gray-600">·</span>

              <span className="inline-flex items-center gap-2 text-green-400">
                <span className="inline-block h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                Auto refresh every 60 seconds
              </span>
            </div>

            {/* Refreshing indicator */}
            {refreshing && (
              <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-orange-300">
                <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-orange-300 border-t-transparent" />
                Updating dashboard data...
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(false)}
            disabled={loading || refreshing}
            className="admin-3d-button"
          >
            ↻ {refreshing ? "Refreshing..." : "Refresh Dashboard"}
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => loadDashboard(false)}
              className="mt-3 font-bold underline"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {cards.map((card) => (
            <div
              key={card.label}
              className="admin-3d-stat group p-5 transition-all duration-300 hover:-translate-y-2"
              style={{ "--stat-glow": card.glow }}
            >
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {card.label}
                  </p>

                  <p className={`mt-3 break-words text-2xl font-black ${card.accent}`}>
                    {loading ? "—" : card.value}
                  </p>
                </div>

                <span className="text-3xl transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6">
                  {card.icon}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Revenue chart and order summary */}
        <div className="mb-8 grid gap-6 xl:grid-cols-3">

          {/* Revenue chart */}
          <div className="admin-3d-card p-5 sm:p-6 xl:col-span-2">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-white">
                  Revenue Overview
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Paid order revenue · Last 7 days
                </p>
              </div>

              <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-300">
                ● Paid Orders
              </span>
            </div>

            {loading ? (
              <div className="admin-3d-skeleton h-64 rounded-xl" />
            ) : (
              <>
                <div className="flex h-64 items-end gap-3 border-b border-white/10 pb-2 sm:gap-5">
                  {revenueChart.map((day) => {
                    const height =
                      day.revenue > 0
                        ? Math.max(
                            (day.revenue / chartMaximum) * 100,
                            5
                          )
                        : 2;

                    return (
                      <div
                        key={day.key}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-3"
                      >
                        <div className="flex w-full flex-1 items-end justify-center">
                          <div
                            title={`${day.label}: ${money(day.revenue)}`}
                            className="w-full max-w-12 rounded-t-xl bg-gradient-to-t from-orange-600 via-orange-400 to-yellow-300 shadow-lg shadow-orange-500/20 transition-all duration-700 hover:brightness-125"
                            style={{ height: `${height}%` }}
                          />
                        </div>

                        <span className="text-xs font-semibold text-slate-400">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-400">
                      Seven-day paid revenue
                    </p>

                    <p className="mt-1 text-xl font-black text-orange-300">
                      {money(
                        revenueChart.reduce(
                          (sum, day) => sum + day.revenue,
                          0
                        )
                      )}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500">
                    Based on orders currently loaded from the API
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Order summary */}
          <div className="admin-3d-card p-5 sm:p-6">
            <h2 className="text-lg font-black text-white">
              Order Summary
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Current order status distribution
            </p>

            <div className="mt-7 space-y-6">
              {[
                ["Pending", stats.pending, "bg-amber-400"],
                ["Processing", stats.processing, "bg-violet-400"],
                ["Delivered", stats.delivered, "bg-emerald-400"],
                [
                  "Other",
                  Math.max(
                    stats.total -
                      stats.pending -
                      stats.processing -
                      stats.delivered,
                    0
                  ),
                  "bg-cyan-400",
                ],
              ].map(([label, value, color]) => {
                const percentage =
                  stats.total > 0
                    ? (value / stats.total) * 100
                    : 0;

                return (
                  <div key={label}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-semibold text-slate-300">
                        {label}
                      </span>

                      <span className="font-bold text-white">
                        {loading ? "—" : value}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${color} transition-all duration-700`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              to="/admin/orders"
              className="mt-8 block rounded-xl border border-orange-400/30 bg-orange-500/10 px-4 py-3 text-center text-sm font-bold text-orange-300 transition hover:bg-orange-500 hover:text-white"
            >
              Manage All Orders →
            </Link>
          </div>
        </div>

        {/* Quick management */}
        <div className="mb-8">
          <h2 className="mb-4 text-lg font-black text-white">
            Quick Management
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                title: "Order Management",
                description: "View and manage customer orders.",
                icon: "📦",
                path: "/admin/orders",
              },
              {
                title: "Product Management",
                description: "Manage products, prices and stock.",
                icon: "🛍️",
                path: "/admin/products",
              },
              {
                title: "Category Management",
                description: "Organize your product categories.",
                icon: "🗂️",
                path: "/admin/categories",
              },
            ].map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="admin-3d-card group flex items-center gap-4 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-orange-400/30"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-3xl transition-transform duration-300 group-hover:scale-110">
                  {item.icon}
                </span>

                <span>
                  <span className="block font-black text-white">
                    {item.title}
                  </span>

                  <span className="mt-1 block text-xs text-slate-400">
                    {item.description}
                  </span>
                </span>

                <span className="ml-auto text-orange-300 transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent orders */}
        <div className="admin-3d-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <div>
              <h2 className="font-black text-white">
                Recent Orders
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Latest six customer orders
              </p>
            </div>

            <Link
              to="/admin/orders"
              className="text-sm font-bold text-orange-300 transition hover:text-orange-200"
            >
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="admin-3d-skeleton h-14 rounded-xl"
                />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="p-10 text-center">
              <div className="text-5xl">📦</div>

              <p className="mt-3 font-bold text-white">
                No orders available
              </p>

              <p className="mt-1 text-sm text-slate-400">
                New customer orders will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="admin-3d-table min-w-[750px]">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <p className="font-bold text-orange-300">
                          {order.order_number || `#${order.id}`}
                        </p>
                      </td>

                      <td>
                        <p className="font-semibold text-white">
                          {order.customer_name ||
                            order.customer?.name ||
                            order.user?.name ||
                            "Customer"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {order.customer_email ||
                            order.customer?.email ||
                            order.user?.email ||
                            ""}
                        </p>
                      </td>

                      <td>{formatDate(order.created_at)}</td>

                      <td className="font-bold text-white">
                        {money(order.total_amount)}
                      </td>

                      <td>
                        <span
                          className={`admin-3d-badge ${
                            order.payment_status === "paid"
                              ? "bg-emerald-500/10 text-emerald-300"
                              : order.payment_status === "failed"
                                ? "bg-red-500/10 text-red-300"
                                : "bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {formatStatus(
                            order.payment_status || "pending"
                          )}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`admin-3d-badge border ${statusStyle(
                            order.status
                          )}`}
                        >
                          {formatStatus(order.status || "pending")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          MKS Crackers Admin Dashboard · Store performance overview
        </p>
      </div>
    </div>
  );
};

export default AdminDashboard;
