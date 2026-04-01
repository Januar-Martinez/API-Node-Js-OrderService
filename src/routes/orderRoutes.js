const express = require('express');
const router  = express.Router();

const {
  createOrder,
  getAllOrders,
  getOrderById,
  getStatistics,
} = require('../controllers/orderController');

router.get('/statistics', getStatistics);

router.post('/', createOrder);

router.get('/', getAllOrders);

router.get('/:id', getOrderById);

module.exports = router;