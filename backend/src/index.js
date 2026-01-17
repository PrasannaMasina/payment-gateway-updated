const express = require('express');
const cors = require('cors');
const {
  createPayment,
  getPayment,
  createPublicPayment,
  getPublicPayment
} = require('./controllers/paymentController');
const { createOrder, getPublicOrder } = require('./controllers/orderController');
require('dotenv').config();

const seedMerchant = require('./services/seedMerchant');
const { health } = require('./controllers/healthController');
const auth = require('./utils/auth');
// const { createOrder } = require('./controllers/orderController');

const app = express();
app.use(express.json());
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001'
  ],
  credentials: true
}));

app.get('/health', health);

/*  THIS LINE IS MANDATORY */
app.post('/api/v1/orders', auth, createOrder);
app.post('/api/v1/payments', auth, createPayment);
app.get('/api/v1/payments/:payment_id', auth, getPayment);
app.get('/api/v1/orders/:order_id/public', getPublicOrder);
app.post('/api/v1/payments/public', createPublicPayment);
app.get('/api/v1/payments/:payment_id/public', getPublicPayment);

// seed merchant
(async () => {
  try {
    await seedMerchant();
    console.log('Test merchant ready');
  } catch (err) {
    console.error('Seeding failed:', err);
  }
})();

const PORT = process.env.PORT || 8000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API running on port ${PORT}`);
});
