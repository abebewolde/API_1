const mongoose = require("mongoose");
require("dotenv").config();

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB Connected");

    const UserSchema = new mongoose.Schema({ email: String });
    const User = mongoose.model("User", UserSchema);

    const count = await User.countDocuments();
    console.log("Users in collection:", count);

    process.exit(0);
  })
  .catch(err => {
    console.error("MongoDB Connection Error:", err);
    process.exit(1);
  });