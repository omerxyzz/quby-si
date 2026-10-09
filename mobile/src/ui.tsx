import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from "react-native";
import { theme } from "./theme";

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === "primary" && styles.primary,
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, variant === "primary" && { color: "#fff" }, variant === "danger" && { color: theme.coral }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Input(props: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  secure?: boolean;
  autoCapitalize?: "none" | "sentences";
  keyboardType?: "email-address" | "default";
}) {
  return (
    <TextInput
      value={props.value}
      onChangeText={props.onChangeText}
      placeholder={props.placeholder}
      placeholderTextColor={theme.inkSoft}
      secureTextEntry={props.secure}
      autoCapitalize={props.autoCapitalize ?? "none"}
      autoCorrect={false}
      keyboardType={props.keyboardType ?? "default"}
      style={styles.input}
    />
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  primary: { backgroundColor: theme.brand },
  ghost: { backgroundColor: theme.surface2 },
  danger: { backgroundColor: theme.coralSoft },
  buttonText: { fontSize: 15, fontWeight: "600", color: theme.ink },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.surface,
    paddingHorizontal: 16,
    fontSize: 15,
    color: theme.ink,
  },
  card: {
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.surface,
    padding: 16,
  },
  error: {
    borderRadius: 12,
    backgroundColor: theme.coralSoft,
    color: theme.coral,
    padding: 12,
    fontSize: 13.5,
  },
});
