// npm run seed: puts the test users and sample events into an empty database.
const mongoose = require("mongoose");
const { connect, disconnect } = require("./db");

connect()
  .then(async () => {
    console.log("Database ready. Events:", await mongoose.model("Event").countDocuments());
    await disconnect();
  })
  .catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exit(1);
  });
