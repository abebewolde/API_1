require("dotenv").config();
const mongoose = require("mongoose");

console.log("Connecting to:", process.env.MONGO_URI);

mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 5000
})
.then(() => {
  console.log("✅ MongoDB CONNECTED SUCCESSFULLY");
  process.exit();
})
.catch(err => {
  console.log("❌ CONNECTION ERROR:");
  console.log(err.message);
  process.exit();
});