import crypto from "node:crypto";
import { validateLoginInput } from "./friends";

interface StoredAccount {
  salt: string;
  hash: string;
}

interface SessionRecord {
  friendName: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function hashPassword(password: string): StoredAccount {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password: string, account: StoredAccount): boolean {
  const derived = crypto.scryptSync(password, account.salt, 64);
  const expected = Buffer.from(account.hash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export class AlbumAuthStore {
  private readonly accounts = new Map<string, StoredAccount>();
  private readonly sessions = new Map<string, SessionRecord>();

  loginOrClaim(
    rawName: string,
    rawPassword: string,
    beforeClaim?: (friendName: string) => { ok: true } | { ok: false; status: number; error: string }
  ):
    | { ok: true; friendName: string; token: string; isNewAccount: boolean }
    | { ok: false; status: number; error: string } {
    const validated = validateLoginInput(rawName, rawPassword);
    if (!validated.ok) {
      return { ok: false, status: 400, error: validated.error };
    }

    const { friendName, password } = validated;
    const existing = this.accounts.get(friendName);
    let isNewAccount = false;

    if (!existing) {
      if (beforeClaim) {
        const precheck = beforeClaim(friendName);
        if (!precheck.ok) {
          return precheck;
        }
      }
      this.accounts.set(friendName, hashPassword(password));
      isNewAccount = true;
    } else if (!verifyPassword(password, existing)) {
      return {
        ok: false,
        status: 401,
        error: `Incorrect mot de passe for ${friendName}.`,
      };
    }

    const token = crypto.randomBytes(32).toString("hex");
    this.sessions.set(token, {
      friendName,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    return { ok: true, friendName, token, isNewAccount };
  }

  verifyToken(token: string | undefined | null): string | null {
    if (!token) return null;
    const record = this.sessions.get(token);
    if (!record) return null;
    if (Date.now() > record.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    return record.friendName;
  }

  revokeToken(token: string | undefined | null): void {
    if (token) {
      this.sessions.delete(token);
    }
  }

  getRegisteredFriends(): string[] {
    return Array.from(this.accounts.keys());
  }
}
