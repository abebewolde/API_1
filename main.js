const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
require("dotenv").config();

// User schema
const UserSchema = new mongoose.Schema({
  email: String,
  password: String,
  role: { type: String, default: "user" },
  permitted: { type: Boolean, default: false }
});
const User = mongoose.model("User", UserSchema);

(async () => {
  // Connect to MongoDB
  await mongoose.connect(process.env.MONGO_URI);
  
  // Check if admin exists
  const admin = await User.findOne({ email: "admin@abe.com" });
  if(admin){
    // If exists, make sure permitted=true
    await User.updateOne({ email: "admin@abe.com" }, { permitted: true });
    console.log("✅ Admin permission fixed");
  } else {
    // If not exists, create admin with correct password
    const hashed = await bcrypt.hash("admin123", 10);
    await User.create({
      email: "admin@abe.com",
      password: hashed,
      role: "admin",
      permitted: true
    });
    console.log("✅ Admin created");
  }

  mongoose.connection.close();
})();