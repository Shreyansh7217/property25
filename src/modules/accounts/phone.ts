import { isPropertyViewerContext } from "@/lib/auth/viewer-context";
import { sendBrevoPhoneOtp, matchesBrevoOtp } from "./brevo-sms";
import { z } from "zod";
import {
  AuthorizationError,
  type AuthorizationActor,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { connectToMongoDB } from "@/lib/db/mongodb";
import {
  withMongoTransaction,
  getMongoTransactionSession,
} from "@/lib/db/mongoose-adapter";
import { consumeRateLimit } from "@/modules/auth/rate-limit";
import { AuthServiceError } from "@/modules/auth/auth-errors";
import { normalizePhoneNumber } from "@/validations/auth";
import { PhoneChallenge } from "./models";
import { capturePotentialLead } from "./leads";
export const verifiedPhoneSchema = z
  .string()
  .trim()
  .transform(normalizePhoneNumber)
  .refine(
    (v) => /^\+[1-9]\d{7,14}$/.test(v),
    "Enter a phone number with a valid country code.",
  );
function requireUser(actor: AuthorizationActor) {
  if (!actor.userId || !actor.isAuthenticated)
    throw new AuthorizationError("Sign in to verify your phone.", 401);
  return actor.userId;
}
async function provider(path: string, fields: Record<string, string>) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !service)
    throw new AuthServiceError(
      "PHONE_PROVIDER_NOT_CONFIGURED",
      "Phone verification is temporarily unavailable. Please contact support.",
      503,
    );
  const res = await fetch(
    `https://verify.twilio.com/v2/Services/${encodeURIComponent(service)}/${path}`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(fields),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    },
  );
  if (!res.ok)
    throw new AuthServiceError(
      "PHONE_PROVIDER_ERROR",
      "Unable to verify this phone at present. Check the number or try again later.",
      502,
    );
  return (await res.json()) as { sid: string; status: string; to?: string };
}
export async function sendPhoneOtp(actor: AuthorizationActor, raw: unknown) {
  const userId = requireUser(actor);
  const { phone } = z
    .object({ phone: verifiedPhoneSchema })
    .strict()
    .parse(raw);
  await consumeRateLimit("phone-otp-send", userId, 5, 3600);
  await consumeRateLimit("phone-otp-number", phone, 5, 3600);
  await connectToMongoDB();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { phone: true, phoneVerifiedAt: true },
  });
  if (user?.phone === phone && user.phoneVerifiedAt) return { verified: true };
  if (
    await prisma.user.findFirst({
      where: { phone, id: { not: userId } },
      select: { id: true },
    })
  )
    throw new AuthServiceError(
      "PHONE_IN_USE",
      "This phone number is already linked to an account.",
      409,
    );
  const recent = await PhoneChallenge.findOne({
    _id: userId,
    updatedAt: { $gt: new Date(Date.now() - 60000) },
  }).lean();
  if (recent)
    throw new AuthServiceError(
      "OTP_RESEND_WAIT",
      "Wait one minute before requesting another code.",
      429,
    );
  const selectedProvider = process.env.SMS_PROVIDER?.trim().toUpperCase() || "BREVO";
  if (selectedProvider === "BREVO") return sendBrevoPhoneOtp(userId, phone);
  if (selectedProvider !== "TWILIO") throw new AuthServiceError("PHONE_PROVIDER_NOT_CONFIGURED","Phone verification is temporarily unavailable. Please contact support.",503);
  const result = await provider("Verifications", { To: phone, Channel: "sms" });
  if (result.status !== "pending")
    throw new AuthServiceError(
      "OTP_NOT_SENT",
      "The verification request could not be started.",
      502,
    );
  await PhoneChallenge.findByIdAndUpdate(
    userId,
    {
      $set: {
        phone,
        provider: "TWILIO",
        status: "READY",
        providerSid: result.sid,
        expiresAt: new Date(Date.now() + 600000),
        attempts: 0,
      },
      $unset: { consumedAt: 1 },
    },
    { upsert: true },
  );
  return { sent: true, expiresIn: 600 };
}
export async function checkPhoneOtp(actor: AuthorizationActor, raw: unknown) {
  const userId = requireUser(actor);
  const { code } = z
    .object({ code: z.string().regex(/^\d{4,10}$/) })
    .strict()
    .parse(raw);
  await consumeRateLimit("phone-otp-check", userId, 10, 600);
  await connectToMongoDB();
  const challenge = await PhoneChallenge.findOneAndUpdate(
    {
      _id: userId,
      expiresAt: { $gt: new Date() },
      consumedAt: null,
      attempts: { $lt: 5 },
      $or: [{provider:{$ne:"BREVO"}},{status:"READY"}],
    },
    { $inc: { attempts: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!challenge)
    throw new AuthServiceError(
      "OTP_EXPIRED",
      "Request a new verification code.",
      400,
    );
  if (challenge.provider === "BREVO") {
    if (!matchesBrevoOtp(challenge,code)) throw new AuthServiceError("OTP_INVALID","The verification code is incorrect or expired.",400);
  } else {
    const result = await provider("VerificationCheck", {VerificationSid: challenge.providerSid,Code:code});
    if (result.status !== "approved" || (result.to && result.to !== challenge.phone)) throw new AuthServiceError("OTP_INVALID","The verification code is incorrect or expired.",400);
  }
  await withMongoTransaction(async () => {
    const consumed = await PhoneChallenge.updateOne(
      {
        _id: userId,
        providerSid: challenge.providerSid,
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { consumedAt: new Date() } },
      { session: getMongoTransactionSession() },
    );
    if (consumed.modifiedCount !== 1)
      throw new AuthServiceError("OTP_USED", "Request a fresh code.", 409);
    if (
      await prisma.user.findFirst({
        where: { phone: challenge.phone, id: { not: userId } },
        select: { id: true },
      })
    )
      throw new AuthServiceError(
        "PHONE_IN_USE",
        "This phone number is already linked to an account.",
        409,
      );
    await prisma.user.update({
      where: { id: userId },
      data: { phone: challenge.phone, phoneVerifiedAt: new Date() },
    });
    await capturePotentialLead(userId);
  });
  return { verified: true };
}
export async function canReadRestrictedProperty(
  actor: AuthorizationActor | null | undefined,
) {
  if (!actor?.isAuthenticated || !actor.userId) return false;
  if (
    actor.roles.some((r) => ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(r))
  )
    return true;
  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: { phoneVerifiedAt: true, phone: true, status: true },
  });
  return Boolean(
    user?.phone && verifiedPhoneSchema.safeParse(user.phone).success && (isPropertyViewerContext(actor) || user.phoneVerifiedAt) && user.status === "ACTIVE",
  );
}
export async function assertRestrictedPropertyAccess(
  actor: AuthorizationActor,
) {
  if (!(await canReadRestrictedProperty(actor)))
    throw new AuthorizationError(
      "Sign in and complete your mobile details to view photos and exact location.",
      actor.isAuthenticated ? 403 : 401,
    );
}

export async function saveViewerPhone(actor: AuthorizationActor, raw: unknown) {
  const userId = requireUser(actor);
  if (!isPropertyViewerContext(actor)) throw new AuthorizationError("This action is available to Property Viewers only.");
  const {phone} = z.object({phone:verifiedPhoneSchema}).strict().parse(raw);
  await consumeRateLimit("viewer-phone-save",userId,20,3600);
  return withMongoTransaction(async()=>{
    const user=await prisma.user.findUniqueOrThrow({where:{id:userId},select:{status:true,phone:true}});
    if(user.status!=="ACTIVE")throw new AuthorizationError("This account is not active.");
    if(await prisma.user.findFirst({where:{phone,id:{not:userId}},select:{id:true}}))throw new AuthServiceError("PHONE_IN_USE","This phone number is already linked to an account.",409);
    await prisma.user.update({where:{id:userId},data:{phone,...(user.phone!==phone?{phoneVerifiedAt:null}:{})}});
    await capturePotentialLead(userId);
    return {saved:true};
  });
}
