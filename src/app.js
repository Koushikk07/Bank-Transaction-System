const express = require("express");
const cookieParser = require("cookie-parser");

const app = express();
const allowedOrigins = new Set([
  "http://localhost:5173",
  ...(process.env.FRONTEND_URL || "").split(",").map((origin) => origin.trim()).filter(Boolean),
]);

// The separately hosted frontend authenticates with Bearer tokens, so cookies
// are not needed for cross-origin API calls.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
  if (req.method === "OPTIONS") return res.sendStatus(origin && !allowedOrigins.has(origin) ? 403 : 204);
  next();
});
app.use(express.json({ limit: "400kb" })); // Avatar data URLs are size-limited in the profile controller.
app.use(cookieParser());

/**
 * - Routes required
 */
const authRouter = require("./routes/auth.routes");
const accountRouter = require("./routes/account.routes");
const transactionRouter = require("./routes/transaction.routes");
const profileRouter = require("./routes/profile.routes");

/**
 * - Use Routes
 */
app.get("/", (req, res) => {
  res.json({
    message: "Backend Ledger API is running",
    docs: "See GitHub README",
  });
});
app.use("/api/auth", authRouter);
app.use("/api/accounts", accountRouter);
app.use("/api/transactions", transactionRouter);
app.use("/api/profile", profileRouter);
module.exports = app;
