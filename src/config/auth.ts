
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { db, client } from "./db.js";

const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET;
const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL;
const CLIENT_URL = process.env.CLIENT_URL;

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

if (!BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET is missing");
}

if (!BETTER_AUTH_URL) {
  throw new Error("BETTER_AUTH_URL is missing");
}

if (!CLIENT_URL) {
  throw new Error("CLIENT_URL is missing");
}

// console.log("Google OAuth configuration:", {
//   clientIdLoaded: Boolean(GOOGLE_CLIENT_ID),
//   clientSecretLoaded: Boolean(GOOGLE_CLIENT_SECRET),
// });

export const auth = betterAuth({
  appName: "WedPlan",

  baseURL: BETTER_AUTH_URL,
  secret: BETTER_AUTH_SECRET,

  database: mongodbAdapter(db, {
    client,
  }),

  trustedOrigins: [CLIENT_URL],

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  // Google Authentication
  socialProviders: {
    ...(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: GOOGLE_CLIENT_ID,
            clientSecret: GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
  },


  user: {
    additionalFields: {
      role: {
        type: ["customer", "vendor", "admin"],
        required: false,
        defaultValue: "customer",
        input: false,
      },

      requestedRole: {
        type: ["customer", "vendor"],
        required: false,
        defaultValue: "customer",
        input: true,
        returned: false,
      },

      subscriptionPlan: {
        type: ["free", "premium"],
        required: false,
        defaultValue: "free",
        input: false,
      },

      subscriptionExpiresAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          const userData = user as typeof user & {
            requestedRole?: string;
          };

          const {
            requestedRole: userRequestedRole,
            ...userFields
          } = userData;

          const body = ctx?.body as
            | { requestedRole?: string }
            | undefined;

          const requestedRole =
            body?.requestedRole || userRequestedRole;

          return {
            data: {
              ...userFields,
              role:
                requestedRole === "vendor"
                  ? "vendor"
                  : "customer",
            },
          };
        },
      },
    },
  },

  plugins: [jwt()],
});
