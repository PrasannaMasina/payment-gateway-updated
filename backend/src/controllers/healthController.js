const pool = require('../db');

exports.health = async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status: "healthy",
      database: "connected",
      timestamp: new Date().toISOString()
    });
  } catch {
    res.status(200).json({
      status: "healthy",
      database: "disconnected",
      timestamp: new Date().toISOString()
    });
  }
};
