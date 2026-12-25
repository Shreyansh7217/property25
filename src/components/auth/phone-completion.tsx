"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Edit3,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  maskPhoneNumber,
  PhoneNumberInput,
} from "@/components/auth/auth-inputs";
import { startNavigationProgress } from "@/components/loading/navigation-progress";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { OtpInputGroup } from "@/components/ui/otp-input-group";

const RESEND_COOLDOWN_SECONDS = 60;

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function PhoneCompletion({
  name,
  email,
  initialPhone,
  next,
  requireOtp = true,
}: {
  name: string;
  email: string;
  initialPhone: string;
  next: string;
  requireOtp?: boolean;
}) {
  const [phone, setPhone] = React.useState(initialPhone);
  const [verifiedTargetPhone, setVerifiedTargetPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState("");
  const [resendAvailableAt, setResendAvailableAt] = React.useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = React.useState<number>(0);

  // Guard against stale async responses after changing mobile number
  const challengeEpochRef = React.useRef(0);

  React.useEffect(() => {
    if (!resendAvailableAt) {
      setRemainingSeconds(0);
      return;
    }
    const tick = () => {
      const diff = Math.ceil((resendAvailableAt - Date.now()) / 1000);
      if (diff <= 0) {
        setRemainingSeconds(0);
        setResendAvailableAt(0);
      } else {
        setRemainingSeconds(diff);
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [resendAvailableAt]);

  async function requestCodeOrSave() {
    if (busy) return;
    if (!phone.trim()) {
      setError("Enter your mobile number to continue.");
      return;
    }
    const epoch = ++challengeEpochRef.current;
    setBusy(true);
    setError("");
    setStatusMessage("");

    try {
      const res = await fetch(
        `/api/account/phone/${!requireOtp ? "save" : "send"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: phone.trim() }),
        }
      );
      const data = (await res.json()) as {
        verified?: boolean;
        saved?: boolean;
        sent?: boolean;
        expiresIn?: number;
        error?: string;
        message?: string;
      };
      if (epoch !== challengeEpochRef.current) return;

      if (!res.ok) {
        if (res.status === 429 || data.error === "OTP_RESEND_WAIT") {
          setResendAvailableAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
        }
        throw new Error(data.message ?? "Please check your number and try again.");
      }

      if (data.verified || (!requireOtp && data.saved)) {
        startNavigationProgress(next);
        window.location.assign(next);
        return;
      }

      setSent(true);
      setVerifiedTargetPhone(phone.trim());
      setCode("");
      setResendAvailableAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
      const expiresMins = data.expiresIn ? Math.round(data.expiresIn / 60) : 10;
      setStatusMessage(
        `Verification code requested. Delivery may take a moment. The code expires in ${expiresMins} minutes.`
      );
    } catch (e) {
      if (epoch !== challengeEpochRef.current) return;
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      if (epoch === challengeEpochRef.current) {
        setBusy(false);
      }
    }
  }

  async function verifyCode() {
    if (busy) return;
    const cleaned = code.replace(/\D/g, "");
    if (cleaned.length < 4) {
      setError("Enter the verification code sent to your mobile number.");
      return;
    }
    const epoch = challengeEpochRef.current;
    setBusy(true);
    setError("");
    setStatusMessage("");

    try {
      const res = await fetch("/api/account/phone/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleaned }),
      });
      const data = (await res.json()) as {
        verified?: boolean;
        message?: string;
      };
      if (epoch !== challengeEpochRef.current) return;

      if (!res.ok) {
        throw new Error(
          data.message ?? "The verification code is incorrect or expired."
        );
      }
      if (data.verified) {
        startNavigationProgress(next);
        window.location.assign(next);
        return;
      }
    } catch (e) {
      if (epoch !== challengeEpochRef.current) return;
      setError(e instanceof Error ? e.message : "Verification failed.");
    } finally {
      if (epoch === challengeEpochRef.current) {
        setBusy(false);
      }
    }
  }

  function handleChangeNumber() {
    challengeEpochRef.current += 1;
    setSent(false);
    setCode("");
    setError("");
    setStatusMessage("");
    setBusy(false);
  }

  return (
    <div className="bg-section px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
      <div className="mx-auto w-full max-w-[480px] space-y-4">
        <Link
          href="/properties"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-blue-700 transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to properties</span>
        </Link>

        <section className="space-y-6 rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-9">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/20 bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {requireOtp ? "Mobile Verification" : "Viewer Profile"}
              </span>
            </span>
            <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
              {requireOtp
                ? sent
                  ? "Verify your mobile number"
                  : "Complete your profile"
                : "Add your mobile number"}
            </h1>
            <p className="text-sm leading-6 text-ink-slate">
              {requireOtp
                ? sent
                  ? `Enter the 6-digit verification code sent to ${maskPhoneNumber(verifiedTargetPhone || phone)}.`
                  : "Add and verify your mobile number to explore property photos and exact locations."
                : "Add your mobile number to view property photos and locations. No OTP is required for Property Viewers."}{" "}
              This does not subscribe you to marketing or share your number with
              advertisers.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-warm/65 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-semibold text-foreground">{name}</p>
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-slate-blue-700">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Signed in</span>
            </span>
          </div>

          {!requireOtp || !sent ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void requestCodeOrSave();
              }}
            >
              <PhoneNumberInput
                label="Mobile number with country code"
                name="phone"
                required
                value={phone}
                onChange={(nextPhone) => {
                  setPhone(nextPhone);
                  if (sent) setSent(false);
                  if (error) setError("");
                }}
                placeholder="+91 98765 43210"
              />

              {error ? <Alert tone="error">{error}</Alert> : null}
              {statusMessage ? (
                <Alert tone="info">{statusMessage}</Alert>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={busy}
                loadingText={requireOtp ? "Sending code…" : "Saving number…"}
                trailingIcon={!busy && <ArrowRight />}
                className="h-12 text-[15px]"
              >
                {!requireOtp
                  ? "Save & view properties"
                  : "Send verification code"}
              </Button>
            </form>
          ) : (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                void verifyCode();
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/50 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-foreground">
                  Destination:{" "}
                  <strong className="font-mono tabular-nums text-foreground">
                    {maskPhoneNumber(verifiedTargetPhone || phone)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleChangeNumber}
                  className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Change number</span>
                </button>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="p25-otp-code"
                  className="block text-sm font-semibold text-foreground"
                >
                  Verification code
                </label>
                <OtpInputGroup
                  id="p25-otp-code"
                  length={6}
                  value={code}
                  onValueChange={(nextCode) => {
                    setCode(nextCode);
                    if (error) setError("");
                  }}
                  disabled={busy}
                  loading={busy}
                  error={Boolean(error)}
                  label="6-digit verification code"
                />
                <p className="text-xs text-muted-foreground">
                  Paste your full 6-digit code or enter each digit using the
                  numeric keypad.
                </p>
              </div>

              {error ? <Alert tone="error">{error}</Alert> : null}
              {statusMessage ? (
                <Alert tone="info">{statusMessage}</Alert>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={busy}
                loadingText="Verifying code…"
                disabled={busy || code.replace(/\D/g, "").length < 4}
                trailingIcon={!busy && <ArrowRight />}
                className="h-12 text-[15px]"
              >
                Verify &amp; continue
              </Button>

              <div className="flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
                <span className="text-muted-foreground">
                  Didn’t receive the code?
                </span>
                {remainingSeconds > 0 ? (
                  <span
                    aria-live="polite"
                    className="font-mono font-semibold tabular-nums text-slate-blue-700"
                  >
                    Resend code in {formatCountdown(remainingSeconds)}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void requestCodeOrSave()}
                    className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resend code</span>
                  </button>
                )}
              </div>
            </form>
          )}

          <p className="border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
            {requireOtp
              ? "You stay signed in. Protected property photographs and exact coordinates stay locked until verification completes."
              : "You stay signed in and can view protected property photographs and locations immediately after saving your number."}
          </p>
        </section>
      </div>
    </div>
  );
}
