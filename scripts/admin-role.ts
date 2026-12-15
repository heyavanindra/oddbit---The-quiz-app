import { eq, sql } from "drizzle-orm";
import { db } from "../src/db";
import { user } from "../src/db/auth-schema";

async function main() {
  const action = process.argv[2];
  const email = process.argv[3]?.trim();

  if ((action !== "grant" && action !== "revoke") || !email) {
    console.error("Usage: bun scripts/admin-role.ts <grant|revoke> <email>");
    process.exit(1);
  }

  const [target] = await db
    .select({
      id: user.id,
      email: user.email,
      role: user.role,
    })
    .from(user)
    .where(sql`lower(${user.email}) = ${email.toLowerCase()}`)
    .limit(1);

  if (!target) {
    console.error(
      `User not found: ${email}. Sign in with Google once first.`
    );
    process.exit(1);
  }

  if (action === "grant") {
    if (target.role === "admin") {
      console.log(`${target.email} is already an admin.`);
      process.exit(0);
    }

    await db.update(user).set({ role: "admin" }).where(eq(user.id, target.id));

    console.log(`Granted admin role to ${target.email}.`);
    process.exit(0);
  }

  if (target.role !== "admin") {
    console.log(`${target.email} is not an admin.`);
    process.exit(0);
  }

  const [adminCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(user)
    .where(eq(user.role, "admin"));

  if ((adminCount?.count ?? 0) <= 1) {
    console.error("Cannot revoke the last remaining admin.");
    process.exit(1);
  }

  await db.update(user).set({ role: "user" }).where(eq(user.id, target.id));

  console.log(`Revoked admin role from ${target.email}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
