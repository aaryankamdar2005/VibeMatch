const { searchAddress } = require('../services/geocodeService');

async function geocode(req, res) {
  const results = await searchAddress(req.query.q);
  res.status(200).json({ results });
}

module.exports = { geocode };
