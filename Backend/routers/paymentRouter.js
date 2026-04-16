const express = require("express");
const { isAuthenticated } = require("../middlewares/isAuthenticated");
const { createPaymentIntent } = require("../controllers/paymentController");

const router = express.Router();

router.post("/payment/create-intent", isAuthenticated, createPaymentIntent);

module.exports = router;