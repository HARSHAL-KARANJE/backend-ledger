const { Router } = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const transactionController = require("../controllers/transaction.controller");

const transactionRoutes = Router();

/**
 * - POST /api/transactions/
 * - Create a new transaction
 */
transactionRoutes.post(
  "/",
  authMiddleware.authMiddleware,
  transactionController.createTransaction
);

/**
 * - POST /api/transactions/system/initial-funds
 * - create initial fund transaction from system user
 */
transactionRoutes.post(
  "/system/initial-funds",
  authMiddleware.authSystemUserMiddle, // 🔥 better
  transactionController.createInitialFundsTransaction
);

/**
 * - GET /api/transactions/history
 * - get transaction history
 */
transactionRoutes.get(
  "/history",
  authMiddleware.authMiddleware,
  transactionController.getTransactionHistory
);

module.exports = transactionRoutes;