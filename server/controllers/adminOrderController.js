import pool from "../config/db.js";

const allowedStatuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

// ==========================================
// GET ALL ORDERS - ADMIN
// ==========================================
export const getAllOrders = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      payment_status = "",
    } = req.query;

    let sql = `
      SELECT
        o.id,
        o.order_number,
        o.user_id,
        o.address_id,
        o.subtotal,
        o.discount_amount,
        o.shipping_amount,
        o.total_amount,
        o.status,
        o.payment_status,
        o.payment_method,
        o.created_at,
        o.updated_at,
        u.name AS customer_name,
        u.email AS customer_email,
        u.phone AS customer_phone,
        a.city AS delivery_city,
        a.state AS delivery_state,
        (
          SELECT COUNT(*)
          FROM order_items oi
          WHERE oi.order_id = o.id
        ) AS total_itemsz
      FROM orders o
      INNER JOIN users u ON u.id = o.user_id
      LEFT JOIN addresses a
        ON a.id = o.address_id
      WHERE 1 = 1
    `;

    const params = [];

    if (search.trim()) {
      sql += `
        AND (
          o.order_number LIKE ?
          OR u.name LIKE ?
          OR u.email LIKE ?
          OR u.phone LIKE ?
        )
      `;

      const keyword = `%${search.trim()}%`;

      params.push(
        keyword,
        keyword,
        keyword,
        keyword
      );
    }

    if (status && allowedStatuses.includes(status)) {
      sql += " AND o.status = ?";
      params.push(status);
    }

    const allowedPaymentStatuses = [
      "pending",
      "paid",
      "failed",
      "refunded",
    ];

    if (
      payment_status &&
      allowedPaymentStatuses.includes(payment_status)
    ) {
      sql += " AND o.payment_status = ?";
      params.push(payment_status);
    }

    sql += " ORDER BY o.created_at DESC";

    const [orders] = await pool.query(sql, params);

    return res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Admin get all orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve orders",
    });
  }
};

// ==========================================
// GET SINGLE ORDER DETAILS - ADMIN
// ==========================================
export const getAdminOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const [orders] = await pool.query(
      `
        SELECT
          o.*,
          u.name AS customer_name,
          u.email AS customer_email,
          u.phone AS customer_phone,

          a.name AS address_name,
          a.phone AS address_phone,
          a.address_line1,
          a.address_line2,
          a.landmark,
          a.city,
          a.state,
          a.pincode,
          a.address_type

        FROM orders o

        INNER JOIN users u
          ON u.id = o.user_id

        LEFT JOIN addresses a
          ON a.id = o.address_id

        WHERE o.id = ?
        LIMIT 1
      `,
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const order = orders[0];

    const [items] = await pool.query(
      `
        SELECT
          id,
          order_id,
          product_id,
          product_name,
          sku,
          quantity,
          price,
          subtotal,
          created_at
        FROM order_items
        WHERE order_id = ?
        ORDER BY id ASC
      `,
      [id]
    );

    const [payments] = await pool.query(
      `
        SELECT
          id,
          order_id,
          user_id,
          payment_method,
          transaction_id,
          payment_gateway,
          amount,
          status,
          gateway_order_id,
          gateway_payment_id,
          paid_at,
          created_at,
          updated_at
        FROM payments
        WHERE order_id = ?
        ORDER BY id DESC
      `,
      [id]
    );

    return res.json({
      success: true,
      order: {
        ...order,
        items,
        payments,
      },
    });
  } catch (error) {
    console.error("Admin order details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve order details",
    });
  }
};

