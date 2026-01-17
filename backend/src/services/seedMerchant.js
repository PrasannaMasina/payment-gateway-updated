const pool = require('../db');

async function seedMerchant() {
  const email = 'test@example.com';

  const existing = await pool.query(
    'SELECT 1 FROM merchants WHERE email=$1',
    [email]
  );

  if (existing.rowCount > 0) return;

  await pool.query(`
    INSERT INTO merchants (
      id, name, email, api_key, api_secret
    ) VALUES (
      '550e8400-e29b-41d4-a716-446655440000',
      'Test Merchant',
      'test@example.com',
      'key_test_abc123',
      'secret_test_xyz789'
    )
  `);
}

module.exports = seedMerchant;
