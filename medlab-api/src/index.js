require("dotenv").config();
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const app = require("./app.js");
const setupDb = require("./config/setupDb");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await setupDb();
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();