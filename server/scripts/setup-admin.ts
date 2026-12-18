import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { hashPasswordScrypt } from "../auth.js";
import type { AdminAccountRecord, AdminRole } from "../types.js";

function parseArgs(): Record<string, string> {
  const args = process.argv.slice(2);
  const out: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const k = args[i];
    if (k.startsWith("--")) {
      const key = k.slice(2);
      const val = args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : "true";
      out[key] = val;
    }
  }
  return out;
}

async function main() {
  const args = parseArgs();
  const rl = readline.createInterface({ input, output });

  try {
    const email = (args.email || (await rl.question("Pre-authorized Admin Email: "))).trim();
    const name = (args.name || (await rl.question("Admin Display Name: "))).trim() || "RBU Admin";
    const roleInput = (
      args.role || (await rl.question("Role (super_admin | content_editor | moderator) [super_admin]: "))
    ).trim() || "super_admin";

    if (!["super_admin", "content_editor", "moderator"].includes(roleInput)) {
      throw new Error("Invalid role. Must be super_admin, content_editor, or moderator.");
    }

    const password = args.password || (await rl.question("Admin Password (min 10 chars): "));
    if (password.length < 10) {
      throw new Error("Password must be at least 10 characters long.");
    }

    const adminsFile = path.join(process.cwd(), "server", "data", "admins.json");
    fs.mkdirSync(path.dirname(adminsFile), { recursive: true });

    let existing: AdminAccountRecord[] = [];
    if (fs.existsSync(adminsFile)) {
      existing = JSON.parse(fs.readFileSync(adminsFile, "utf-8")) as AdminAccountRecord[];
    }

    const nextRecord: AdminAccountRecord = {
      email,
      name,
      role: roleInput as AdminRole,
      passwordHash: hashPasswordScrypt(password),
    };

    const idx = existing.findIndex((a) => a.email.toLowerCase() === email.toLowerCase());
    if (idx >= 0) existing[idx] = nextRecord;
    else existing.push(nextRecord);

    fs.writeFileSync(adminsFile, JSON.stringify(existing, null, 2), "utf-8");

    // Ensure .env exists with a strong SESSION_SECRET (never committed to git)
    const envPath = path.join(process.cwd(), ".env");
    if (!fs.existsSync(envPath)) {
      const secret = crypto.randomBytes(32).toString("hex");
      const content = [
        "PORT=4173",
        "NODE_ENV=development",
        "FRONTEND_ORIGIN=http://localhost:5173",
        `SESSION_SECRET=${secret}`,
        "AUTH_PROVIDER=local",
        "STORAGE_PROVIDER=local",
        "MEDIA_PROVIDER=local",
      ].join("\n");
      fs.writeFileSync(envPath, `${content}\n`, "utf-8");
    }

    console.log(`\nSaved pre-authorized admin '${email}' (${roleInput}) to server/data/admins.json.`);
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error("Setup failed:", err.message);
  process.exit(1);
});
