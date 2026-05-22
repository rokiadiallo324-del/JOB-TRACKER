// src/app.js
require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("../swagger");

const db = require("./models/db");
const { createAuthService } = require("./services/authService");
const { createJobService } = require("./services/jobService");
const { createAuthController } = require("./controllers/authController");
const { createJobController } = require("./controllers/jobController");
const { createAuthRouter } = require("./routes/authRoutes");
const { createJobRouter } = require("./routes/jobRoutes");
const { createAuthMiddleware } = require("./middleware/authMiddleware");

const app = express();
const frontendDir = path.join(__dirname, "../../Frontend");

// ---- Middleware ------------------------------------------
app.use(cors());
app.use(express.json());

// ---- Frontend (static) -----------------------------------
app.use(express.static(frontendDir));

// ---- Swagger UI ------------------------------------------
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ---- Dependency injection --------------------------------
const authService = createAuthService(db);
const jobService = createJobService(db);
const authController = createAuthController(authService);
const jobController = createJobController(jobService);
const requireAuth = createAuthMiddleware(authService);
const authRouter = createAuthRouter(authController, requireAuth);
const jobRouter = createJobRouter(jobController);

// ---- API routes ------------------------------------------
app.use("/api/auth", authRouter);
app.use("/api", requireAuth, jobRouter);

// ---- Health check ----------------------------------------
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// ---- SPA fallback ----------------------------------------
app.get("/", (_req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});

// ---- 404 handler -----------------------------------------
app.use((req, res) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({ errors: ["Route not found."] });
  }
  res.status(404).sendFile(path.join(frontendDir, "index.html"));
});

// ---- Global error handler --------------------------------
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ errors: ["Internal server error."] });
});

// ---- Start -----------------------------------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅  Job Tracker API running on http://localhost:${PORT}`);
  console.log(`📄  Swagger docs:      http://localhost:${PORT}/api-docs`);
});

module.exports = app; // exported for testing
