import crypto from "node:crypto";

export const profileTypes = ["owner","vet","trainer","groomer","breeder","sitter","walker","center"];
export const petTypes = ["dog","cat","rabbit","bird","small","other"];

export function cleanText(value) {
  return String(value ?? "").trim();
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanText(email).toLowerCase());
}

export function validatePassword(password) {
  return typeof password === "string" && password.length >= 10;
}

export function profileCompletion(profile, mode) {
  const p = profile || {};
  const providerMode = mode === "provider" || (mode !== "owner" && p.type && p.type !== "owner");
  const checks = [
    ["type", providerMode ? Boolean(p.type && p.type !== "owner" && profileTypes.includes(p.type)) : p.type === "owner"],
    ["name", cleanText(p.name).length >= 2],
    ["country", /^[A-Z]{2}$/.test(cleanText(p.country))],
    ["city", cleanText(p.city).length >= 2],
    ["languages", cleanText(Array.isArray(p.languages) ? p.languages.join(",") : p.languages).length >= 2],
    ["services", cleanText(Array.isArray(p.services) ? p.services.join(",") : p.services).length >= 3],
    ["about", cleanText(p.about).length >= 30]
  ];
  if (providerMode) {
    checks.push(["experience", p.experience !== "" && p.experience !== null && p.experience !== undefined && Number(p.experience) >= 0]);
  } else {
    checks.push(
      ["petName", cleanText(p.petName).length >= 1],
      ["petType", petTypes.includes(p.petType)],
      ["petAge", p.petAge !== "" && p.petAge !== null && p.petAge !== undefined && Number(p.petAge) >= 0],
      ["petWeight", Number(p.petWeight) > 0],
      ["petTemperament", cleanText(p.petTemperament).length >= 3]
    );
  }
  const done = checks.filter(([, ok]) => ok).length;
  return {
    complete: done === checks.length,
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter(([, ok]) => !ok).map(([key]) => key)
  };
}

export function validateReview(review) {
  const r = review || {};
  const rating = Number(r.rating);
  return Boolean(
    cleanText(r.reviewerName).length >= 2 &&
    cleanText(r.providerName).length >= 2 &&
    Number.isInteger(rating) && rating >= 1 && rating <= 5 &&
    cleanText(r.title).length >= 3 &&
    cleanText(r.body).length >= 20
  );
}

export function validateRequest(request) {
  const r = request || {};
  return Boolean(
    cleanText(r.title).length >= 3 &&
    cleanText(r.details).length >= 10 &&
    cleanText(r.petName) &&
    petTypes.includes(r.petType) &&
    cleanText(r.service) &&
    /^[A-Z]{2}$/.test(cleanText(r.country)) &&
    cleanText(r.city).length >= 2 &&
    ["home","provider","either","online"].includes(r.locationType) &&
    Number(r.budgetMin) >= 0 &&
    Number(r.budgetMax) >= Number(r.budgetMin)
  );
}

export function validateOffer(offer) {
  const o = offer || {};
  return Boolean(
    cleanText(o.provider).length >= 2 &&
    profileTypes.includes(o.profileType) && o.profileType !== "owner" &&
    Number(o.base) >= 0 && Number(o.extras || 0) >= 0 &&
    Number(o.medicine || 0) >= 0 && Number(o.travel || 0) >= 0 &&
    cleanText(o.note).length >= 10 &&
    cleanText(o.cancellation).length >= 10 && cleanText(o.cancellation).length <= 300
  );
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const [scheme, salt, expected] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return actual.length === expectedBuffer.length && crypto.timingSafeEqual(actual, expectedBuffer);
}

function base64url(value) {
  return Buffer.from(value).toString("base64url");
}

export function signToken(payload, secret, expiresInSeconds = 7 * 24 * 60 * 60) {
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({alg:"HS256",typ:"JWT"}));
  const body = base64url(JSON.stringify({...payload, iat:now, exp:now + expiresInSeconds, jti:crypto.randomUUID()}));
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token, secret) {
  if (!token || !secret) return null;
  const [header, body, signature] = String(token).split(".");
  if (!header || !body || !signature) return null;
  const expected = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// Account linking rule shared with the hosted app: an external provider identity is linked to an
// existing account automatically only when both sides confirm the same email address. A different
// email stays a separate account, and an unverified side is never auto-linked.
export function canAutoLinkAccount({ existingVerified = false, providerVerified = false, sameEmail = false } = {}) {
  return Boolean(existingVerified) && Boolean(providerVerified) && Boolean(sameEmail);
}
export function tokenHash(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}
