const { getPool, sql } = require('../config/database');

const createOrder = async (req, res) => {
  const { customer_id, products } = req.body;

  if (!customer_id || !products || !Array.isArray(products) || products.length === 0) {
    return res.status(400).json({
      error: 'Se requiere customer_id y al menos un producto en el array products'
    });
  }

  const pool = await getPool();

  const customerCheck = await pool.request()
    .input('customer_id', sql.Int, customer_id)
    .query('SELECT id FROM Customers WHERE id = @customer_id');

  if (customerCheck.recordset.length === 0) {
    return res.status(404).json({ error: 'Cliente no encontrado' });
  }

  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  let orderTotal = 0;
  let createdOrderId;

  for (const item of products) {
    const { product_id, quantity } = item;

    if (!product_id || !quantity || quantity <= 0) {
      await transaction.rollback();
      return res.status(400).json({
        error: `Producto inválido: se requiere product_id y quantity mayor a 0`
      });
    }

    const productCheck = await new sql.Request(transaction)
      .input('product_id', sql.Int, product_id)
      .query('SELECT id, name, price, stock FROM Products WHERE id = @product_id');

    if (productCheck.recordset.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ error: `Producto con id ${product_id} no encontrado` });
    }

    const product = productCheck.recordset[0];

    if (product.stock < quantity) {
      await transaction.rollback();
      return res.status(400).json({
        error: `Stock insuficiente para "${product.name}". Disponible: ${product.stock}, solicitado: ${quantity}`
      });
    }

    orderTotal += product.price * quantity;
  }

  const orderResult = await new sql.Request(transaction)
    .input('customer_id', sql.Int, customer_id)
    .input('total', sql.Decimal(10, 2), orderTotal)
    .query(`
      INSERT INTO Orders (customer_id, total)
      OUTPUT INSERTED.*
      VALUES (@customer_id, @total)
    `);

  createdOrderId = orderResult.recordset[0].id;

  for (const item of products) {
    const { product_id, quantity } = item;

    const productData = await new sql.Request(transaction)
      .input('product_id', sql.Int, product_id)
      .query('SELECT price FROM Products WHERE id = @product_id');

    const price    = productData.recordset[0].price;
    const subtotal = price * quantity;

    await new sql.Request(transaction)
      .input('order_id',   sql.Int, createdOrderId)
      .input('product_id', sql.Int, product_id)
      .input('quantity',   sql.Int, quantity)
      .input('subtotal',   sql.Decimal(10, 2), subtotal)
      .query(`
        INSERT INTO OrderDetails (order_id, product_id, quantity, subtotal)
        VALUES (@order_id, @product_id, @quantity, @subtotal)
      `);

    await new sql.Request(transaction)
      .input('quantity',   sql.Int, quantity)
      .input('product_id', sql.Int, product_id)
      .query('UPDATE Products SET stock = stock - @quantity WHERE id = @product_id');
  }

  await transaction.commit();

  const finalOrder = await pool.request()
    .input('order_id', sql.Int, createdOrderId)
    .query(`
      SELECT
        o.id         AS order_id,
        o.total,
        o.created_at,
        c.name       AS customer_name,
        c.email      AS customer_email,
        od.product_id,
        p.name       AS product_name,
        od.quantity,
        od.subtotal
      FROM Orders o
      JOIN Customers   c  ON o.customer_id = c.id
      JOIN OrderDetails od ON od.order_id   = o.id
      JOIN Products     p  ON od.product_id  = p.id
      WHERE o.id = @order_id
    `);

  res.status(201).json({
    order_id:      createdOrderId,
    customer_name: finalOrder.recordset[0].customer_name,
    customer_email: finalOrder.recordset[0].customer_email,
    total:         orderTotal,
    created_at:    finalOrder.recordset[0].created_at,
    details:       finalOrder.recordset.map(row => ({
      product_id:   row.product_id,
      product_name: row.product_name,
      quantity:     row.quantity,
      subtotal:     row.subtotal,
    })),
  });
};

const getAllOrders = async (req, res) => {
  const pool = await getPool();

  const result = await pool.request()
    .query(`
      SELECT
        o.id,
        o.total,
        o.created_at,
        c.name  AS customer_name,
        c.email AS customer_email
      FROM Orders o
      JOIN Customers c ON o.customer_id = c.id
      ORDER BY o.created_at DESC
    `);

  res.json(result.recordset);
};

const getOrderById = async (req, res) => {
  const { id } = req.params;
  const pool   = await getPool();

  const result = await pool.request()
    .input('id', sql.Int, id)
    .query(`
      SELECT
        o.id         AS order_id,
        o.total,
        o.created_at,
        c.name       AS customer_name,
        c.email      AS customer_email,
        od.product_id,
        p.name       AS product_name,
        od.quantity,
        od.subtotal
      FROM Orders o
      JOIN Customers    c  ON o.customer_id = c.id
      JOIN OrderDetails od ON od.order_id   = o.id
      JOIN Products     p  ON od.product_id  = p.id
      WHERE o.id = @id
    `);

  if (result.recordset.length === 0) {
    return res.status(404).json({ error: 'Pedido no encontrado' });
  }

  const first = result.recordset[0];
  res.json({
    order_id:       first.order_id,
    customer_name:  first.customer_name,
    customer_email: first.customer_email,
    total:          first.total,
    created_at:     first.created_at,
    details: result.recordset.map(row => ({
      product_id:   row.product_id,
      product_name: row.product_name,
      quantity:     row.quantity,
      subtotal:     row.subtotal,
    })),
  });
};

const getStatistics = async (req, res) => {
  const pool = await getPool();

  const [topProducts, totalRevenue, ordersByCustomer] = await Promise.all([

    pool.request().query(`
      SELECT TOP 5
        p.id,
        p.name,
        SUM(od.quantity) AS total_sold
      FROM OrderDetails od
      JOIN Products p ON od.product_id = p.id
      GROUP BY p.id, p.name
      ORDER BY total_sold DESC
    `),

    pool.request().query(`
      SELECT SUM(total) AS total_revenue
      FROM Orders
    `),

    pool.request().query(`
      SELECT
        c.id,
        c.name,
        c.email,
        COUNT(o.id)   AS total_orders,
        SUM(o.total)  AS total_spent
      FROM Customers c
      LEFT JOIN Orders o ON o.customer_id = c.id
      GROUP BY c.id, c.name, c.email
      ORDER BY total_orders DESC
    `),
  ]);

  res.json({
    top_products:       topProducts.recordset,
    total_revenue:      totalRevenue.recordset[0].total_revenue || 0,
    orders_by_customer: ordersByCustomer.recordset,
  });
};

module.exports = { createOrder, getAllOrders, getOrderById, getStatistics };