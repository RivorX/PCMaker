
import "server-only";
import { redis } from "@/lib/rate-limit/redis";

export const SESSION_COOKIE = "pcmaker_session";

export const SESSION_DURATION = 60 * 60;
export const REMEMBER_ME_SESSION_DURATION = 30 * 24 * 60 * 60;

export type UserRole = "CLIENT" | "TECHNICIAN" | "ADMIN";

type SessionData = {
  username: string;
  role: UserRole;
  userId?: string;
  firstName?: string;
  lastName?: string;
};

const VALID_ROLES: UserRole[] = ["CLIENT", "TECHNICIAN", "ADMIN"];

const SESSION_PREFIX = "session:";
const USER_SESSIONS_PREFIX = "user:sessions:";

const USER_SESSIONS_INDEX_TTL =
  REMEMBER_ME_SESSION_DURATION + 24 * 60 * 60;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeUserId(value: string): string | null {
  const normalized = value.trim();

  if (/^[0-9a-f]{32}$/i.test(normalized)) {
    const lower = normalized.toLowerCase();

    return `${lower.slice(0, 8)}-${lower.slice(8, 12)}-${lower.slice(12, 16)}-${lower.slice(16, 20)}-${lower.slice(20)}`;
  }

  return UUID_PATTERN.test(normalized) ? normalized.toLowerCase() : null;
}

async function hashSessionToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getSessionKey(sessionHash: string): string {
  return `${SESSION_PREFIX}${sessionHash}`;
}

function getUserSessionsKey(userId: string): string {
  return `${USER_SESSIONS_PREFIX}${userId}`;
}

function parseSessionData(value: unknown): SessionData | null {
  let parsed: unknown;

  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  } else if (value && typeof value === "object") {
    parsed = value;
  } else {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const data = parsed as Record<string, unknown>;

  if (
    typeof data.username !== "string" ||
    !data.username ||
    typeof data.role !== "string" ||
    !VALID_ROLES.includes(data.role as UserRole)
  ) {
    return null;
  }

  let userId: string | undefined;

  if (data.userId !== undefined) {
    if (typeof data.userId !== "string") return null;

    const normalizedUserId = normalizeUserId(data.userId);

    if (!normalizedUserId) return null;

    userId = normalizedUserId;
  }

  if (
    (data.firstName !== undefined &&
      typeof data.firstName !== "string") ||
    (data.lastName !== undefined &&
      typeof data.lastName !== "string")
  ) {
    return null;
  }

  return {
    username: data.username,
    role: data.role as UserRole,
    userId,
    firstName: data.firstName as string | undefined,
    lastName: data.lastName as string | undefined,
  };
}

export async function createSession(
  username: string,
  role: UserRole = "CLIENT",
  userId?: string,
  durationSeconds: number = SESSION_DURATION,
  firstName?: string,
  lastName?: string
): Promise<string> {
  if (!username.trim() || !VALID_ROLES.includes(role)) {
    throw new Error("Nieprawidłowe dane sesji.");
  }

  if (
    !Number.isInteger(durationSeconds) ||
    durationSeconds <= 0 ||
    durationSeconds > REMEMBER_ME_SESSION_DURATION
  ) {
    throw new Error("Nieprawidłowy czas trwania sesji.");
  }

  const sessionDuration =
    role === "ADMIN" ? SESSION_DURATION : durationSeconds;

  let normalizedUserId: string | undefined;

  if (userId !== undefined) {
    const parsedUserId = normalizeUserId(userId);

    if (!parsedUserId) {
      throw new Error("Nieprawidłowy identyfikator użytkownika.");
    }

    normalizedUserId = parsedUserId;
  }

  const randomBytesArray = crypto.getRandomValues(new Uint8Array(32));

  const binary = Array.from(randomBytesArray)
    .map((byte) => String.fromCharCode(byte))
    .join("");

  const token = btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

  const sessionHash = await hashSessionToken(token);

  const sessionData: SessionData = {
    username: username.trim(),
    role,
    userId: normalizedUserId,
    firstName: firstName?.trim(),
    lastName: lastName?.trim(),
  };

  const sessionKey = getSessionKey(sessionHash);

  await redis.set(
    sessionKey,
    JSON.stringify(sessionData),
    { ex: sessionDuration }
  );

  if (normalizedUserId) {
    const userSessionsKey = getUserSessionsKey(normalizedUserId);

    try {
      const now = Math.floor(Date.now() / 1000);

      await redis.zremrangebyscore(userSessionsKey, 0, now);

      await redis.zadd(userSessionsKey, {
        score: now + sessionDuration,
        member: sessionHash,
      });

      await redis.expire(
        userSessionsKey,
        USER_SESSIONS_INDEX_TTL
      );
    } catch (error) {
      await redis.del(sessionKey);
      throw error;
    }
  }

  return token;
}

export async function verifySession(token?: string) {
  if (
    !token ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    return null;
  }

  try {
    const sessionHash = await hashSessionToken(token);

    const sessionData = await redis.get<unknown>(
      getSessionKey(sessionHash)
    );

    return parseSessionData(sessionData);
  } catch (error) {
    console.error("Nie udało się zweryfikować sesji:", error);
    return null;
  }
}

export async function deleteSession(token?: string): Promise<void> {
  if (
    !token ||
    !/^[A-Za-z0-9_-]{43}$/.test(token)
  ) {
    return;
  }

  const sessionHash = await hashSessionToken(token);
  const sessionKey = getSessionKey(sessionHash);

  const sessionData = parseSessionData(
    await redis.get<unknown>(sessionKey)
  );

  await redis.del(sessionKey);

  if (sessionData?.userId) {
    await redis.zrem(
      getUserSessionsKey(sessionData.userId),
      sessionHash
    );
  }
}

export async function deleteAllUserSessions(
  userId: string
): Promise<void> {
  const normalizedUserId = normalizeUserId(userId);

  if (!normalizedUserId) {
    throw new Error("Nieprawidłowy identyfikator użytkownika.");
  }

  const userSessionsKey = getUserSessionsKey(normalizedUserId);

  const sessionHashes = await redis.zrange<string[]>(
    userSessionsKey,
    0,
    -1
  );

  if (sessionHashes.length > 0) {
    await Promise.all(
      sessionHashes.map((sessionHash) =>
        redis.del(getSessionKey(sessionHash))
      )
    );
  }

  await redis.del(userSessionsKey);
}
