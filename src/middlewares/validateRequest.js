const validate = (requiredFields) => {
  return (req, res, next) => {
    const missing = [];

    for (const field of requiredFields) {
      if (req.body[field] === undefined || req.body[field] === '') {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        error: `Campos obligatorios faltantes: ${missing.join(', ')}`,
      });
    }

    next();
  };
};

module.exports = { validate };