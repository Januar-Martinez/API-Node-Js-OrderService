const { getPool, sql } = require('../config/database');

const createCustomer = async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Los campos name y email son obligatorios' });
  }

  const pool = await getPool();

  const existing = await pool.request()
    .input('email', sql.NVarChar, email)
    .query('SELECT id FROM Customers WHERE email = @email');

  if (existing.recordset.length > 0) {
    return res.status(409).json({ error: 'Ya existe un cliente con ese email' });
  }

  const result = await pool.request()
    .input('name',  sql.NVarChar, name)
    .input('email', sql.NVarChar, email)
    .query(`
      INSERT INTO Customers (name, email)
      OUTPUT INSERTED.*
      VALUES (@name, @email)
    `);

  res.status(201).json(result.recordset[0]);
};

const getAllCustomers = async (req, res) => {
  const pool = await getPool();

  const result = await pool.request()
    .query('SELECT * FROM Customers ORDER BY name');

  res.json(result.recordset);
};

const getCustomerById = async (req, res) => {
  const { id } = req.params;
  const pool = await getPool();

  const result = await pool.request()
    .input('id', sql.Int, id)
    .query('SELECT * FROM Customers WHERE id = @id');

  if (result.recordset.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' });
  }

  res.json(result.recordset[0]);
};

module.exports = { createCustomer, getAllCustomers, getCustomerById };