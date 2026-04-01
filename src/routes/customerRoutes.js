const express = require('express');
const router  = express.Router();
const { validate } = require('../middlewares/validateRequest');

const {
  createCustomer,
  getAllCustomers,
  getCustomerById,
} = require('../controllers/customerController');

router.post('/', validate(['name','email']), createCustomer);

router.get('/', getAllCustomers);

router.get('/:id', getCustomerById);

module.exports = router;