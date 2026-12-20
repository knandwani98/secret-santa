import { cache } from "react";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

const IDENTITY_TTL_MS = 5 * 60_000;
const identityCache = new Map<
  string,
  { identity: GoogleIdentity; expires: number }
>();

export const INVITE_COOKIE = "ss_invite";

const INVITE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,128}$/;

export function invitePathFromToken(token: string | null | undefined) {
  if (!token || !INVITE_TOKEN_PATTERN.test(token)) return null;
  return `/i/${token}`;
}

export type GoogleIdentity = {
  googleSub: string;
  email: string;
  displayName: string;
  imageUrl: string | null;
};

function isGoogleProvider(provider: string) {
  return provider === "google" || provider === "oauth_google";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function identityFromUser(user: {
  externalAccounts: Array<{
    provider: string;
    providerUserId: string;
    emailAddress?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    imageUrl?: string | null;
  }>;
  primaryEmailAddress?: { emailAddress: string } | null;
  emailAddresses: Array<{ emailAddress: string }>;
  fullName: string | null;
  hasImage?: boolean;
  imageUrl: string;
}): GoogleIdentity | null {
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

  return {
    googleSub: google.providerUserId,
    email,
    displayName,
    imageUrl,
  };
}

async function loadGoogleIdentity(userId: string) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const sessionUser = await currentUser();
    const sessionIdentity = sessionUser ? identityFromUser(sessionUser) : null;
    if (sessionIdentity) return sessionIdentity;

    const client = await clerkClient();
    const backendUser = await client.users.getUser(userId);
    const backendIdentity = identityFromUser(backendUser);
    if (backendIdentity) return backendIdentity;

    if (attempt < 3) await sleep(250);
  }
  return null;
}

export const requireGoogleIdentity = cache(async (): Promise<GoogleIdentity | null> => {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) return null;

  const cached = identityCache.get(userId);
  if (cached && cached.expires > performance.now()) return cached.identity;

  const identity = await loadGoogleIdentity(userId);
  if (!identity) return null;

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
    maxAge: 60 * 60,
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
