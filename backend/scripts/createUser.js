/**
 * Create a system user from the terminal (use it to create the first admin).
 *
 *   npm run create-user
 *   npm run create-user -- --name "Admin" --email admin@watan.af --password secret123 --role admin
 */
import readline from "readline";
import bcrypt from "bcryptjs";
import { sequelize, User, ROLES } from "../models/index.js";

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(" ")
    .split("--")
    .filter(Boolean)
    .map((s) => {
      const [k, ...v] = s.trim().split(" ");
      return [k, v.join(" ").replace(/^"|"$/g, "")];
    })
);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

try {
  await sequelize.authenticate();
  await sequelize.sync();

  const fullname = args.name || (await ask("Full name: "));
  const email = (args.email || (await ask("Email: "))).trim().toLowerCase();
  const password = args.password || (await ask("Password (min 6): "));
  const role = args.role || (await ask(`Role (${ROLES.join("/")}) [admin]: `)) || "admin";

  if (!ROLES.includes(role)) throw new Error(`Role must be one of: ${ROLES.join(", ")}`);
  if (password.length < 6) throw new Error("Password must be at least 6 characters");
  if (await User.findOne({ where: { email } })) throw new Error("A user with this email already exists");

  const user = await User.create({ fullname, email, role, password: await bcrypt.hash(password, 10) });
  console.log(`\n✅ User created: ${user.fullname} <${user.email}> (${user.role})`);
} catch (err) {
  console.error("❌", err.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await sequelize.close();
}
