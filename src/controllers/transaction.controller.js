const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");
const mongoose = require("mongoose");

/**
 * Create a new transaction
 * THE 10-STEP TRANSFER FLOW:
 * 1. Validate request
 * 2. Validate idempotency key
 * 3. Check account status
 * 4. Derive sender balance from ledger
 * 5. Create transaction (PENDING)
 * 6. Create DEBIT ledger entry
 * 7. Create CREDIT ledger entry
 * 8. Mark transaction COMPLETED
 * 9. Commit MongoDB session
 * 10. Send email notification
 */

// below is the controller created for the create transaction covering all abobve steps 
async function createTransaction(req, res) {

  const session = await mongoose.startSession();

  try {

    /**
     * 1. Validate request
     */
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
      return res.status(400).json({
        message: "fromAccount, toAccount, amount and idempotencyKey are required",
      });
    }

    const fromUserAccount = await accountModel.findById(fromAccount);
    const toUserAccount = await accountModel.findById(toAccount);

    if (!fromUserAccount || !toUserAccount) {
      return res.status(400).json({
        message: "Invalid fromAccount or toAccount",
      });
    }

    /**
     * 2. Validate idempotency key
     */
    const isTransactionAlreadyExists = await transactionModel.findOne({
      idempotencyKey: idempotencyKey,
    });

    if (isTransactionAlreadyExists) {

      if (isTransactionAlreadyExists.status === "COMPLETED") {
        return res.status(200).json({
          message: "Transaction already processed",
          transaction: isTransactionAlreadyExists,
        });
      }

      if (isTransactionAlreadyExists.status === "PENDING") {
        return res.status(200).json({
          message: "Transaction is still processing",
        });
      }

      if (isTransactionAlreadyExists.status === "FAILED") {
        return res.status(400).json({
          message: "Transaction processing failed, please retry",
        });
      }

      if (isTransactionAlreadyExists.status === "REVERSED") {
        return res.status(400).json({
          message: "Transaction was reversed, please retry",
        });
      }

      // आगे का logic (ledger, balance, session) यहाँ आएगा
    }

    /**
     * 3. check account status
     */
    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
      return res.status(400).json({
        message: "Both from and to account must be active for the transaction"
      });
    }

    /**
     * 4. Derive sender balance from ledger (do acc have sufficient balance)
     */
    const balance = await fromUserAccount.getBalance();

    if (balance < amount) {
      return res.status(400).json({
        message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`
      });
    }

    /**
     * 5. create transaction (which first was pending due to above all condition checking)
     */
    session.startTransaction();

    const [transaction] = await transactionModel.create([{
      fromAccount,
      toAccount,
      amount,
      idempotencyKey,
      status: "PENDING"
    }], { session });

    /**
     * 6. create DEBIT ledger entry
     */
    await ledgerModel.create([{
      account: fromAccount,
      amount: amount,
      transaction: transaction._id,
      type: "DEBIT"
    }], { session });

    /**
     * 7. create CREDIT ledger entry
     */
    await ledgerModel.create([{
      account: toAccount,
      amount: amount,
      transaction: transaction._id,
      type: "CREDIT"
    }], { session });

    /**
     * 8. Mark transaction COMPLETED
     */
    transaction.status = "COMPLETED";
    await transaction.save({ session });

    /**
     * 9. Commit MongoDB session
     */
    await session.commitTransaction();

    /**
     * 10. Send email notification
     */
    try {
      await emailService.sendTransactionEmail(
        req.user.email,
        req.user.name,
        amount,
        toAccount
      );
    } catch (err) {
      console.log("Email failed:", err.message);
    }

    return res.status(201).json({
      message: "Transaction completed successfully",
      transaction: transaction
    });

  } catch (err) {

    await session.abortTransaction();

    return res.status(500).json({
      error: err.message
    });

  } finally {
    session.endSession();
  }
}


/**
 * Initial funding transaction (system → user)
 */
async function createInitialFundsTransaction(req, res) {

  const session = await mongoose.startSession();

  try {

    const { toAccount, amount, idempotencyKey } = req.body;

    if (!toAccount || !amount || !idempotencyKey) {
      return res.status(400).json({
        message: "toAccount, amount and the idempotencyKey are required"
      });
    }

    const toUserAccount = await accountModel.findById(toAccount);

    if (!toUserAccount) {
      return res.status(400).json({
        message: "Invalid toAccount"
      });
    }

    const fromUserAccount = await accountModel.findOne({
      systemUser: true,
      user: req.user._id
    });

    if (!fromUserAccount) {
      return res.status(400).json({
        message: "system user account not found"
      });
    }

    // idempotency check
    const existing = await transactionModel.findOne({ idempotencyKey });

    if (existing) {
      return res.status(200).json({
        message: "Transaction already processed",
        transaction: existing
      });
    }

    session.startTransaction();

    const [transaction] = await transactionModel.create([{
      fromAccount: fromUserAccount._id,
      toAccount,
      amount,
      idempotencyKey,
      status: "PENDING"
    }], { session });

    await ledgerModel.create([{
      account: fromUserAccount._id,
      amount: amount,
      transaction: transaction._id,
      type: "DEBIT"
    }], { session });

    await ledgerModel.create([{
      account: toAccount,
      amount: amount,
      transaction: transaction._id,
      type: "CREDIT"
    }], { session });

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();

    return res.status(201).json({
      message: "Initial funds transaction completed successfully",
      transaction: transaction
    });

  } catch (err) {

    await session.abortTransaction();

    return res.status(500).json({
      error: err.message
    });

  } finally {
    session.endSession();
  }
}


/**
 * GET Transaction History (user)
 */
async function getTransactionHistory(req, res) {
  try {

    // get user account first
    const account = await accountModel.findOne({ user: req.user._id })

    if (!account) {
      return res.status(404).json({
        message: "Account not found"
      })
    }

    const transactions = await transactionModel.find({
      $or: [
        { fromAccount: account._id },
        { toAccount: account._id }
      ]
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Transaction history fetched",
      transactions
    });

  } catch (err) {
    return res.status(500).json({
      error: err.message
    });
  }
}


module.exports = {
  createTransaction,
  createInitialFundsTransaction,
  getTransactionHistory
};