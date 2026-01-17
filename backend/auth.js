const pool = require('../db');

module.exports = async function auth(req, res, next) {
  try {
    const apiKey = req.header('X-Api-Key');
    const apiSecret = req.header('X-Api-Secret');

    if (!apiKey || !apiSecret) {
      return res.status(401).json({
        error: {
          code: "AUTHENTICATION_ERROR",
          description: "Invalid API credentials"
        }
      });
    }

    const result = await pool.query(
      'SELECT * FROM merchants WHERE api_key=$1 AND api_secret=$2 AND is_active=true',
      [apiKey, apiSecret]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({
        error: {
          code: "AUTHENTICATION_ERROR",
          description: "Invalid API credentials"
        }
      });
    }

    // attach merchant to request
    req.merchant = result.rows[0];
    next();

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        description: "Something went wrong"
      }
    });
  }
};
