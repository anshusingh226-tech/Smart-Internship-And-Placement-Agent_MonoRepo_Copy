const app = require("./app");
const pool = require("./config/db");

const PORT = 5000;

// Test database connection
pool.connect()
  .then(() => {
    console.log("PostgreSQL connected ✅");
  })
  .catch((err) => {
    console.error("PostgreSQL connection error ❌");
    console.error(err.message);
  });

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
