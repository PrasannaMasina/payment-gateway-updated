const pool = require('../db');
const {
  isValidVPA,
  isValidCardNumber,
  detectCardNetwork,
  isValidExpiry
} = require('../utils/paymentValidation');

// generate pay_<16 alphanumeric>
function generatePaymentId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let id = 'pay_';
  for (let i = 0; i < 16; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

/* ============================
   CREATE PAYMENT
============================ */
async function createPayment(req, res) {
  try {
    const { order_id, method, vpa, card } = req.body;

    if (!order_id || !method) {
      return res.status(400).json({
        error: {
          code: "BAD_REQUEST_ERROR",
          description: "Invalid payment request"
        }
      });
    }

    // Verify order belongs to merchant
    const orderResult = await pool.query(
      'SELECT * FROM orders WHERE id = $1 AND merchant_id = $2',
      [order_id, req.merchant.id]
    );

    if (orderResult.rowCount === 0) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND_ERROR",
          description: "Order not found"
        }
      });
    }

    const order = orderResult.rows[0];

    // Method-specific validation
    let cardNetwork = null;
    let cardLast4 = null;

    if (method === 'upi') {
      if (!vpa || !isValidVPA(vpa)) {
        return res.status(400).json({
          error: {
            code: "INVALID_VPA",
            description: "VPA format invalid"
          }
        });
      }
    }

    if (method === 'card') {
      if (
        !card ||
        !card.number ||
        !card.expiry_month ||
        !card.expiry_year ||
        !card.cvv ||
        !card.holder_name
      ) {
        return res.status(400).json({
          error: {
            code: "INVALID_CARD",
            description: "Card validation failed"
          }
        });
      }

      if (!isValidCardNumber(card.number)) {
        return res.status(400).json({
          error: {
            code: "INVALID_CARD",
            description: "Card validation failed"
          }
        });
      }

      if (!isValidExpiry(card.expiry_month, card.expiry_year)) {
        return res.status(400).json({
          error: {
            code: "EXPIRED_CARD",
            description: "Card expiry date invalid"
          }
        });
      }

      cardNetwork = detectCardNetwork(card.number);
      cardLast4 = card.number.replace(/[\s-]/g, '').slice(-4);
    }

    // Generate unique payment id
    let paymentId;
    while (true) {
      paymentId = generatePaymentId();
      const exists = await pool.query(
        'SELECT 1 FROM payments WHERE id = $1',
        [paymentId]
      );
      if (exists.rowCount === 0) break;
    }

    // Insert payment with status = processing
    await pool.query(
      `INSERT INTO payments
       (id, order_id, merchant_id, amount, currency, method, status, vpa, card_network, card_last4)
       VALUES ($1,$2,$3,$4,$5,$6,'processing',$7,$8,$9)`,
      [
        paymentId,
        order.id,
        req.merchant.id,
        order.amount,
        order.currency,
        method,
        vpa || null,
        cardNetwork,
        cardLast4
      ]
    );

    // Simulate processing delay
    const testMode = process.env.TEST_MODE === 'true';
    const delay = testMode
      ? Number(process.env.TEST_PROCESSING_DELAY || 1000)
      : Math.floor(Math.random() * 5000) + 5000;

    await new Promise(resolve => setTimeout(resolve, delay));

    // Determine success / failure
    let success;
    if (testMode) {
      success = process.env.TEST_PAYMENT_SUCCESS !== 'false';
    } else {
      const rate = method === 'upi' ? 0.9 : 0.95;
      success = Math.random() < rate;
    }

    if (success) {
      await pool.query(
        `UPDATE payments
         SET status = 'success', updated_at = NOW()
         WHERE id = $1`,
        [paymentId]
      );
    } else {
      await pool.query(
        `UPDATE payments
         SET status = 'failed',
             error_code = 'PAYMENT_FAILED',
             error_description = 'Payment processing failed',
             updated_at = NOW()
         WHERE id = $1`,
        [paymentId]
      );
    }

    // Response (always processing on creation)
    return res.status(201).json({
      id: paymentId,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      method,
      ...(method === 'upi' ? { vpa } : {}),
      ...(method === 'card'
        ? { card_network: cardNetwork, card_last4: cardLast4 }
        : {}),
      status: 'processing',
      created_at: new Date().toISOString()
    });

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

/* ============================
   GET PAYMENT (NEW)
============================ */
async function getPayment(req, res) {
  try {
    const { payment_id } = req.params;
    const merchantId = req.merchant.id;

    const result = await pool.query(
      `SELECT id, order_id, amount, currency, method,
              vpa, card_network, card_last4,
              status, created_at, updated_at
       FROM payments
       WHERE id = $1 AND merchant_id = $2`,
      [payment_id, merchantId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND_ERROR",
          description: "Payment not found"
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

/* ============================
   CREATE PUBLIC PAYMENT (CHECKOUT)
============================ */
async function createPublicPayment(req, res) {
  try {
    const { order_id, method, vpa, card } = req.body;

    if (!order_id || !method) {
      return res.status(400).json({
        error: {
          code: "BAD_REQUEST_ERROR",
          description: "Invalid payment request"
        }
      });
    }

    // Verify order exists (no merchant auth)
    const orderResult = await pool.query(
      'SELECT * FROM orders WHERE id = $1',
      [order_id]
    );

    if (orderResult.rowCount === 0) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND_ERROR",
          description: "Order not found"
        }
      });
    }

    const order = orderResult.rows[0];

    // Reuse existing logic by faking merchant context
    req.merchant = { id: order.merchant_id };

    // Call existing createPayment logic
    return createPayment(req, res);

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

/* ============================
   GET PUBLIC PAYMENT (CHECKOUT)
============================ */
async function getPublicPayment(req, res) {
  try {
    const { payment_id } = req.params;

    const result = await pool.query(
      `SELECT id, order_id, amount, currency, method,
              status, created_at, updated_at
       FROM payments
       WHERE id = $1`,
      [payment_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND_ERROR",
          description: "Payment not found"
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
  createPayment,
  getPayment,
  createPublicPayment,
  getPublicPayment
};
