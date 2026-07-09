const express = require("express");
const morgan = require("morgan");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const { Writable } = require("stream");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '40mb' }));
app.use(express.urlencoded({ limit: '40mb', extended: true }));

// Ensure logs directory exists (project root)
const logDir = path.join(process.cwd(), "logs");
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}
// Deduplication: track last seen timestamp per "METHOD URL" key
const recentRequests = new Map();
const isDuplicate = (req) => {
  const key = `${req.method} ${req.originalUrl}`;
  const now = Date.now();
  const last = recentRequests.get(key) || 0;
  if (now - last < 2000) return true; // same request within 2 s → duplicate
  recentRequests.set(key, now);
  return false;
};

// Create log file write stream
const accessLogStream = fs.createWriteStream(
  path.join(logDir, "api.log"),
  { flags: "a" }
);

// Tee stream – writes to BOTH process.stdout (console) and the log file
const teeStream = new Writable({
  write(chunk, encoding, callback) {
    process.stdout.write(chunk); // → console
    accessLogStream.write(chunk); // → api.log
    callback();
  },
});

// Single Morgan instance: logs to tee (console + file), skips duplicates
app.use(morgan("dev", { stream: teeStream, skip: isDuplicate }));

// Serve static files from medlab-ui uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../../medlab-ui/uploads')));

// Routes
const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const hospitalPolicyRoutes = require("./routes/hospitalPolicyRoutes");


app.use("/auth", authRoutes);
app.use("/doctors", doctorRoutes);
app.use("/appointments", appointmentRoutes);
app.use("/users", userRoutes);
app.use("/admin", adminRoutes);
app.use("/hospital-policies", hospitalPolicyRoutes);


app.get("/health", (req, res) => {
    console.log("Health check hit!");
    res.json({ status: "OK", apiUrl: process.env.API_URL });
});

// Error handling middleware - ensure JSON response
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: "Internal Server Error", error: err.message });
});


module.exports = app;
