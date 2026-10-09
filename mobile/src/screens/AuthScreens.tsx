import { useState } from "react";
import { ScrollView, StyleSheet, Text, View, Linking } from "react-native";
import { useAuth } from "../auth";
import type { ScreenNav } from "../nav";
import { Button, Card, ErrorText, Input } from "../ui";
import { theme } from "../theme";
export function LoginScreen({ navigation }: { navigation: ScreenNav }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş başarısız.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={styles.logo}>
        <Text style={{ color: theme.brand }}>Q</Text>uby.si
      </Text>
      <Card style={{ width: "100%" }}>
        <Text style={styles.title}>Tekrar hoş geldin</Text>
        <Text style={styles.subtitle}>Gününü planlamaya devam et.</Text>
        <ErrorText>{error}</ErrorText>
        <View style={{ height: error ? 12 : 18 }} />
        <Input value={email} onChangeText={setEmail} placeholder="E-posta" keyboardType="email-address" />
        <View style={{ height: 10 }} />
        <Input value={password} onChangeText={setPassword} placeholder="Şifre" secure />
        <PressableText label="Şifremi unuttum" onPress={() => navigation.navigate("Forgot")} />
        <View style={{ height: 6 }} />
        <Button title={busy ? "Giriliyor…" : "Giriş yap"} onPress={onSubmit} disabled={busy || !email || !password} />
        <View style={{ height: 12 }} />
        <Text style={styles.switch} onPress={() => navigation.navigate("Register")}>
          Hesabın yok mu? <Text style={styles.link}>Kayıt ol</Text>
        </Text>
      </Card>
      <Text style={styles.legal} onPress={() => void Linking.openURL("https://quby.si")}>
        quby.si · Verilerin uçtan uca şifreli
      </Text>
    </ScrollView>
  );
}

export function PressableText({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Text style={styles.forgot} onPress={onPress}>
      {label}
    </Text>
  );
}

export function RegisterScreen({ navigation }: { navigation: ScreenNav }) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    setError(null);
    if (password.length < 8 || !/\d/.test(password)) {
      setError("Şifre en az 8 karakter olmalı ve bir rakam içermeli.");
      return;
    }
    setBusy(true);
    try {
      const message = await register(name.trim(), email.trim(), password);
      setInfo(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kayıt başarısız.");
    } finally {
      setBusy(false);
    }
  };

  if (info) {
    return (
      <View style={styles.wrap}>
        <Card style={{ width: "100%" }}>
          <Text style={styles.title}>Neredeyse hazır</Text>
          <Text style={styles.info}>{info}</Text>
          <View style={{ height: 16 }} />
          <Button title="Giriş sayfasına git" onPress={() => (navigation.replace ? navigation.replace("Login") : navigation.navigate("Login"))} />
        </Card>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Text style={styles.logo}>
        <Text style={{ color: theme.brand }}>Q</Text>uby.si
      </Text>
      <Card style={{ width: "100%" }}>
        <Text style={styles.title}>Quby.si'e hoş geldin</Text>
        <Text style={styles.subtitle}>Hesabını oluştur; 2 dakikada hazır.</Text>
        <ErrorText>{error}</ErrorText>
        <View style={{ height: error ? 12 : 18 }} />
        <Input value={name} onChangeText={setName} placeholder="Adın" autoCapitalize="sentences" />
        <View style={{ height: 10 }} />
        <Input value={email} onChangeText={setEmail} placeholder="E-posta" keyboardType="email-address" />
        <View style={{ height: 10 }} />
        <Input value={password} onChangeText={setPassword} placeholder="Şifre (en az 8 karakter, 1 rakam)" secure />
        <View style={{ height: 16 }} />
        <Button title={busy ? "Kaydediliyor…" : "Kayıt ol"} onPress={onSubmit} disabled={busy || !name || !email || !password} />
        <View style={{ height: 12 }} />
        <Text style={styles.switch} onPress={() => navigation.navigate("Login")}>
          Zaten hesabın var mı? <Text style={styles.link}>Giriş yap</Text>
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexGrow: 1,
    backgroundColor: theme.canvas,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 18,
  },
  logo: { fontSize: 28, fontWeight: "700", color: theme.ink },
  title: { fontSize: 20, fontWeight: "700", color: theme.ink, marginBottom: 4 },
  subtitle: { fontSize: 14, color: theme.inkSoft, marginBottom: 14 },
  info: { fontSize: 14, color: theme.ink, lineHeight: 21 },
  forgot: { fontSize: 13, color: theme.inkSoft, textAlign: "right", marginTop: 8 },
  switch: { fontSize: 13.5, color: theme.inkSoft, textAlign: "center" },
  link: { color: theme.brandDark, fontWeight: "600" },
  legal: { fontSize: 12, color: theme.inkSoft },
});
