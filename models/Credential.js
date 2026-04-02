const mongoose = require("mongoose");

const credentialSchema = new mongoose.Schema({
  userEmail: { type: String, required: true },
  encryptedPassword: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Credential", credentialSchema);