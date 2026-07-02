const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '40mb' }));
app.use(express.urlencoded({ limit: '40mb', extended: true }));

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
