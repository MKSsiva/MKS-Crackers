
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../../services/api";

const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];
const PAYMENT_METHODS = ["upi", "cash"];
const LONG_PRESS = 500;

const money = (v) =>
  `₹${Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const date = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const canDelete = (o) =>
  o?.status === "pending" &&
  ["pending", "failed"].includes(String(o?.payment_status).toLowerCase());

const badgeColors = {
  pending: "bg-amber-500/10 text-amber-300",
  confirmed: "bg-blue-500/10 text-blue-300",
  processing: "bg-violet-500/10 text-violet-300",
  shipped: "bg-cyan-500/10 text-cyan-300",
  delivered: "bg-emerald-500/10 text-emerald-300",
  cancelled: "bg-red-500/10 text-red-300",
  paid: "bg-emerald-500/10 text-emerald-300",
  failed: "bg-red-500/10 text-red-300",
  refunded: "bg-orange-500/10 text-orange-300",
};

const StatusBadge = ({ status }) => (
  <span className={`admin-3d-badge ${badgeColors[String(status || "").toLowerCase()] || "bg-slate-500/10 text-slate-300"}`}>
    ● {status || "Unknown"}
  </span>
);

const Section = ({ title, children, className = "" }) => (
  <section className={`admin-order-modal-section ${className}`}>
    {title && <h3 className="mb-3 font-black text-white">{title}</h3>}
    {children}
  </section>
);

const Field = ({ label, children }) => (
  <div className="min-w-0">
    <p className="mb-1 text-xs text-slate-400">{label}</p>
    <div className="break-words text-sm font-semibold text-white">{children || "—"}</div>
  </div>
);

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [paymentUpdating, setPaymentUpdating] = useState(false);
  const [notice, setNotice] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [paymentStatus, setPaymentStatus] = useState("pending");
  const [transactionId, setTransactionId] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const timer = useRef(null);
  const longPressed = useRef(false);

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  // LOAD ORDERS
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await api.get("/admin/orders");
      const data = res?.data ?? res;
      const list = data?.orders ?? data?.data?.orders;

      if (!data?.success || !Array.isArray(list)) {
        throw new Error(data?.message || "Unable to load orders.");
      }

      setOrders(list);
      const ids = new Set(list.map((o) => Number(o.id)));
      setSelectedOrderIds((prev) => prev.filter((id) => ids.has(Number(id))));
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    return clearTimer;
  }, [loadOrders]);

  // FILTERS AND STATISTICS
  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();

    return orders.filter((o) => {
      const name =
        o.customer?.name || o.user?.name || o.customer_name ||
        o.user_name || o.name || "";

      return (
        (!q || String(o.order_number || "").toLowerCase().includes(q) ||
          String(name).toLowerCase().includes(q)) &&
        (statusFilter === "all" || String(o.status).toLowerCase() === statusFilter) &&
        (paymentFilter === "all" || String(o.payment_status).toLowerCase() === paymentFilter)
      );
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const eligibleOrders = useMemo(
    () => filteredOrders.filter(canDelete),
    [filteredOrders]
  );

  const selectedCount = selectedOrderIds.length;
  const allSelected =
    eligibleOrders.length > 0 &&
    eligibleOrders.every((o) => selectedOrderIds.includes(Number(o.id)));

  const stats = useMemo(() => ({
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    shipped: orders.filter((o) => o.status === "shipped").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    revenue: orders.filter((o) => o.payment_status === "paid")
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
  }), [orders]);

  // SELECTION
  const toggleSelection = (order) => {
    if (!canDelete(order) || bulkDeleting || deletingId !== null) return;

    const id = Number(order.id);
    setSelectionMode(true);
    setSelectedOrderIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const startLongPress = (event, order) => {
    if (!canDelete(order) || bulkDeleting || deletingId !== null) return;
    if (event.target.closest("button,input,select,a,label")) return;

    clearTimer();
    longPressed.current = false;

    timer.current = setTimeout(() => {
      longPressed.current = true;
      setSelectionMode(true);
      setSelectedOrderIds((prev) =>
        prev.includes(Number(order.id)) ? prev : [...prev, Number(order.id)]
      );
      if (navigator.vibrate) navigator.vibrate(40);
    }, LONG_PRESS);
  };

  const finishLongPress = () => clearTimer();

  const handleRowClick = (event, order) => {
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    if (!selectionMode || event.target.closest("button,input,select,a,label")) return;
    toggleSelection(order);
  };

  const toggleAll = () => {
    if (bulkDeleting || deletingId !== null) return;

    const ids = eligibleOrders.map((o) => Number(o.id));
    setSelectionMode(true);
    setSelectedOrderIds((prev) =>
      allSelected
        ? prev.filter((id) => !ids.includes(Number(id)))
        : [...new Set([...prev, ...ids])]
    );
  };

  const clearSelection = () => {
    setSelectedOrderIds([]);
    setSelectionMode(false);
  };

  // ORDER DETAILS
  const openOrderDetails = async (id, clearNotice = true) => {
    try {
      setDetailsLoading(true);
      setSelectedOrder(null);
      if (clearNotice) setNotice("");

      const res = await api.get(`/admin/orders/${id}`);
      const data = res?.data ?? res;
      const order = data?.order ?? data?.data?.order ?? data?.data;

      if (!data?.success || !order) {
        throw new Error(data?.message || "Unable to load order details.");
      }

      setSelectedOrder(order);

      const payment = order.payments?.[0];
      setPaymentMethod(payment?.payment_method || order.payment_method || "upi");
      setPaymentStatus(payment?.status || order.payment_status || "pending");
      setTransactionId(payment?.transaction_id || "");
    } catch (err) {
      console.error(err);
      setNotice(err.response?.data?.message || err.message || "Unable to load order details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeModal = () => {
    if (detailsLoading || updating || paymentUpdating) return;
    setSelectedOrder(null);
  };

  // ORDER STATUS
  const updateOrderStatus = async (id, status) => {
    if (!status) return;

    if (
      status === "cancelled" &&
      !window.confirm(
        "Cancel this order?\n\nReserved stock will be restored. Any paid order refund must be processed separately."
      )
    ) return;

    try {
      setUpdating(true);
      setNotice("");

      const res = await api.put(`/admin/orders/${id}/status`, { status });
      const data = res?.data ?? res;

      if (!data?.success) throw new Error(data?.message || "Status update failed.");

      await loadOrders();
      await openOrderDetails(id, false);

      setNotice(
        data.refund_note
          ? `${data.message || "Order status updated."} ${data.refund_note}`
          : data.message || "Order status updated successfully."
      );
    } catch (err) {
      console.error(err);
      setNotice(err.response?.data?.message || err.message || "Unable to update order status.");
    } finally {
      setUpdating(false);
    }
  };

  // PAYMENT MANAGEMENT
  const updatePayment = async (event) => {
    event.preventDefault();
    if (!selectedOrder || paymentUpdating) return;

    if (
      paymentStatus === "paid" &&
      selectedOrder.payment_status !== "paid" &&
      !window.confirm(
        `Confirm you received ${money(selectedOrder.total_amount)} from this customer?\n\nOnly continue after receiving the actual payment.`
      )
    ) return;

    if (
      paymentStatus === "refunded" &&
      !window.confirm("Confirm that the money has actually been returned to the customer?")
    ) return;

    try {
      setPaymentUpdating(true);
      setNotice("");

      const id = selectedOrder.id;
      const res = await api.put(`/admin/orders/${id}/payment`, {
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        transaction_id: transactionId.trim() || null,
      });

      const data = res?.data ?? res;
      if (!data?.success) throw new Error(data?.message || "Payment update failed.");

      await loadOrders();
      await openOrderDetails(id, false);

      setNotice(
        data.refund_note
          ? `${data.message} ${data.refund_note}`
          : data.message || "Payment updated successfully."
      );
    } catch (err) {
      console.error(err);
      setNotice(err.response?.data?.message || err.message || "Unable to update payment.");
    } finally {
      setPaymentUpdating(false);
    }
  };

  // DELETE SINGLE TEST ORDER
  const deleteOrder = async (order) => {
    if (!canDelete(order)) {
      setNotice("Only pending, unpaid or failed test orders can be deleted.");
      return;
    }

    const id = Number(order.id);
    if (!window.confirm(
      `Permanently delete ${order.order_number || `#${id}`}?\n\nOrder items and unpaid payment records will also be deleted, and reserved stock restored.`
    )) return;

    try {
      setDeletingId(id);
      setNotice("");

      const res = await api.delete(`/admin/orders/${id}`);
      const data = res?.data ?? res;
      if (!data?.success) throw new Error(data?.message || "Unable to delete order.");

      setSelectedOrderIds((prev) => prev.filter((x) => Number(x) !== id));
      if (Number(selectedOrder?.id) === id) setSelectedOrder(null);

      await loadOrders();
      setNotice(data.message || "Test order deleted successfully.");
    } catch (err) {
      console.error(err);
      setNotice(err.response?.data?.message || err.message || "Unable to delete order.");
    } finally {
      setDeletingId(null);
    }
  };

  // BULK DELETE
  const bulkDelete = async () => {
    if (!selectedCount || bulkDeleting) return;

    const selected = orders.filter((o) => selectedOrderIds.includes(Number(o.id)));

    if (
      selected.length !== selectedOrderIds.length ||
      selected.some((o) => !canDelete(o))
    ) {
      setNotice("Some selected orders are no longer eligible. Refresh and select again.");
      clearSelection();
      return;
    }

    const numbers = selected.map((o) => o.order_number || `#${o.id}`).join("\n");

    if (!window.confirm(
      `Permanently delete ${selectedCount} selected test order(s)?\n\n${numbers}\n\nStock will be restored. This action cannot be undone.`
    )) return;

    const ids = [...selectedOrderIds];

    try {
      setBulkDeleting(true);
      setNotice("");

      const res = await api.delete("/admin/orders/bulk", {
        data: { order_ids: ids },
      });

      const data = res?.data ?? res;
      if (!data?.success) throw new Error(data?.message || "Bulk delete failed.");

      if (selectedOrder && ids.includes(Number(selectedOrder.id))) {
        setSelectedOrder(null);
      }

      clearSelection();
      await loadOrders();
      setNotice(data.message || `${ids.length} test orders deleted.`);
    } catch (err) {
      console.error(err);
      setNotice(err.response?.data?.message || err.message || "Unable to delete selected orders.");
    } finally {
      setBulkDeleting(false);
    }
  };

  // DISPLAY HELPERS
  const customerName = (o) =>
    o.customer?.name || o.user?.name || o.customer_name ||
    o.user_name || o.name || "Customer";

  const customerEmail = (o) =>
    o.customer?.email || o.user?.email || o.customer_email || o.email || "";

  const customer = selectedOrder?.customer || selectedOrder?.user || {};
  const address = selectedOrder?.delivery_address ||
    selectedOrder?.address || selectedOrder?.shipping_address || {};

  const addressValue = (key) => selectedOrder?.[`address_${key}`] ||
    selectedOrder?.[key] || address?.[key] || "";

  const items = selectedOrder?.items || selectedOrder?.order_items || [];
  const payments = selectedOrder?.payments || [];
  const currentPayment = String(selectedOrder?.payment_status || "pending").toLowerCase();

  const allowedPaymentStatuses =
    currentPayment === "refunded"
      ? ["refunded"]
      : currentPayment === "paid"
        ? ["paid", "refunded"]
        : ["pending", "paid", "failed"];

  // RENDER
  return (
    <div className="admin-3d min-h-screen w-full px-3 py-5 sm:px-5 sm:py-7 lg:px-8 lg:py-9">
      <div className="mx-auto w-full max-w-[1500px]">

        {/* PAGE HEADER */}
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.25em] text-orange-300">
              MKS Admin Control Center
            </p>
            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              Order <span className="text-orange-400">Management</span>
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Monitor orders, payments and customer fulfilment.
            </p>
          </div>

          <button className="admin-3d-button" onClick={loadOrders} disabled={loading}>
            ↻ {loading ? "Refreshing..." : "Refresh Orders"}
          </button>
        </header>

        {/* STATISTICS */}
        <div className="mb-7 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {[
            ["Total Orders", stats.total, "📦"],
            ["Pending", stats.pending, "⏳"],
            ["Confirmed", stats.confirmed, "✓"],
            ["Shipped", stats.shipped, "🚚"],
            ["Delivered", stats.delivered, "🎉"],
            ["Paid Revenue", money(stats.revenue), "₹"],
          ].map(([label, value, icon], i) => (
            <div className="admin-3d-stat p-4 sm:p-5" key={label} style={{ "--stat-glow": `rgba(${[59,130,246,16,185,129][i % 6]},130,246,.12)` }}>
              <div className="relative z-10 flex justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
                  <p className="mt-3 break-words text-2xl font-black text-white">{loading ? "—" : value}</p>
                </div>
                <span className="text-2xl">{icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* NOTICE */}
        {notice && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-orange-300/20 bg-orange-400/10 px-4 py-3 text-sm text-orange-200">
            <p>{notice}</p>
            <button onClick={() => setNotice("")} aria-label="Dismiss notice">✕</button>
          </div>
        )}

        {/* FILTERS */}
        <div className="admin-3d-card mb-6 grid gap-4 p-4 md:grid-cols-3 sm:p-5">
          <label className="min-w-0">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Search orders</span>
            <input className="admin-3d-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order number or customer..." />
          </label>

          <label className="min-w-0">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Order status</span>
            <select className="admin-3d-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All order statuses</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>

          <label className="min-w-0">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Payment status</span>
            <select className="admin-3d-input" value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
              <option value="all">All payment statuses</option>
              {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        {/* BULK ACTIONS */}
        <div className={`admin-bulk-toolbar mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 ${selectionMode ? "admin-bulk-toolbar-active" : ""}`}>
          <div className="flex items-center gap-3">
            <div className="admin-bulk-icon">✦</div>
            <div>
              <p className="font-black text-white">{selectionMode ? "Selection Mode Active" : "Bulk Order Actions"}</p>
              <p className="text-xs text-slate-400">
                {selectionMode ? `${selectedCount} order(s) selected` : "Press and hold an eligible order to select"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectionMode && (
              <>
                <button className="rounded-xl border border-orange-300/30 px-4 py-2.5 text-xs font-bold text-orange-300" onClick={toggleAll} disabled={!eligibleOrders.length}>
                  {allSelected ? "Deselect Visible" : "Select All"}
                </button>
                <button className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-bold text-slate-300" onClick={clearSelection} disabled={bulkDeleting}>
                  Cancel
                </button>
              </>
            )}

            <button className="admin-bulk-delete-button" onClick={bulkDelete} disabled={!selectedCount || bulkDeleting}>
              {bulkDeleting ? <><span className="admin-bulk-spinner" /> Deleting...</> : `🗑 Delete Selected (${selectedCount})`}
            </button>
          </div>
        </div>

        {/* ORDERS TABLE */}
        <div className="admin-3d-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4 sm:p-5">
            <div>
              <h2 className="font-black text-white">Customer Orders</h2>
              <p className="mt-1 text-xs text-slate-400">{filteredOrders.length} order(s) found</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300">Live API data</span>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4, 5].map((n) => <div key={n} className="admin-3d-skeleton h-14 rounded-xl" />)}
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <p className="font-bold text-red-300">{error}</p>
              <button className="admin-3d-button mt-4" onClick={loadOrders}>Try Again</button>
            </div>
          ) : !filteredOrders.length ? (
            <div className="p-12 text-center">
              <div className="text-5xl">📦</div>
              <p className="mt-4 font-bold text-white">No orders found</p>
              <p className="mt-2 text-sm text-slate-400">Try changing your search or filters.</p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto overscroll-x-contain">
              <table className="admin-3d-table min-w-[1000px]">
                <thead>
                  <tr>
                    {selectionMode && (
                      <th className="admin-selection-cell">
                        <input type="checkbox" className="admin-order-checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all eligible orders" />
                      </th>
                    )}
                    <th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => {
                    const eligible = canDelete(order);
                    const checked = selectedOrderIds.includes(Number(order.id));

                    return (
                      <tr
                        key={order.id}
                        className={`admin-order-selectable-row ${checked ? "admin-order-row-selected" : ""} ${selectionMode && eligible ? "admin-order-row-selection-mode" : ""}`}
                        onPointerDown={(e) => startLongPress(e, order)}
                        onPointerUp={finishLongPress}
                        onPointerLeave={finishLongPress}
                        onPointerCancel={finishLongPress}
                        onClick={(e) => handleRowClick(e, order)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          if (eligible) {
                            setSelectionMode(true);
                            setSelectedOrderIds((prev) => prev.includes(Number(order.id)) ? prev : [...prev, Number(order.id)]);
                          }
                        }}
                      >
                        {selectionMode && (
                          <td className="admin-selection-cell">
                            <input type="checkbox" className="admin-order-checkbox" checked={checked} disabled={!eligible || bulkDeleting} onChange={() => toggleSelection(order)} onClick={(e) => e.stopPropagation()} />
                          </td>
                        )}
                        <td>
                          <p className="font-bold text-orange-300">{order.order_number || `#${order.id}`}</p>
                          <p className="mt-1 text-xs text-slate-500">ID: {order.id}</p>
                        </td>
                        <td>
                          <p className="font-semibold text-white">{customerName(order)}</p>
                          <p className="mt-1 text-xs text-slate-400">{customerEmail(order)}</p>
                        </td>
                        <td>{date(order.created_at)}</td>
                        <td className="font-black text-white">{money(order.total_amount)}</td>
                        <td>
                          <div className="space-y-1">
                            <StatusBadge status={order.payment_status} />
                            <p className="text-xs uppercase text-slate-500">{order.payment_method || "—"}</p>
                          </div>
                        </td>
                        <td><StatusBadge status={order.status} /></td>
                        <td>
                          <div className="flex items-center gap-2">
                            <button className="whitespace-nowrap rounded-lg border border-orange-300/30 px-3 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500 hover:text-white" onClick={(e) => { e.stopPropagation(); openOrderDetails(order.id); }}>
                              View Details
                            </button>
                            <button
                              className="whitespace-nowrap rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-300 hover:bg-red-500 hover:text-white disabled:opacity-30"
                              disabled={!eligible || bulkDeleting || deletingId === Number(order.id)}
                              onClick={(e) => { e.stopPropagation(); deleteOrder(order); }}
                            >
                              {deletingId === Number(order.id) ? "Deleting..." : "🗑 Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ORDER DETAILS MODAL */}
      {(detailsLoading || selectedOrder) && (
        <div className="admin-order-modal-backdrop" onMouseDown={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}>
          <div
            className="admin-order-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Order details"
          >
            {/* MODAL HEADER */}
            <div className="admin-order-modal-header">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-widest text-orange-300">Order information</p>
                <h2 className="mt-2 break-all text-lg font-black text-white sm:text-xl">
                  {selectedOrder?.order_number || "Order Details"}
                </h2>
              </div>
              <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-white hover:bg-white/10" onClick={closeModal} aria-label="Close popup">
                ✕
              </button>
            </div>

            {/* MODAL CONTENT */}
            <div className="admin-order-modal-content">
              {detailsLoading ? (
                <div className="space-y-4 py-8">
                  <div className="admin-3d-skeleton h-12 rounded-xl" />
                  <div className="admin-3d-skeleton h-28 rounded-xl" />
                  <div className="admin-3d-skeleton h-36 rounded-xl" />
                </div>
              ) : selectedOrder && (
                <div className="space-y-5 sm:space-y-6">

                  {/* CUSTOMER AND TOTAL */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Section title="Customer">
                      <Field label="Name">{customer.name || selectedOrder.customer_name || selectedOrder.user_name}</Field>
                      <div className="mt-3"><Field label="Email">{customer.email || selectedOrder.customer_email || selectedOrder.email}</Field></div>
                      <div className="mt-3"><Field label="Phone">{customer.phone || selectedOrder.customer_phone}</Field></div>
                    </Section>

                    <Section title="Order total">
                      <p className="text-2xl font-black text-orange-300">{money(selectedOrder.total_amount)}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <StatusBadge status={selectedOrder.status} />
                        <StatusBadge status={selectedOrder.payment_status} />
                      </div>
                    </Section>
                  </div>

                  {/* DELIVERY ADDRESS */}
                  <Section title="Delivery Address">
                    {addressValue("name") && <p className="font-bold text-white">{addressValue("name")}</p>}
                    {addressValue("line1") || addressValue("address_line1")}
                    {addressValue("line2") || addressValue("address_line2")}
                    {addressValue("landmark") && <p>Landmark: {addressValue("landmark")}</p>}
                    <p>
                      {[addressValue("city"), addressValue("state")].filter(Boolean).join(", ")}
                      {addressValue("pincode") ? ` - ${addressValue("pincode")}` : ""}
                    </p>
                    {addressValue("phone") && <p className="mt-2">Phone: {addressValue("phone")}</p>}
                    {!addressValue("line1") && !addressValue("address_line1") && !addressValue("city") && (
                      <p className="text-amber-300">Address details are not available.</p>
                    )}
                  </Section>

                  {/* ORDER ITEMS */}
                  <Section title="Order Items">
                    <div className="overflow-x-auto rounded-xl border border-white/10">
                      <table className="w-full min-w-[520px] text-left text-sm">
                        <thead className="bg-white/5 text-xs uppercase text-slate-400">
                          <tr><th className="p-3">Product</th><th className="p-3">Qty</th><th className="p-3">Price</th><th className="p-3">Subtotal</th></tr>
                        </thead>
                        <tbody>
                          {items.map((item, i) => (
                            <tr key={item.id || i} className="border-t border-white/10 text-slate-300">
                              <td className="p-3 font-semibold text-white">{item.product_name || item.name || "Product"}</td>
                              <td className="p-3">{item.quantity}</td>
                              <td className="p-3">{money(item.price)}</td>
                              <td className="p-3">{money(item.subtotal ?? Number(item.price || 0) * Number(item.quantity || 0))}</td>
                            </tr>
                          ))}
                          {!items.length && <tr><td colSpan="4" className="p-5 text-center text-slate-400">No item details returned.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </Section>

                  {/* TOTALS */}
                  <Section title="Order Summary">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Subtotal">{money(selectedOrder.subtotal)}</Field>
                      <Field label="Discount">{money(selectedOrder.discount_amount)}</Field>
                      <Field label="Shipping">{money(selectedOrder.shipping_amount)}</Field>
                      <Field label="Payment method">{selectedOrder.payment_method?.toUpperCase()}</Field>
                      <div className="sm:col-span-2"><Field label="Notes">{selectedOrder.notes}</Field></div>
                    </div>
                  </Section>

                  {/* PAYMENT MANAGEMENT */}
                  <Section title="Manage Customer Payment" className="border-emerald-400/20 bg-emerald-400/[.04]">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-black uppercase tracking-widest text-emerald-300">Payment Control Center</p>
                      <StatusBadge status={selectedOrder.payment_status} />
                    </div>

                    <div className="mb-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                        <p className="text-xs text-slate-400">Amount to collect</p>
                        <p className="mt-1 text-xl font-black text-emerald-300">{money(selectedOrder.total_amount)}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                        <p className="text-xs text-slate-400">Current payment method</p>
                        <p className="mt-1 text-xl font-black uppercase text-white">{selectedOrder.payment_method || "UPI"}</p>
                      </div>
                    </div>

                    <form onSubmit={updatePayment} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label>
                          <span className="mb-2 block text-xs font-bold uppercase text-slate-400">Payment Method</span>
                          <select className="admin-3d-input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} disabled={paymentUpdating || currentPayment === "refunded"}>
                            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m === "cash" ? "Cash / Hand Payment" : "UPI Payment"}</option>)}
                          </select>
                        </label>
                        <label>
                          <span className="mb-2 block text-xs font-bold uppercase text-slate-400">Payment Status</span>
                          <select className="admin-3d-input" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} disabled={paymentUpdating || currentPayment === "refunded"}>
                            {allowedPaymentStatuses.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                          </select>
                        </label>
                      </div>

                      <label className="block">
                        <span className="mb-2 block text-xs font-bold uppercase text-slate-400">Transaction / Payment Reference ID</span>
                        <input className="admin-3d-input" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} maxLength={255} placeholder="Optional: UPI transaction ID or cash receipt number" disabled={paymentUpdating || currentPayment === "refunded"} />
                      </label>

                      {paymentMethod === "cash" && paymentStatus === "paid" && currentPayment !== "paid" && (
                        <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs leading-5 text-amber-200">
                          Confirm cash payment only after physically receiving the full order amount.
                        </p>
                      )}

                      {paymentStatus === "refunded" && (
                        <p className="rounded-xl border border-orange-400/20 bg-orange-400/10 p-3 text-xs leading-5 text-orange-200">
                          Only record a refund after the money has actually been returned to the customer.
                        </p>
                      )}

                      <button type="submit" disabled={paymentUpdating || currentPayment === "refunded"} className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 font-black text-white transition hover:-translate-y-0.5 disabled:opacity-50 sm:w-auto">
                        {paymentUpdating ? "Saving Payment..." : "✓ Save Payment Details"}
                      </button>
                    </form>
                  </Section>

                  {/* PAYMENT HISTORY */}
                  <Section title="Payment Records">
                    <div className="space-y-3">
                      {payments.map((p) => (
                        <div key={p.id} className="rounded-xl border border-white/10 bg-white/[.03] p-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="font-bold uppercase text-white">{p.payment_method || "—"}</p>
                              <p className="mt-1 break-all text-xs text-slate-400">Reference: {p.transaction_id || "—"}</p>
                            </div>
                            <div>
                              <p className="font-black text-orange-300">{money(p.amount)}</p>
                              <StatusBadge status={p.status} />
                            </div>
                          </div>
                          {p.paid_at && <p className="mt-2 text-xs text-slate-500">Paid: {date(p.paid_at)}</p>}
                        </div>
                      ))}
                      {!payments.length && <p className="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-slate-400">No payment records found.</p>}
                    </div>
                  </Section>

                  {/* ORDER FULFILMENT */}
                  <Section title="Update Order Fulfilment Status" className="border-orange-300/20 bg-orange-400/5">
                    <select
                      className="admin-3d-input"
                      value={selectedOrder.status || "pending"}
                      disabled={updating || ["cancelled", "delivered"].includes(selectedOrder.status)}
                      onChange={(e) => updateOrderStatus(selectedOrder.id, e.target.value)}
                    >
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                    </select>
                    {updating && <p className="mt-2 text-xs text-orange-300">Updating...</p>}
                    <p className="mt-2 text-xs text-slate-400">Order fulfilment and payment status are managed separately.</p>
                    {selectedOrder.payment_status === "paid" && selectedOrder.status !== "cancelled" && (
                      <p className="mt-2 text-xs text-amber-300">If you cancel this paid order, process the customer's refund separately.</p>
                    )}
                  </Section>

                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div className="admin-order-modal-footer">
              <button className="admin-3d-button w-full sm:w-auto" onClick={closeModal} disabled={detailsLoading || updating || paymentUpdating}>
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
