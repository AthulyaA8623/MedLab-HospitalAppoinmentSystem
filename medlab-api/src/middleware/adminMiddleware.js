const jwt = require("jsonwebtoken");

const adminMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided, authorization denied" });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");
    const adminEmail = process.env.ADMIN_EMAIL;
    if (!adminEmail || decoded.email !== adminEmail) {
      return res.status(403).json({ message: "Access denied, admin privilege required" });
    }
    req.user = {
      id: decoded.id,
      email: decoded.email,
      isAdmin: true,
    };
    next();
  } catch (error) {
    console.error("Admin verification failed:", error.message);
    return res.status(401).json({ message: "Token is not valid" });
  }
};

module.exports = adminMiddleware;
