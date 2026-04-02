const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  email: String,
  password: String,
  role: { type: String, default: "user" },
  permitted: { type: Boolean, default: false }
});

module.exports = mongoose.model("User", UserSchema);