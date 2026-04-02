const mongoose = require("mongoose");

const ApiKeySchema = new mongoose.Schema({
  key: String,
  userEmail: String
});

module.exports = mongoose.model("ApiKey", ApiKeySchema);