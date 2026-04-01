const { getPool, sql } = require('../config/database');

const createProduct = async (req, res) => {
  const { name, price, stock } = req.body;

  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'Los campos name, price y stock son obligatorios' });
  }

  if (price < 0) {
    return res.status(400).json({ error: 'El precio no puede ser negativo' });
  }

  if (stock < 0) {
    return res.status(400).json({ error: 'El stock no puede ser negativo' });
  }

  const pool = await getPool();

  const result = await pool.request()
    .input('name',  sql.NVarChar, name)
    .input('price', sql.Decimal(10, 2), price)
    .input('stock', sql.Int, stock)
    .query(`
      INSERT INTO Products (name, price, stock)
      OUTPUT INSERTED.*
      VALUES (@name, @price, @stock)
    `);

  res.status(201).json(result.recordset[0]);
};

const getAllProducts = async (req, res) => {
  const pool = await getPool();

  const result = await pool.request()
    .query('SELECT * FROM Products ORDER BY name');

  res.json(result.recordset);
};

const getProductById = async (req, res) => {
  const { id } = req.params;
  const pool = await getPool();

  const result = await pool.request()
    .input('id', sql.Int, id)
    .query('SELECT * FROM Products WHERE id = @id');

  if (result.recordset.length === 0) {
    return res.status(404).json({ error: 'Producto no encontrado' });
  }

  res.json(result.recordset[0]);
};

const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, price, stock } = req.body;

  if (!name || price === undefined || stock === undefined) {
    return res.status(400).json({ error: 'Los campos name, price y stock son obligatorios' });
  }

  if (price < 0 || stock < 0) {
    return res.status(400).json({ error: 'El precio y stock no pueden ser negativos' });
  }

  const pool = await getPool();

  const existing = await pool.request()
    .input('id', sql.Int, id)
    .query('SELECT id FROM Products WHERE id = @id');

  if (existing.recordset.length === 0) {
    return res.status(404).json({ error: 'Producto no encontrado' });
  }

  const result = await pool.request()
    .input('id',    sql.Int, id)
    .input('name',  sql.NVarChar, name)
    .input('price', sql.Decimal(10, 2), price)
    .input('stock', sql.Int, stock)
    .query(`
      UPDATE Products
      SET name = @name, price = @price, stock = @stock
      OUTPUT INSERTED.*
      WHERE id = @id
    `);

  res.json(result.recordset[0]);
};

const deleteProduct = async (req, res) => {
  const { id } = req.params;
  const pool = await getPool();

  const existing = await pool.request()
    .input('id', sql.Int, id)
    .query('SELECT id FROM Products WHERE id = @id');

  if (existing.recordset.length === 0) {
    return res.status(404).json({ error: 'Producto no encontrado' });
  }

  const hasOrders = await pool.request()
    .input('id', sql.Int, id)
    .query('SELECT id FROM OrderDetails WHERE product_id = @id');

  if (hasOrders.recordset.length > 0) {
    return res.status(409).json({ error: 'No se puede eliminar: el producto tiene pedidos asociados' });
  }

  await pool.request()
    .input('id', sql.Int, id)
    .query('DELETE FROM Products WHERE id = @id');

  res.json({ message: 'Producto eliminado correctamente' });
};

module.exports = { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct };