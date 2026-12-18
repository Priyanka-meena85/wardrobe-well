/**
 * Creates (or promotes) the first super admin.
 *   npm run admin:create -- you@example.com "Your Name"
 * The password is read from the ADMIN_PASSWORD env var, never from argv, so it
 * stays out of shell history and process listings.
 */
import { connectToDatabase, disconnectFromDatabase } from "../src/lib/db/mongoose";
import { hashPassword } from "../src/modules/auth/password";
import { emailSchema, passwordSchema } from "../src/modules/auth/schemas";
import { RoleModel, UserModel } from "../src/models";

async function main() {
  const [rawEmail, name = "Admin"] = process.argv.slice(2);
  const email = emailSchema.parse(rawEmail);
  const password = passwordSchema.parse(process.env.ADMIN_PASSWORD);

  await connectToDatabase();
  const role = await RoleModel.findOne({ key: "super_admin" });
  if (!role) throw new Error("super_admin role missing. Run `npm run db:setup` first.");

  const passwordHash = await hashPassword(password);
  await UserModel.updateOne(
    { email },
    {
      $set: {
        name,
        passwordHash,
        passwordChangedAt: new Date(),
        accountType: "STAFF",
        status: "ACTIVE",
        roleIds: [role._id],
        emailVerifiedAt: new Date(),
      },
      $setOnInsert: { email },
    },
    { upsert: true },
  );
  console.log(`Super admin ready: ${email}`);
}

main()
  .then(() => disconnectFromDatabase())
  .catch(async (error) => {
    console.error(error instanceof Error ? error.message : error);
    await disconnectFromDatabase();
    process.exit(1);
  });
