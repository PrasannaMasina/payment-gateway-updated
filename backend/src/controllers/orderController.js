const pool = require('../db');

// ---------------- CREATE ORDER (AUTH REQUIRED) ----------------
async function createOrder(req, res) {
  try {
    const { amount, currency = 'INR', receipt, notes } = req.body;

    if (!amount || amount < 100) {
      return res.status(400).json({
        error: {
          code: "BAD_REQUEST_ERROR",
          description: "amount must be at least 100"
        }
      });
    }

    const id = `order_${Math.random().toString(36).substring(2, 18)}`;

    const result = await pool.query(
      `INSERT INTO orders
       (id, merchant_id, amount, currency, receipt, notes, status)
       VALUES ($1,$2,$3,$4,$5,$6,'created')
       RETURNING id, merchant_id, amount, currency, receipt, notes, status, created_at`,
      [
        id,
        req.merchant.id,
        amount,
        currency,
        receipt || null,
        notes || null
      ]
    );

    return res.status(201).json(result.rows[0]);

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        description: "Something went wrong"
      }
    });
  }
}

// ---------------- PUBLIC GET ORDER (CHECKOUT) ----------------
async function getPublicOrder(req, res) {
  try {
    const { order_id } = req.params;

    const result = await pool.query(
      `SELECT id, amount, currency, status
       FROM orders
       WHERE id = $1`,
      [order_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND_ERROR",
          description: "Order not found"
        }
      });
    }

    return res.json(result.rows[0]);

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        description: "Something went wrong"
      }
    });
  }
}

module.exports = {
  createOrder,
  getPublicOrder
};
