require("dotenv").config();

const app = require("./app");
const db = require("./config/db");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Check MySQL connection
    await db.query("SELECT 1");

    console.log("MySQL Database Connected Successfully");

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("MVN College Backend Started");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Swagger: http://localhost:${PORT}/api-docs`);
      console.log("--------------------------------");
    });

  } catch (error) {
    console.error("Database Connection Failed:", error.message);
    process.exit(1);
  }
};

startServer();