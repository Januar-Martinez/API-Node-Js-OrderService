const express = require('express');
const { connectDB } = require('./config/database');
require('dotenv').config();

const customerRoutes = require('./routes/customerRoutes');
const productRoutes  = require('./routes/productRoutes');
const orderRoutes    = require('./routes/orderRoutes');

const app = express();

app.use(express.json());

app.use('/customers', customerRoutes);
app.use('/products',  productRoutes);
app.use('/orders',    orderRoutes);

app.get('/', (req, res) => {
  res.json({ message: '🚀 API OrderService funcionando correctamente' });
});

const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`🌐 Servidor corriendo en http://localhost:${PORT}`);
  });
};

startServer().catch((error) => {
  console.error('❌ Error al iniciar el servidor:', error.message);
  process.exit(1);
});