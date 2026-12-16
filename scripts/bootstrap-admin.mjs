// Registers one WAJIBU administrator from BOOTSTRAP_ADMIN_EMAIL, if that address has no account yet.
//
// The account is created with a random password that nobody knows: its owner chooses their own through
// "Forgot password", which proves they can read that inbox. An existing account is never changed.
// Run by scripts/db.mjs on production builds. Remove the variable once the account exists.
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const email = (process.env.BOOTSTRAP_ADMIN_EMAIL ?? "").trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.log("Bootstrap admin: no valid address set, nothing to do.");
  process.exit(0);
}

const db = new PrismaClient();
try {
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    console.log("Bootstrap admin: the account already exists, nothing changed.");
  } else {
    const user = await db.user.create({
      data: {
        email,
        name: process.env.BOOTSTRAP_ADMIN_NAME || "Administrator",
        role: "ADMIN",
        passwordHash: await bcrypt.hash(randomBytes(32).toString("base64"), 12),
        mustChangePassword: false,
      },
    });
    await db.auditLog.create({ data: { actorId: null, action: "admin.bootstrap", detail: user.id } });
    console.log("Bootstrap admin: account created.");
  }
} finally {
  await db.$disconnect();
}
