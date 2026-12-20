import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

const IDENTITY_TTL_MS = 5 * 60_000;
const identityCache = new Map<
  string,
  { identity: GoogleIdentity; expires: number }
>();

export const INVITE_COOKIE = "ss_invite";

export type GoogleIdentity = {
  googleSub: string;
  email: string;
  displayName: string;
  imageUrl: string | null;
};

function isGoogleProvider(provider: string) {
  return provider === "google" || provider === "oauth_google";
}

export const requireGoogleIdentity = cache(async (): Promise<GoogleIdentity | null> => {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) return null;

  const cached = identityCache.get(userId);
  if (cached && cached.expires > performance.now()) return cached.identity;

  const user = await currentUser();
  if (!user) return null;

  const google = user.externalAccounts.find((account) =>
    isGoogleProvider(account.provider),
  );
  if (!google?.providerUserId) return null;

  const email =
    google.emailAddress ||
    user.primaryEmailAddress?.emailAddress ||
    user.emailAddresses[0]?.emailAddress ||
    "";

  const displayName =
    [google.firstName, google.lastName].filter(Boolean).join(" ") ||
    user.fullName ||
    email.split("@")[0] ||
    "Admin";

  const imageUrl =
    google.imageUrl || (user.hasImage ? user.imageUrl : null) || null;

  const identity = {
    googleSub: google.providerUserId,
    email,
    displayName,
    imageUrl,
  };
  identityCache.set(userId, {
    identity,
    expires: performance.now() + IDENTITY_TTL_MS,
  });
  return identity;
});

export async function setInviteCookie(token: string) {
  const store = await cookies();
  store.set(INVITE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 10,
  });
}

export async function readInviteCookie() {
  const store = await cookies();
  return store.get(INVITE_COOKIE)?.value ?? null;
}

export async function clearInviteCookie() {
  const store = await cookies();
  store.delete(INVITE_COOKIE);
}
