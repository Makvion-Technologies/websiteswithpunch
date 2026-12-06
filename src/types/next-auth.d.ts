import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
      plan: string;
      dodoStatus: string | null;
      /** True for accounts that still have the original 1-site Free plan. */
      legacyFree: boolean;
      /** false until the email code is confirmed (see lib/email-verify.ts). */
      verified: boolean;
      /** Email is in ADMIN_EMAILS: gets the admin panel instead of the customer app. */
      admin?: boolean;
    };
  }

  interface User {
    plan?: string;
    dodoStatus?: string | null;
    legacyFree?: boolean;
    verified?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    /** Email verified. Missing on tokens issued before verification existed. */
    ev?: boolean;
    plan?: string;
    dodoStatus?: string | null;
    legacyFree?: boolean;
  }
}
