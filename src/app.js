// Import required modules
const express = require("express") // Express framework
const cookieParser = require("cookie-parser") // To parse cookies from request

// Import route files (modular routing)
const authRouter = require("./routes/auth.routes")        // Auth routes (login/register)
const accountRouter = require("./routes/account.routes")  // Account routes
const transactionRoutes = require("./routes/transaction.routes") // Transaction routes

// Create express app instance
const app = express()

// ------------------ MIDDLEWARES ------------------

// Parses cookies attached to the client request
app.use(cookieParser())

// Parses incoming JSON requests (req.body)
app.use(express.json())

// ------------------ ROUTES ------------------

// All auth-related APIs will start with /api/auth
// Example: POST /api/auth/login
app.use("/api/auth", authRouter)

// All account-related APIs will start with /api/accounts
// Example: POST /api/accounts/
app.use("/api/accounts", accountRouter)

// All transaction-related APIs will start with /api/transactions
// Example: POST /api/transactions/
app.use("/api/transactions", transactionRoutes)

// ------------------ EXPORT ------------------

// Export app so it can be used in server.js (where server actually runs)
module.exports = app