import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Line from "next-auth/providers/line";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { env } from "@/utils/env";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

// Conditionally build OAuth providers based on env
const extraProviders = [];
if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  extraProviders.push(
    Google({ clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET })
  );
}
if (env.LINE_CLIENT_ID && env.LINE_CLIENT_SECRET) {
  extraProviders.push(
    Line({ clientId: env.LINE_CLIENT_ID, clientSecret: env.LINE_CLIENT_SECRET })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      authorize: async (credentials) => {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email }
        });

        if (!user?.passwordHash) return null;
        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        if (!user.isActive) return null;

        return { id: user.id, email: user.email, name: user.name, role: user.role };
      }
    }),
    ...extraProviders
  ],
  callbacks: {
    authorized({ auth: session, request }) {
      const { pathname } = request.nextUrl;
      if (pathname.startsWith("/admin/login")) return true;
      if (!pathname.startsWith("/admin")) return true;
      return session?.user?.role === "ADMIN";
    },
    jwt({ token, user }) {
      if (user) token.role = (user as { role?: string }).role;
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = (token.role as string) ?? "CUSTOMER";
      }
      return session;
    }
  },
  events: {
    async createUser({ user }) {
      const u = user as typeof user & { emailVerified?: Date | null };
      // Auto-mark email as verified for OAuth sign-ups
      if (u.email && !u.emailVerified) {
        await prisma.user.update({
          where: { id: u.id! },
          data: { emailVerified: new Date() }
        });
      }
    }
  },
  pages: {
    signIn: "/admin/login"
  }
});
