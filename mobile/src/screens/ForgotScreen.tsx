import { useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { api } from "../api";
import { Button, Card, ErrorText, Input } from "../ui";
import { theme } from "../theme";
import type { ScreenNav } from "../nav";

export function ForgotScreen({ navigation }: { navigation: ScreenNav }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await api.post("/auth/forgot", { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "İstek başarısız.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Card style={{ width: "100%" }}>
        <Text style={styles.title}>Şifreni mi unuttun?</Text>
        <Text style={styles.subtitle}>E-posta adresini gir, sıfırlama bağlantısı gönderelim.</Text>
        {sent ? (
          <Text style={styles.ok}>
            Sıfırlama bağlantısı e-postana gönderildi (böyle bir hesap varsa). Gelen kutunu kontrol et.
          </Text>
        ) : (
          <>
            <ErrorText>{error}</ErrorText>
            <Input value={email} onChangeText={setEmail} placeholder="E-posta" keyboardType="email-address" />
            <View style={{ height: 12 }} />
            <Button title={busy ? "Gönderiliyor…" : "Sıfırlama bağlantısı gönder"} onPress={onSubmit} disabled={busy || !email} />
          </>
        )}
        <Text style={styles.back} onPress={() => navigation.goBack?.()}>
          ← Girişe dön
        </Text>
      </Card>
    </ScrollView>
  );
}

import { View } from "react-native";

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, backgroundColor: theme.canvas, alignItems: "center", justifyContent: "center", padding: 20 },
  title: { fontSize: 20, fontWeight: "700", color: theme.ink, marginBottom: 4 },
  subtitle: { fontSize: 14, color: theme.inkSoft, marginBottom: 14 },
  ok: { fontSize: 14, color: theme.success, lineHeight: 21 },
  back: { fontSize: 13, color: theme.inkSoft, textAlign: "center", marginTop: 16 },
});
