/**
 * Gives an existing user a new password, without touching their roles:
 *   pnpm user:reset-password you@example.com
 * The password is asked for (hidden). Without a terminal, pass it as NEW_PASSWORD.
 */
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

/** Reads one line from the terminal without echoing it. */
async function askHidden(question: string) {
  process.stdout.write(question);
  const muted = new Writable({ write: (_chunk, _encoding, done) => done() });
  const rl = createInterface({ input: process.stdin, output: muted, terminal: true });
  rl.on("SIGINT", () => process.exit(130));
  const answer = await rl.question("");
  rl.close();
  process.stdout.write("\n");
  return answer;
}

async function main() {
  const email = z.email().safeParse(process.argv[2]);
  if (!email.success) throw new Error("Usage: pnpm user:reset-password <email>");

  const user = await prisma.user.findUnique({ where: { email: email.data }, select: { id: true } });
  if (!user) throw new Error(`No user with email ${email.data}`);

  let password = process.env.NEW_PASSWORD;
  if (password === undefined) {
    if (!process.stdin.isTTY) throw new Error("No terminal to ask for the password: set NEW_PASSWORD");
    password = await askHidden("New password (8-72 characters): ");
    if ((await askHidden("Repeat the password: ")) !== password) throw new Error("The passwords do not match");
  }
  if (!z.string().min(8).max(72).safeParse(password).success) throw new Error("The password must be 8-72 characters");

  await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(password, 10) } });
  console.log(`Password of ${email.data} has been reset.`);
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
