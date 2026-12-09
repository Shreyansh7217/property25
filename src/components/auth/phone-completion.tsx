"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(verify: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(
        `/api/account/phone/${!requireOtp ? "save" : verify ? "verify" : "send"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(verify ? { code } : { phone }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? "Please try again.");
      if (data.verified || (!requireOtp && data.saved)) {
        window.location.assign(next);
        return;
      }
      setSent(true);
      setMessage("Verification code requested. Delivery may take a few minutes. The code expires in 10 minutes.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mx-auto my-12 max-w-lg space-y-5 rounded-3xl border bg-white p-8">
      <h1 className="text-3xl font-bold">{requireOtp ? "Complete Your Profile" : "Add Your Mobile Number"}</h1>
      <p className="text-sm text-muted-foreground">
        {requireOtp ? "Add and verify your mobile number to explore property photos and exact locations." : "Add your mobile number to view property photos and locations. No OTP is required for Property Viewers."} This does not subscribe you to marketing or share your number with advertisers.
      </p>
      <p className="text-sm">
        {name}
        <br />
        {email}
      </p>
      <label className="block text-sm">
        Mobile number with country code
        <Input
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setSent(false);
          }}
        />
      </label>
      <Button disabled={busy} onClick={() => submit(false)}>
        {!requireOtp ? "Save & view properties" : sent ? "Resend code" : "Send verification code"}
      </Button>
      {requireOtp && sent && (
        <>
          <label className="block text-sm">
            Verification code
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={10}
            />
          </label>
          <Button disabled={busy || !code} onClick={() => submit(true)}>
            Verify & continue
          </Button>
        </>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <Link href="/properties" className="block text-sm underline">
        Back to properties
      </Link>
      <p className="text-xs text-muted-foreground">
        {requireOtp ? "You stay signed in. Protected property information stays locked until verification." : "You stay signed in and can view properties after saving your number."}
      </p>
    </section>
  );
}
