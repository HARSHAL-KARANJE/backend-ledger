const express = require("express")
const authMiddleware = require("../middleware/auth.middleware")
const accountController = require("../controllers/account.controller")

const router = express.Router()

// create a api for accounting section
/**
 * - POST /api/accounts/
 * - create a new account
 * - protected routes (token verify)
 */

router.post(
  "/",
  authMiddleware.authMiddleware,
  accountController.createAccountController
)

module.exports = router