import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';

export function isOwner(id: unknown) {
  return typeof id === 'string' && /^[0-9]+$/.test(id) && id === process.env.CONSOLE_GITHUB_ID;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub({ authorization: { params: { scope: 'read:user' } } })],
  session: { strategy: 'jwt', maxAge: 86400 },
  callbacks: {
    signIn({ account }) {
      return account?.provider === 'github' && isOwner(account.providerAccountId);
    },
    jwt({ token, account }) {
      if (account) token.sub = account.providerAccountId;
      return isOwner(token.sub) ? token : null;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? '';
      return session;
    },
  },
});
