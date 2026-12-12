const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    fromAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "account",
      required: [true, "Transaction must be associated with a from account"],
      index: true,
    },
    toAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "account",
      required: [true, "Transaction must be associated with a to account"],
      index: true,
    },
    category: {
      type: String,
      enum: ["FOOD", "BILLS", "SHOPPING", "TRANSPORT", "HEALTH", "EDUCATION", "HOUSING", "ENTERTAINMENT", "TRANSFER", "OTHER", "INITIAL_FUNDING"],
      default: "TRANSFER",
      uppercase: true,
      trim: true,
      index: true,
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [120, "Reason must be 120 characters or fewer"],
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
        message: "Status can be either PENDING, COMPLETED , FAILED or REVERSED",
      },
      default: "PENDING",
    },
    amount: {
      type: Number,
      required: [true, "Amount is required for creating a transaction"],
      min: [0, "Transaction amount cannot be negative"],
    },
    idempotencyKey: {
      type: String,
      required: [
        true,
        "Idempotency Key is required for creating a transaction",
      ],
      index: true,
      unique: true,
    },
  },
  {
    timestamps: true,
  },
);

transactionSchema.index({ fromAccount: 1, createdAt: -1 });
transactionSchema.index({ toAccount: 1, createdAt: -1 });

const transactionModel = mongoose.model("transaction", transactionSchema);

module.exports = transactionModel;