// ==========================================
// UPDATE ORDER STATUS - ADMIN
// ==========================================
export const updateOrderStatus = async (req, res) => {
  let connection;

  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query(
      `
        SELECT id, status, payment_status
        FROM orders
        WHERE id = ?
        FOR UPDATE
      `,
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const order = orders[0];

    if (order.status === status) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Order is already ${status}`,
      });
    }

    if (
      order.status === "cancelled" ||
      order.status === "delivered"
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "This order can no longer be updated",
      });
    }

    // Restore stock only when cancelling an order
    // that has not been shipped or delivered.
    if (status === "cancelled") {
      if (
        !["pending", "confirmed", "processing"].includes(
          order.status
        )
      ) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Only unshipped orders can be cancelled",
        });
      }

      const [items] = await connection.query(
        `
          SELECT product_id, quantity
          FROM order_items
          WHERE order_id = ?
        `,
        [id]
      );

      for (const item of items) {
        await connection.query(
          `
            UPDATE products
            SET stock_quantity = stock_quantity + ?
            WHERE id = ?
          `,
          [item.quantity, item.product_id]
        );
      }
    }

    await connection.query(
      `
        UPDATE orders
        SET status = ?
        WHERE id = ?
      `,
      [status, id]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: `Order status updated to ${status}`,
      order: {
        id: Number(id),
        status,
      },
      refund_note:
        status === "cancelled" &&
        order.payment_status === "paid"
          ? "Payment was already marked paid. Process the refund separately and update the payment records after verification."
          : null,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Admin update order status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order status",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};



// ==========================================
// UPDATE PAYMENT STATUS - ADMIN
// Supports UPI and manual Cash/Hand Payment.
// Updates orders and payments in one transaction.
// ==========================================
export const updateAdminOrderPayment = async (req, res) => {
  let connection;

  try {
    const { id } = req.params;
    const {
      payment_method,
      payment_status,
      transaction_id,
    } = req.body;

    const orderId = Number(id);

    const allowedPaymentMethods = ["upi", "cash"];
    const allowedPaymentStatuses = [
      "pending",
      "paid",
      "failed",
      "refunded",
    ];

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    if (!allowedPaymentMethods.includes(payment_method)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method. Choose UPI or Cash.",
      });
    }

    if (!allowedPaymentStatuses.includes(payment_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    const reference =
      transaction_id === undefined || transaction_id === null
        ? null
        : String(transaction_id).trim();

    if (reference && reference.length > 255) {
      return res.status(400).json({
        success: false,
        message: "Payment reference cannot exceed 255 characters.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock the order while its payment is being updated.
    const [orders] = await connection.query(
      `
        SELECT
          id,
          user_id,
          total_amount,
          status,
          payment_status,
          payment_method
        FROM orders
        WHERE id = ?
        FOR UPDATE
      `,
      [orderId]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orders[0];

    // Lock the latest payment record, if one exists.
    const [payments] = await connection.query(
      `
        SELECT
          id,
          status,
          payment_method,
          transaction_id
        FROM payments
        WHERE order_id = ?
        ORDER BY id DESC
        LIMIT 1
        FOR UPDATE
      `,
      [orderId]
    );

    const existingPayment = payments[0] || null;

    // Never allow a refunded payment to be marked paid again.
    if (
      order.payment_status === "refunded" &&
      payment_status !== "refunded"
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "A refunded payment cannot be changed back to another status.",
      });
    }

    // Do not accidentally reverse a successful payment.
    if (
      order.payment_status === "paid" &&
      !["paid", "refunded"].includes(payment_status)
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "This order is already paid. Record a refund only after the money has actually been returned.",
      });
    }

    // A cancelled order must not receive a new payment.
    if (
      order.status === "cancelled" &&
      order.payment_status !== "paid" &&
      payment_status === "paid"
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "A cancelled order cannot be marked as newly paid.",
      });
    }

    // A refund can only be recorded for an order already marked paid.
    if (
      payment_status === "refunded" &&
      order.payment_status !== "paid"
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Only an order with a successful payment can be marked as refunded.",
      });
    }

    const amount = Number(order.total_amount);

    if (!Number.isFinite(amount) || amount < 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid order payment amount.",
      });
    }

    if (existingPayment) {
      await connection.query(
        `
          UPDATE payments
          SET
            payment_method = ?,
            transaction_id = COALESCE(?, transaction_id),
            payment_gateway = CASE
              WHEN ? = 'cash' THEN 'manual'
              ELSE payment_gateway
            END,
            amount = ?,
            status = ?,
            paid_at = CASE
              WHEN ? = 'paid'
                THEN COALESCE(paid_at, CURRENT_TIMESTAMP)
              WHEN ? IN ('pending', 'failed')
                THEN NULL
              ELSE paid_at
            END
          WHERE id = ?
        `,
        [
          payment_method,
          reference,
          payment_method,
          amount,
          payment_status,
          payment_status,
          payment_status,
          existingPayment.id,
        ]
      );
    } else {
      await connection.query(
        `
          INSERT INTO payments (
            order_id,
            user_id,
            payment_method,
            transaction_id,
            payment_gateway,
            amount,
            status,
            paid_at
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?,
            CASE WHEN ? = 'paid'
              THEN CURRENT_TIMESTAMP
              ELSE NULL
            END
          )
        `,
        [
          orderId,
          order.user_id,
          payment_method,
          reference,
          payment_method === "cash" ? "manual" : null,
          amount,
          payment_status,
          payment_status,
        ]
      );
    }

    // Keep the order's payment information in sync.
    await connection.query(
      `
        UPDATE orders
        SET
          payment_method = ?,
          payment_status = ?
        WHERE id = ?
      `,
      [payment_method, payment_status, orderId]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: `Payment updated successfully to ${payment_status}.`,
      order: {
        id: orderId,
        order_status: order.status,
        payment_method,
        payment_status,
        amount,
      },
      refund_note:
        payment_status === "refunded"
          ? "Refund recorded. Ensure the money has actually been returned to the customer."
          : null,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Admin update payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update order payment.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// ==========================================
// DELETE TEST ORDER - ADMIN
// Only pending and unpaid orders can be deleted.
// Restores reserved product stock.
// ==========================================
export const deleteAdminOrder = async (req, res) => {
  let connection;

  try {
    const { id } = req.params;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock the order so another request cannot change it
    // while deletion is in progress.
    const [orders] = await connection.query(
      `
        SELECT id, status, payment_status
        FROM orders
        WHERE id = ?
        FOR UPDATE
      `,
      [id]
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    const order = orders[0];

    // Only pending orders with no successful payment
    // can be deleted using this test-order cleanup action.
    if (
      order.status !== "pending" ||
      !["pending", "failed"].includes(order.payment_status)
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Only pending and unpaid test orders can be deleted. Cancel or process other orders through the appropriate workflow.",
      });
    }

    // Lock and inspect payment records.
    const [payments] = await connection.query(
      `
        SELECT id, status
        FROM payments
        WHERE order_id = ?
        FOR UPDATE
      `,
      [id]
    );

    const hasUnsafePayment = payments.some(
      (payment) => !["pending", "failed"].includes(payment.status)
    );

    if (hasUnsafePayment) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "This order has a payment record that prevents deletion.",
      });
    }

    // Restore stock reserved by this order.
    const [items] = await connection.query(
      `
        SELECT product_id, quantity
        FROM order_items
        WHERE order_id = ?
      `,
      [id]
    );

    for (const item of items) {
      await connection.query(
        `
          UPDATE products
          SET stock_quantity = stock_quantity + ?
          WHERE id = ?
        `,
        [item.quantity, item.product_id]
      );
    }

    // Delete dependent records before deleting the order.
    await connection.query(
      "DELETE FROM payments WHERE order_id = ?",
      [id]
    );

    await connection.query(
      "DELETE FROM order_items WHERE order_id = ?",
      [id]
    );

    await connection.query(
      "DELETE FROM orders WHERE id = ?",
      [id]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: "Test order deleted successfully",
      deleted_order_id: Number(id),
      stock_restored: true,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Admin delete order error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete order",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// ==========================================
// BULK DELETE TEST ORDERS - ADMIN
// Only pending and unpaid/failed orders.
// Restores reserved product stock.
// ==========================================
export const deleteBulkAdminOrders = async (req, res) => {
  let connection;

  try {
    const { order_ids } = req.body;

    // Validate the submitted order IDs.
    if (
      !Array.isArray(order_ids) ||
      order_ids.length === 0 ||
      order_ids.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select between 1 and 100 orders.",
      });
    }

    const ids = [...new Set(order_ids.map(Number))];

    if (
      ids.some(
        (id) => !Number.isSafeInteger(id) || id <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order IDs.",
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const placeholders = ids.map(() => "?").join(", ");

    // Lock all selected orders.
    const [orders] = await connection.query(
      `
        SELECT id, status, payment_status
        FROM orders
        WHERE id IN (${placeholders})
        FOR UPDATE
      `,
      ids
    );

    // Make sure every requested order exists.
    if (orders.length !== ids.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "One or more selected orders were not found.",
      });
    }

    // Only pending orders with pending/failed payments
    // can be permanently deleted by this cleanup action.
    const invalidOrders = orders.filter(
      (order) =>
        order.status !== "pending" ||
        !["pending", "failed"].includes(order.payment_status)
    );

    if (invalidOrders.length > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Some selected orders cannot be deleted. Only pending and unpaid/failed orders are eligible.",
        invalid_order_ids: invalidOrders.map((order) => order.id),
      });
    }

    // Lock and inspect all payment records.
    const [payments] = await connection.query(
      `
        SELECT id, order_id, status
        FROM payments
        WHERE order_id IN (${placeholders})
        FOR UPDATE
      `,
      ids
    );

    const unsafePayments = payments.filter(
      (payment) =>
        !["pending", "failed"].includes(payment.status)
    );

    if (unsafePayments.length > 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message:
          "Some selected orders have payment records that prevent deletion.",
      });
    }

    // Read all product quantities reserved by these orders.
    const [items] = await connection.query(
      `
        SELECT product_id, quantity
        FROM order_items
        WHERE order_id IN (${placeholders})
      `,
      ids
    );

    // Restore product stock before removing order items.
    for (const item of items) {
      await connection.query(
        `
          UPDATE products
          SET stock_quantity = stock_quantity + ?
          WHERE id = ?
        `,
        [item.quantity, item.product_id]
      );
    }

    // Remove dependent records first.
    await connection.query(
      `
        DELETE FROM payments
        WHERE order_id IN (${placeholders})
      `,
      ids
    );

    await connection.query(
      `
        DELETE FROM order_items
        WHERE order_id IN (${placeholders})
      `,
      ids
    );

    // Finally delete the selected orders.
    await connection.query(
      `
        DELETE FROM orders
        WHERE id IN (${placeholders})
      `,
      ids
    );

    await connection.commit();

    return res.json({
      success: true,
      message: `${ids.length} selected order(s) deleted successfully.`,
      deleted_count: ids.length,
      deleted_order_ids: ids,
      stock_restored: true,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Admin bulk delete orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete selected orders.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
