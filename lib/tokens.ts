import { randomBytes } from "crypto";

export function createInviteToken() {
  return randomBytes(32).toString("base64url");
}
