// server.js
const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const fs = require("fs");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors({ origin: "*" }));
app.use(express.static("public"));

// ================= DB CONNECTION =================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => {
    console.error("MongoDB Connection Error:", err);
    process.exit(1);
  });

// ================= MODELS =================
const UserSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  password: String,
  role: { type: String, default: "user" },
  permitted: { type: Boolean, default: false }
});

const ApiKeySchema = new mongoose.Schema({
  key: String,
  userEmail: String
});

const User = mongoose.models.User || mongoose.model("User", UserSchema);
const ApiKey = mongoose.models.ApiKey || mongoose.model("ApiKey", ApiKeySchema);

// ================= JWT =================
function createToken(user) {
  return jwt.sign(
    { email: user.email, role: user.role, _id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

// ================= MIDDLEWARE =================
function auth(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header) return res.status(401).json({ message: "No token" });

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

async function apiKeyAuth(req, res, next) {
  const key = req.headers["x-api-key"];
  if (!key) return res.status(401).json({ message: "API key missing" });

  const found = await ApiKey.findOne({ key });
  if (!found) return res.status(401).json({ message: "Invalid API key" });

  req.apiUser = found;
  next();
}

// ================= INIT ADMIN =================
(async () => {
  try {
    const admin = await User.findOne({ role: "admin" });
    if (!admin) {
      const hashed = await bcrypt.hash("admin123", 10);
      await User.create({
        email: "admin@abe.com",
        password: hashed,
        role: "admin",
        permitted: true
      });
      console.log("Admin created: admin@abe.com / admin123");
    }
  } catch (err) {
    console.error("Error creating admin:", err);
  }
})();

// ================= USER MANAGEMENT =================
app.post("/api/register", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Forbidden" });

  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Missing email/password" });

  const hashed = await bcrypt.hash(password, 10);
  try {
    await User.create({ email, password: hashed, permitted: true });
    res.json({ message: "User created" });
  } catch (err) {
    res.status(400).json({ message: "User exists or invalid data" });
  }
});

// ================= PATCH USER PERMISSION =================
app.patch("/api/users/:id/permit", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Forbidden" });

  const { permitted } = req.body;
  if (typeof permitted !== "boolean") return res.status(400).json({ message: "Missing permitted value" });

  try {
    await User.findByIdAndUpdate(req.params.id, { permitted });
    res.json({ message: "User permission updated" });
  } catch (err) {
    res.status(500).json({ message: "Error updating permission" });
  }
});

// ================= LOGIN =================
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(404).json({ message: "User not found" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ message: "Wrong password" });
  if (!user.permitted) return res.status(403).json({ message: "Not permitted" });

  const token = createToken(user);
  res.json({ email: user.email, role: user.role, token, _id: user._id });
});

// ================= ADMIN =================
app.get("/api/admin/users", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Forbidden" });
  const users = await User.find({ role: "user" }).select("-password");
  res.json(users);
});

// ================= API KEYS =================
app.post("/api/generate", auth, async (req, res) => {
  const key = crypto.randomBytes(24).toString("base64");
  await ApiKey.create({ key, userEmail: req.user.email });
  fs.appendFileSync("api-keys.txt", `${req.user.email} : ${key}\n`);
  res.json({ apiKey: key });
});

// ================= AES ENCRYPTION =================
const algorithm = "aes-256-cbc";
const salt = crypto.randomBytes(16);

function getDerivedKey() {
  return crypto.pbkdf2Sync(process.env.SECRET_KEY, salt, 100000, 32, "sha256");
}

function encrypt(text) {
  const key = getDerivedKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, encrypted]).toString("base64");
}

function decrypt(data) {
  const key = getDerivedKey();
  const buffer = Buffer.from(data, "base64");
  const iv = buffer.slice(0, 16);
  const encrypted = buffer.slice(16);
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString();
}

// ================= PROTECTED ENCRYPT/DECRYPT =================
app.post("/api/encrypt", apiKeyAuth, (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ message: "Missing text" });
  res.json({ encrypted: encrypt(text) });
});

app.post("/api/decrypt", apiKeyAuth, (req, res) => {
  try {
    const { encrypted } = req.body;
    if (!encrypted) return res.status(400).json({ message: "Missing encrypted data" });
    res.json({ decrypted: decrypt(encrypted) });
  } catch {
    res.status(400).json({ message: "Invalid data" });
  }
});

// ================= SERVER =================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));