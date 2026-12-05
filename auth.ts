import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { emailAddress, validPassword } from "@/lib/validation";

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

const credentials = Credentials({
  credentials: { email: {}, password: {} },
  async authorize(values) {
    const { password } = values;
    if (!validPassword(password)) return null;
    let email: string;
    try {
      email = emailAddress(values.email);
    } catch {
      return null;
    }
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, passwordHash: true },
    });
    // Keep bcrypt work comparable for missing accounts and OAuth-only accounts.
    const fallbackHash = "$2b$12$C6UzMDM.H6dfI/f/IKcEe.7wcRhiGAVk4lBpw7pMgluNoXw5M0Y1a";
    const matches = await compare(password, user?.passwordHash ?? fallbackHash);
    if (!user?.passwordHash || !matches) return null;
    return { id: user.id, role: user.role };
  },
});

const google = Google({
  allowDangerousEmailAccountLinking: false,
  profile(profile) {
    return { id: profile.sub, name: profile.name || "InternBloom student", email: emailAddress(profile.email) };
  },
  account() {
    return {};
  },
});

export const { auth, handlers, signIn, signOut } = NextAuth({
  ...(googleEnabled ? { adapter: PrismaAdapter(prisma) } : {}),
  providers: googleEnabled ? [credentials, google] : [credentials],
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    signIn({ account, profile }) {
      return account?.provider !== "google" || profile?.email_verified === true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.role = user.role ?? (await prisma.user.findUnique({
          where: { id: user.id }, select: { role: true },
        }))?.role ?? "USER";
        delete token.name;
        delete token.email;
        delete token.picture;
      }
      return token;
    },
    session({ session, token }) {
      const role = token.role === "ADMIN" || token.role === "EMPLOYER" ? token.role : "USER";
      return { expires: session.expires, user: { id: token.sub ?? "", role } };
    },
  },
  logger: {
    error(error) {
      console.error("InternBloom authentication error", error.name);
    },
  },
});
