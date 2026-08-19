import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
  }),
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, token }) => {
      const resetUrl = `${process.env.BETTER_AUTH_URL ?? "http://localhost:3000"}/reset-kata-sandi/${token}`;
      console.log(`[Reset Kata Sandi] Tautan untuk ${user.email}: ${resetUrl}`);
    },
  },
});
