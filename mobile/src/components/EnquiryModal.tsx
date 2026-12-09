import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { submitMobilePropertyEnquiry } from "../api/endpoints";
import { Colors, Radius, Spacing, TouchTarget } from "../theme/tokens";

export function EnquiryModal({
  visible,
  propertyId,
  projectId,
  subjectTitle,
  bearerToken,
  onClose,
}: {
  visible: boolean;
  propertyId?: string;
  projectId?: string;
  subjectTitle: string;
  bearerToken: string | null;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(`Interested in ${subjectTitle}. Please share verified details.`);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[+\d][\d\s-]{8,15}$/.test(phone.trim())) {
      setError("Please enter a valid 10-digit Indian phone number.");
      return;
    }
    if (!consent) {
      setError("Explicit contact consent is required before submitting an enquiry.");
      return;
    }

    setBusy(true);
    try {
      const res = await submitMobilePropertyEnquiry(
        {
          propertyId,
          projectId,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          message: message.trim(),
          consentAccepted: true,
        },
        bearerToken
      );
      setConfirmation(
        res.message ||
          `Enquiry recorded on property25${res.enquiry?.referenceCode ? ` (Ref: ${res.enquiry.referenceCode})` : ""}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit enquiry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.safe}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Property Enquiry</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close enquiry form"
              onPress={onClose}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={22} color={Colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <Text style={styles.subject}>{subjectTitle}</Text>

            {confirmation ? (
              <View style={styles.successBox} accessibilityRole="alert">
                <Ionicons name="checkmark-circle" size={28} color={Colors.trustEmerald} />
                <Text style={styles.successText}>{confirmation}</Text>
                <Pressable style={styles.submitBtn} onPress={onClose}>
                  <Text style={styles.submitBtnText}>Done</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {error && (
                  <View style={styles.errorBox} accessibilityRole="alert">
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your full name"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+91 98XXXXXXXX"
                  keyboardType="phone-pad"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Email (Optional)</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Message *</Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  numberOfLines={3}
                  style={[styles.input, styles.textArea]}
                />

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: consent }}
                  onPress={() => setConsent((c) => !c)}
                  style={styles.consentRow}
                >
                  <Ionicons
                    name={consent ? "checkbox" : "square-outline"}
                    size={22}
                    color={consent ? Colors.brandPrimary : Colors.textMuted}
                  />
                  <Text style={styles.consentText}>
                    I consent to property25 storing this enquiry for follow-up on this
                    published listing. No automated WhatsApp or AI calling is enabled.
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={handleSubmit}
                  style={[styles.submitBtn, busy && { opacity: 0.6 }]}
                >
                  {busy ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <Text style={styles.submitBtnText}>Submit Authorised Enquiry</Text>
                  )}
                </Pressable>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  title: { fontSize: 17, fontWeight: "700", color: Colors.textPrimary },
  closeBtn: {
    minWidth: TouchTarget.minWidth,
    minHeight: TouchTarget.minHeight,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: Spacing.lg, gap: Spacing.sm },
  subject: { fontSize: 15, fontWeight: "700", color: Colors.brandPrimary, marginBottom: Spacing.sm },
  label: { fontSize: 13, fontWeight: "600", color: Colors.textPrimary, marginTop: Spacing.xs },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  textArea: { minHeight: 88, textAlignVertical: "top", paddingVertical: Spacing.sm },
  consentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    marginVertical: Spacing.md,
  },
  consentText: { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  submitBtn: {
    minHeight: 48,
    borderRadius: Radius.md,
    backgroundColor: Colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.sm,
  },
  submitBtnText: { color: Colors.white, fontSize: 15, fontWeight: "700" },
  errorBox: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorText: { fontSize: 13, color: Colors.danger },
  successBox: {
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    backgroundColor: Colors.trustEmeraldLight,
    alignItems: "center",
    gap: Spacing.md,
  },
  successText: { fontSize: 14, color: Colors.trustEmerald, textAlign: "center", fontWeight: "600" },
});
