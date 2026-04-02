const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const chalk = require("chalk");
const readline = require("readline");

// =======================
// LOGO
// =======================
const logo =
chalk.magenta(" █████╗ ██████╗ ███████╗\n") +
chalk.magenta("██╔══██╗██╔═══██╗██╔════╝\n") +
chalk.yellow("███████║██████╔╝█████╗   \n") +
chalk.yellow("██╔══██║██╔═══██╗██╔══╝   \n") +
chalk.cyan("██║  ██║██║   ██║███████╗\n") +
chalk.cyan("╚═╝  ╚═╝╚═╝   ╚═╝╚══════╝\n") +
chalk.green("        A B E API TOOL\n");

// =======================
// CONFIG
// =======================
const algorithm = "aes-256-cbc";
const masterKey = crypto.createHash("sha256").update("YourMasterKey").digest();

// =======================
// FUNCTIONS
// =======================
function generateAPIKey(length = 16) {
  return crypto.randomBytes(length).toString("hex");
}

function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, masterKey, iv);

  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");

  return iv.toString("hex") + ":" + encrypted;
}

function decrypt(encryptedText) {
  const parts = encryptedText.split(":");
  const iv = Buffer.from(parts.shift(), "hex");
  const encrypted = parts.join(":");

  const decipher = crypto.createDecipheriv(algorithm, masterKey, iv);

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

// =======================
// CLI
// =======================
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// =======================
// MENU
// =======================
function menu() {
  console.log(chalk.magenta("\n========================"));
  console.log(chalk.green("        ABE TOOL MENU"));
  console.log(chalk.magenta("========================"));
  console.log("1. Generate API Key");
  console.log("2. Encrypt Key");
  console.log("3. Decrypt Key");
  console.log("4. Exit");

  rl.question(chalk.yellow("\nChoose option: "), (answer) => {

    // =======================
    // 1. GENERATE KEY (ONLY WHEN USER WANTS)
    // =======================
    if (answer === "1") {
      const key = generateAPIKey();

      const savePath = path.join(__dirname, "APIKey.txt");
      fs.writeFileSync(savePath, key);

      console.log(chalk.green("\n✅ API KEY GENERATED:"), chalk.white(key));
      console.log(chalk.cyan("💾 Saved to:"), savePath);

      menu();
    }

    // =======================
    // 2. ENCRYPT
    // =======================
    else if (answer === "2") {
      rl.question("Enter text to encrypt: ", (text) => {
        const enc = encrypt(text);

        const savePath = path.join(__dirname, "EncryptedAPIKey.txt");
        fs.writeFileSync(savePath, enc);

        console.log(chalk.yellow("\n🔐 Encrypted:"), chalk.white(enc));
        console.log(chalk.cyan("💾 Saved to:"), savePath);

        menu();
      });
    }

    // =======================
    // 3. DECRYPT
    // =======================
    else if (answer === "3") {
      rl.question("Enter encrypted text (or press Enter for file): ", (text) => {
        try {
          let data = text;

          if (!data) {
            const filePath = path.join(__dirname, "EncryptedAPIKey.txt");
            data = fs.readFileSync(filePath, "utf8");
          }

          const dec = decrypt(data);
          console.log(chalk.blue("\n🔓 Decrypted:"), chalk.white(dec));
        } catch (e) {
          console.log(chalk.red("❌ Invalid data or file not found!"));
        }

        menu();
      });
    }

    // =======================
    // EXIT
    // =======================
    else if (answer === "4") {
      console.log(chalk.green("\n👋 Goodbye!"));
      rl.close();
    }

    else {
      console.log(chalk.red("❌ Invalid option!"));
      menu();
    }
  });
}

// =======================
// START
// =======================
console.clear();
console.log(logo);
menu();