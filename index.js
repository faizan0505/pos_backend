require("dotenv").config();
global.crypto = require("crypto");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const { errorHandler } = require("./middlewares/error.middleware");

// Route imports
const authRoutes = require("./routes/auth_routes");
const userRoutes = require("./routes/user_routes");
const customerRoutes = require("./routes/customer_routes");
const vendorRoutes = require("./routes/vendor_routes");
const categoryRoutes = require("./routes/category_routes");
const { brandRouter, aisleRouter } = require("./routes/brand_aisle_routes");
const productRoutes = require("./routes/product_routes");
const variantRoutes = require("./routes/variant_routes");
const { poRouter, prRouter, disbursementRouter, vendorBalanceRouter } = require("./routes/purchase_routes");
const { invoiceRouter, paymentRouter } = require("./routes/invoice_routes");
const { adjustmentRouter, rmsRouter, dashboardRouter } = require("./routes/misc_routes");
const uploadRoutes = require("./routes/upload_routes");
const galleryRoutes = require("./routes/gallery_routes");

const app = express();

// ─── Security Middlewares ─────────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  })
);

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." },
});
app.use(limiter);

// ─── Body Parsers ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({ success: true, message: "POS Backend is running 🚀", timestamp: new Date() });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
const API = "/api/v1";

app.use(`${API}/auth`, authRoutes);
app.use(`${API}/users`, userRoutes);
app.use(`${API}/customers`, customerRoutes);
app.use(`${API}/vendors`, vendorRoutes);
app.use(`${API}/categories`, categoryRoutes);
app.use(`${API}/brands`, brandRouter);
app.use(`${API}/aisles`, aisleRouter);
app.use(`${API}/products`, productRoutes);
app.use(`${API}/variants`, variantRoutes);
app.use(`${API}/purchase-orders`, poRouter);
app.use(`${API}/purchase-receipts`, prRouter);
app.use(`${API}/disbursements`, disbursementRouter);
app.use(`${API}/vendor-balance`, vendorBalanceRouter);
app.use(`${API}/invoices`, invoiceRouter);
app.use(`${API}/payments`, paymentRouter);
app.use(`${API}/adjustments`, adjustmentRouter);
app.use(`${API}/returns`, rmsRouter);
app.use(`${API}/dashboard`, dashboardRouter);
app.use(`${API}/upload`, uploadRoutes);
app.use(`${API}/gallery`, galleryRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 8090;

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
  });
};

start();