const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");
const mongoose = require("mongoose");

/**
 * - Create a new transaction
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

async function createTransaction(req, res) {
  /**
   * 1. Validate request
   */
  const { fromAccount, toAccount, amount, idempotencyKey } = req.body;

  if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "FromAccount, toAccount, amount and idempotencyKey are required",
    });
  }

  const fromUserAccount = await accountModel.findOne({
    _id: fromAccount,
    user: req.user._id,
  });

  const toUserAccount = await accountModel.findOne({
    _id: toAccount,
  });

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
      return res.status(500).json({
        message: "Transaction processing failed, please retry",
      });
    }

    if (isTransactionAlreadyExists.status === "REVERSED") {
      return res.status(500).json({
        message: "Transaction was reversed, please retry",
      });
    }
  }

  /**
   * 3. Check account status
   */

  if (
    fromUserAccount.status !== "ACTIVE" ||
    toUserAccount.status !== "ACTIVE"
  ) {
    return res.status(400).json({
      message:
        "Both fromAccount and toAccount must be ACTIVE to process transaction",
    });
  }

  /**
   * 4. Derive sender balance from ledger
   */
  const balance = await fromUserAccount.getBalance();

  if (balance < amount) {
    return res.status(400).json({
      message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`,
    });
  }

  let transaction;
  try {
    /**
     * 5. Create transaction (PENDING)
     */
    const session = await mongoose.startSession();
    session.startTransaction();

    transaction = (
      await transactionModel.create(
        [
          {
            fromAccount,
            toAccount,
            amount,
            idempotencyKey,
            status: "PENDING",
          },
        ],
        { session },
      )
    )[0];

    const debitLedgerEntry = await ledgerModel.create(
      [
        {
          account: fromAccount,
          amount: amount,
          transaction: transaction._id,
          type: "DEBIT",
        },
      ],
      { session },
    );

    /*  await (() => {
      return new Promise((resolve) => setTimeout(resolve, 15 * 1000));
    })(); */

    const creditLedgerEntry = await ledgerModel.create(
      [
        {
          account: toAccount,
          amount: amount,
          transaction: transaction._id,
          type: "CREDIT",
        },
      ],
      { session },
    );

    await transactionModel.findOneAndUpdate(
      { _id: transaction._id },
      { status: "COMPLETED" },
      { session },
    );

    await session.commitTransaction();
    session.endSession();
  } catch (error) {
    return res.status(400).json({
      message:
        "Transaction is Pending due to some issue, please retry after sometime",
    });
  }
  /**
   * 10. Send email notification
   */
  await emailService.sendTransactionEmail(
    req.user.email,
    req.user.name,
    amount,
    toAccount,
  );

  return res.status(201).json({
    message: "Transaction completed successfully",
    transaction: transaction,
  });
}

async function createInitialFundsTransaction(req, res) {
  const { toAccount, amount, idempotencyKey } = req.body;

  if (!toAccount || !amount || !idempotencyKey) {
    return res.status(400).json({
      message: "toAccount, amount and idempotencyKey are required",
    });
  }

  const toUserAccount = await accountModel.findOne({
    _id: toAccount,
  });

  if (!toUserAccount) {
    return res.status(400).json({
      message: "Invalid toAccount",
    });
  }

  const fromUserAccount = await accountModel.findOne({
    user: req.user._id,
  });

  if (!fromUserAccount) {
    return res.status(400).json({
      message: "System user account not found",
    });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  const transaction = new transactionModel({
    fromAccount: fromUserAccount._id,
    toAccount,
    amount,
    idempotencyKey,
    status: "PENDING",
  });

  const debitLedgerEntry = await ledgerModel.create(
    [
      {
        account: fromUserAccount._id,
        amount: amount,
        transaction: transaction._id,
        type: "DEBIT",
      },
    ],
    { session },
  );

  const creditLedgerEntry = await ledgerModel.create(
    [
      {
        account: toAccount,
        amount: amount,
        transaction: transaction._id,
        type: "CREDIT",
      },
    ],
    { session },
  );

  transaction.status = "COMPLETED";
  await transaction.save({ session });

  await session.commitTransaction();
  session.endSession();

  return res.status(201).json({
    message: "Initial funds transaction completed successfully",
    transaction: transaction,
  });
}

async function getUserTransactionHistory(req, res) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000 || !Number.isSafeInteger(limit) || limit < 1) {
    return res.status(400).json({ message: "Page and limit must be positive integers" });
  }
  const safeLimit = Math.min(limit, 50);

  let ownedAccountIds;
  if (req.query.accountId) {
    if (!mongoose.isValidObjectId(req.query.accountId)) {
      return res.status(400).json({ message: "Invalid accountId" });
    }
    const account = await accountModel.findOne({
      _id: req.query.accountId,
      user: req.user._id,
    }).select("_id");
    if (!account) return res.status(404).json({ message: "Account not found" });
    ownedAccountIds = [account._id];
  } else {
    const accounts = await accountModel.find({ user: req.user._id }).select("_id");
    ownedAccountIds = accounts.map((account) => account._id);
  }

  const direction = String(req.query.direction || "all").toLowerCase();
  if (!["all", "sent", "received"].includes(direction)) {
    return res.status(400).json({ message: "Direction must be all, sent or received" });
  }

  const filters = [];
  if (direction === "sent") filters.push({ fromAccount: { $in: ownedAccountIds } });
  else if (direction === "received") filters.push({ toAccount: { $in: ownedAccountIds } });
  else filters.push({ $or: [
    { fromAccount: { $in: ownedAccountIds } },
    { toAccount: { $in: ownedAccountIds } },
  ] });

  const dateFilter = {};
  if (req.query.from) {
    const from = new Date(String(req.query.from));
    if (Number.isNaN(from.getTime())) return res.status(400).json({ message: "Invalid from date" });
    dateFilter.$gte = from;
  }
  if (req.query.to) {
    const to = new Date(String(req.query.to));
    if (Number.isNaN(to.getTime())) return res.status(400).json({ message: "Invalid to date" });
    dateFilter.$lte = to;
  }
  if (Object.keys(dateFilter).length) filters.push({ createdAt: dateFilter });

  if (req.query.status) {
    const status = String(req.query.status).toUpperCase();
    if (!["PENDING", "COMPLETED", "FAILED", "REVERSED"].includes(status)) {
      return res.status(400).json({ message: "Invalid transaction status" });
    }
    filters.push({ status });
  }

  const query = { $and: filters };
  const [total, transactions] = await Promise.all([
    transactionModel.countDocuments(query),
    transactionModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * safeLimit)
      .limit(safeLimit)
      .select("fromAccount toAccount amount status createdAt"),
  ]);

  const ownedIds = new Set(ownedAccountIds.map((id) => String(id)));
  const items = transactions.map((transaction) => {
    const sent = ownedIds.has(String(transaction.fromAccount));
    return {
      _id: transaction._id,
      amount: transaction.amount,
      status: transaction.status,
      createdAt: transaction.createdAt,
      direction: sent ? "sent" : "received",
      fromAccount: transaction.fromAccount,
      toAccount: transaction.toAccount,
      counterpartyAccount: sent ? transaction.toAccount : transaction.fromAccount,
    };
  });

  return res.status(200).json({
    transactions: items,
    pagination: {
      page,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  });
}

module.exports = {
  createTransaction,
  createInitialFundsTransaction,
  getUserTransactionHistory,
};
