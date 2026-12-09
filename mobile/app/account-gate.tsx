import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { mobileLogin, mobileLogout } from "../src/api/endpoints";
import { getOrCreateInstallationId } from "../src/auth/secure-session";
import { LockedFeatureNoticeCard } from "../src/components/StateViews";
import { getPushReadinessStatus } from "../src/notifications/push-readiness";
import { useMobileApp } from "../src/state/app-context";
import { Colors, Radius, Spacing, TouchTarget } from "../src/theme/tokens";

/**
 * Gated Account, Saved Properties, Saved Searches & Push Readiness Screen (BE-14 Phases 27–36).
 * Strictly enforces server-governed `bootstrap.capabilities.customerAuthUnlocked`.
 * Never unlocks locked dashboards client-side!
 */
export default function AccountGateScreen() {
  const { bootstrap, sessionToken, sessionState, setAuthenticatedToken, t } = useMobileApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const authUnlocked = bootstrap?.capabilities.customerAuthUnlocked === true;
  const pushInfo = getPushReadinessStatus();

  const handleLogin = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      const res = await mobileLogin({ email: email.trim(), password });
      await setAuthenticatedToken(res.sessionToken);
      setPassword("");
      setMsg(`Signed in securely via Keychain/Keystore (${res.activeRole}).`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    setErr(null);
    try {
      const installId = await getOrCreateInstallationId();
      await mobileLogout(sessionToken, installId);
      await setAuthenticatedToken(null);
      setMsg("Session and linked device token revoked securely.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Logout failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.body}>
        <LockedFeatureNoticeCard title={t.lockedNoticeTitle} body={t.lockedNoticeBody} />

        <View style={styles.card}>
          <Text style={styles.heading}>Server Feature Governance</Text>
          <Text style={styles.line}>
            • Guest Discovery &amp; Calculators: ACTIVE
          </Text>
          <Text style={styles.line}>
            • Buyer / Tenant / Owner Dashboards:{" "}
            {bootstrap?.capabilities.buyerDashboard ? "UNLOCKED" : "INTENTIONALLY LOCKED"}
          </Text>
          <Text style={styles.line}>
            • Broker / Agency / Builder Dashboards:{" "}
            {bootstrap?.capabilities.brokerDashboard ? "UNLOCKED" : "INTENTIONALLY LOCKED"}
          </Text>
          <Text style={styles.line}>
            • Saved Properties &amp; Saved Searches:{" "}
            {bootstrap?.capabilities.savedProperties ? "UNLOCKED" : "INTENTIONALLY LOCKED"}
          </Text>
          <Text style={styles.line}>
            • Push Notifications: {pushInfo.pushDeliveryLive ? "LIVE" : "DISABLED (NOT LIVE)"}
          </Text>
        </View>

        {authUnlocked && (
          <View style={styles.card}>
            <Text style={styles.heading}>Authorized Mobile Session (Non-Launch Test Mode)</Text>
            {msg && <Text style={styles.okText}>{msg}</Text>}
            {err && <Text style={styles.errText}>{err}</Text>}

            {sessionState?.isAuthenticated ? (
              <>
                <Text style={styles.line}>
                  Signed in as user {sessionState.userId} ({sessionState.activeRole})
                </Text>
                <Pressable style={styles.logoutBtn} onPress={() => void handleLogout()} disabled={busy}>
                  <Text style={styles.btnText}>Sign Out &amp; Revoke Token</Text>
                </Pressable>
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Account email"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  secureTextEntry
                />
                <Pressable style={styles.loginBtn} onPress={() => void handleLogin()} disabled={busy}>
                  {busy ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.btnText}>Sign In Securely</Text>
                  )}
                </Pressable>
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  body: { padding: Spacing.lg, gap: Spacing.md },
  card: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  heading: { fontSize: 16, fontWeight: "800", color: Colors.textPrimary },
  line: { fontSize: 13, color: Colors.textSecondary },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  loginBtn: {
    minHeight: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutBtn: {
    minHeight: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: Colors.white, fontSize: 14, fontWeight: "700" },
  okText: { color: Colors.trustEmerald, fontSize: 13, fontWeight: "600" },
  errText: { color: Colors.danger, fontSize: 13 },
});
