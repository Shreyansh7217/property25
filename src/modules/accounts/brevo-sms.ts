import { randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { hashOpaqueToken } from "@/lib/auth/crypto";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { PhoneChallenge } from "./models";

const unavailable = () => new AuthServiceError("PHONE_PROVIDER_NOT_CONFIGURED", "Phone verification is temporarily unavailable. Please contact support.", 503);
function configuration() {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const sender = process.env.BREVO_SMS_SENDER?.trim();
  if (!apiKey || !sender) throw unavailable();
  if (!/^(?:[A-Za-z0-9]{1,11}|\d{12,15})$/.test(sender)) throw unavailable();
  const rawTemplate = process.env.BREVO_SMS_TEMPLATE_ID?.trim();
  const templateId = rawTemplate ? Number(rawTemplate) : undefined;
  if (templateId !== undefined && (!Number.isSafeInteger(templateId) || templateId <= 0)) throw unavailable();
  return { apiKey, sender, templateId };
}
function digest(userId: string, phone: string, challengeId: string, code: string) {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || Buffer.byteLength(secret) < 32) throw unavailable();
  return hashOpaqueToken(`brevo-phone-otp\0${userId}\0${phone}\0${challengeId}\0${code}`, secret);
}
export async function sendBrevoPhoneOtp(userId: string, phone: string) {
  const { apiKey, sender, templateId } = configuration();
  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const challengeId = randomUUID();
  const otpHash = digest(userId, phone, challengeId, code);
  const now = new Date();
  // Reserve before contacting Brevo; concurrent sends must not issue two SMS messages.
  try {
    await PhoneChallenge.findOneAndUpdate(
      { _id: userId, $or: [{ updatedAt: { $lte: new Date(now.getTime() - 60000) } }, { updatedAt: { $exists: false } }] },
      { $set: { phone, provider: "BREVO", providerSid: challengeId, otpHash, status: "SENDING", expiresAt: new Date(now.getTime() + 600000), attempts: 0 }, $unset: { consumedAt: 1, providerMessageId: 1 } },
      { upsert: true },
    );
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) throw new AuthServiceError("OTP_RESEND_WAIT", "Wait one minute before requesting another code.", 429);
    throw error;
  }
  try {
    const response = await fetch("https://api.brevo.com/v3/transactionalSMS/send", {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
      headers: { "api-key": apiKey, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ sender, recipient: phone.replace(/^\+/, ""), type: "transactional", tag: "property25-phone-verification",
        ...(templateId ? { templateId, params: { OTP: code, EXPIRY_MINUTES: 10 } } : { content: `Your property25 verification code is ${code}. It expires in 10 minutes. Do not share this code.` }) }),
    });
    if (response.status !== 201) throw new Error("Brevo rejected SMS");
    const body = await response.json() as { messageId?: string | number };
    if (!body.messageId || !["number", "string"].includes(typeof body.messageId)) throw new Error("Brevo did not acknowledge SMS");
    const updated = await PhoneChallenge.updateOne({ _id: userId, providerSid: challengeId, status: "SENDING" }, { $set: { status: "READY", providerMessageId: String(body.messageId) } });
    if (updated.modifiedCount !== 1) throw new Error("Challenge changed");
  } catch {
    await PhoneChallenge.updateOne({ _id: userId, providerSid: challengeId }, { $set: { status: "FAILED" }, $unset: { otpHash: 1 } });
    // Provider bodies, keys and OTPs must never reach logs or API responses.
    throw new AuthServiceError("PHONE_PROVIDER_ERROR", "Unable to send a verification code. Please try again in one minute or contact support.", 502);
  }
  return { sent: true, expiresIn: 600 };
}
export function matchesBrevoOtp(challenge: { _id: string; phone: string; providerSid: string; otpHash?: string | null; status?: string | null }, code: string) {
  if (challenge.status !== "READY" || !challenge.otpHash || !/^[a-f0-9]{64}$/.test(challenge.otpHash)) return false;
  const candidate = Buffer.from(digest(challenge._id, challenge.phone, challenge.providerSid, code), "hex");
  const expected = Buffer.from(challenge.otpHash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
