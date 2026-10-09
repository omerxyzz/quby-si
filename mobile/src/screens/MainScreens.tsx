import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../api";
import type { ScreenNav } from "../nav";
import { useAuth } from "../auth";
import { Button, Card, ErrorText } from "../ui";
import { theme } from "../theme";

/* ---------- tipler ---------- */
interface Task {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string | null;
  category: string;
  priority: string;
}
interface Deck {
  id: string;
  title: string;
  count: number;
  createdAt: string;
}
interface CardItem {
  id: string;
  front: string;
  back: string;
}

const todayISO = () => new Date().toISOString().slice(0, 10);
const CATEGORY_LABEL: Record<string, string> = {
  universite: "Üniversite",
  kisisel: "Kişisel",
  is: "İş",
  projeler: "Projeler",
};

/* ---------- Pano ---------- */
export function DashboardScreen({ navigation }: { navigation: ScreenNav }) {
  const { user } = useAuth();
  const [data, setData] = useState<{ tasks: Task[]; events: { id: string; title: string; start: string; end: string }[] } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ tasks: Task[]; events: { id: string; title: string; start: string; end: string }[] }>(
        `/dashboard?date=${todayISO()}`,
      );
      setData(res);
    } catch {
      /* pano boş kalır */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const hour = new Date().getHours();
  const greeting = hour < 11 ? "Günaydın" : hour < 18 ? "İyi günler" : "İyi akşamlar";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.hello}>
            {greeting}, {user?.name.split(" ")[0] ?? ""} 👋
          </Text>
          <Text style={styles.sub}>Bugün kendin için güzel bir gün planla.</Text>
        </View>
        <Pressable style={styles.bellWrap} onPress={() => navigation.navigate("Cards")}>
          <Text style={styles.bell}>🗂️</Text>
        </Pressable>
      </View>

      <FlatList
        data={data?.events ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={() => null}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={theme.brand} />}
        ListHeaderComponent={
          <Card>
            <Text style={styles.cardTitle}>Bugünün etkinlikleri</Text>
            {(data?.events.length ?? 0) === 0 ? (
              <Text style={styles.empty}>Bugün planlanmış etkinlik yok.</Text>
            ) : (
              (data?.events ?? []).map((ev) => (
                <View key={ev.id} style={styles.eventRow}>
                  <Text style={styles.eventTime}>{ev.start}</Text>
                  <Text style={styles.eventTitle}>{ev.title}</Text>
                </View>
              ))
            )}
          </Card>
        }
        ListFooterComponent={
          <Card>
            <Text style={styles.cardTitle}>Bugünün görevleri</Text>
            {(data?.tasks.length ?? 0) === 0 ? (
              <Text style={styles.empty}>Bugün görev yok — harika, ya da eklemeye ne dersin?</Text>
            ) : (
              (data?.tasks ?? []).map((task) => (
                <View key={task.id} style={styles.taskRow}>
                  <Text style={[styles.checkbox, task.completed && styles.checkboxDone]}>{task.completed ? "✓" : ""}</Text>
                  <Text style={[styles.taskTitle, task.completed && { color: theme.inkSoft, textDecorationLine: "line-through" }]}>
                    {task.title}
                  </Text>
                  <Text style={styles.taskCat}>{CATEGORY_LABEL[task.category] ?? ""}</Text>
                </View>
              ))
            )}
            <View style={{ height: 12 }} />
            <Button title="Görevlerim →" variant="ghost" onPress={() => navigation.navigate("Tasks")} />
          </Card>
        }
      />
    </SafeAreaView>
  );
}

/* ---------- Görevler ---------- */
export function TasksScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ tasks: Task[] }>("/tasks");
      setTasks(res.tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Görevler yüklenemedi.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const addTask = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await api.post("/tasks", { title: title.trim(), category: "kisisel", priority: "orta", dueDate: todayISO(), dueTime: null });
      setTitle("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Görev eklenemedi.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (task: Task) => {
    setTasks((cur) => cur.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t)));
    try {
      await api.post(`/tasks/${task.id}/toggle`);
    } catch {
      void load();
    }
  };

  const pending = tasks.filter((t) => !t.completed);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.pageTitle}>Görevlerim</Text>
      <View style={styles.addRow}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Yeni görev…"
          placeholderTextColor={theme.inkSoft}
          style={[styles.addInput, { flex: 1 }]}
          onSubmitEditing={addTask}
        />
        <Button title={busy ? "…" : "Ekle"} onPress={addTask} disabled={busy || !title.trim()} style={{ height: 48 }} />
      </View>
      <ErrorText>{error}</ErrorText>
      {error ? <View style={{ height: 10 }} /> : null}
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 8 }}
        refreshing={false}
        onRefresh={load}
        ListHeaderComponent={
          <Text style={styles.countLine}>
            {pending.length} bekleyen · {tasks.length - pending.length} tamamlandı
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable style={styles.taskCard} onPress={() => toggle(item)}>
            <Text style={[styles.checkbox, item.completed && styles.checkboxDone]}>{item.completed ? "✓" : ""}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.taskTitle, item.completed && { color: theme.inkSoft, textDecorationLine: "line-through" }]}>
                {item.title}
              </Text>
              <Text style={styles.taskMeta}>
                {CATEGORY_LABEL[item.category] ?? item.category}
                {item.dueDate ? ` · ${item.dueDate}` : ""}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

/* ---------- Çalışma Kartları ---------- */
export function CardsScreen() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [openDeck, setOpenDeck] = useState<{ title: string; items: CardItem[] } | null>(null);
  const [flipped, setFlipped] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ decks: Deck[] }>("/cards");
      setDecks(res.decks);
    } catch {
      /* sessiz */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openDeckDetail = async (deck: Deck) => {
    const res = await api.get<{ deck: Deck; items: CardItem[] }>(`/cards/${deck.id}`);
    setOpenDeck({ title: res.deck.title, items: res.items });
    setFlipped(null);
  };

  if (openDeck) {
    const current = openDeck.items.find((i) => i.id === flipped) ?? null;
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <Text style={styles.pageTitle}>{openDeck.title}</Text>
        <Text style={styles.sub}>Karta dokun → çevirsin. Yeni kartlar için web'den PDF/fotoğraf yükleyebilirsin.</Text>
        <FlatList
          data={openDeck.items}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 10, marginBottom: 10 }}
          contentContainerStyle={{ padding: 16 }}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.flipCard, { backgroundColor: current?.id === item.id ? theme.brand : theme.surface }]}
              onPress={() => setFlipped(current?.id === item.id ? null : item.id)}
            >
              <Text style={{ fontSize: 10.5, fontWeight: "700", color: current?.id === item.id ? "#fff" : theme.brand, marginBottom: 6 }}>
                {current?.id === item.id ? "YANIT" : "SORU"}
              </Text>
              <Text style={{ fontSize: 13, color: current?.id === item.id ? "#fff" : theme.ink, lineHeight: 19 }}>
                {current?.id === item.id ? item.back : item.front}
              </Text>
            </Pressable>
          )}
          ListFooterComponent={
            <Button title="← Destelere dön" variant="ghost" onPress={() => setOpenDeck(null)} />
          }
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.pageTitle}>Çalışma Kartları</Text>
      <Text style={styles.sub}>Kart destelerin — karta dokun, çevirsin.</Text>
      <FlatList
        data={decks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        onRefresh={load}
        refreshing={false}
        ListEmptyComponent={<Text style={styles.empty}>Henüz desten yok. Web'den (quby.si) PDF veya fotoğraf yükleyerek üretebilirsin.</Text>}
        renderItem={({ item }) => (
          <Pressable style={styles.deckCard} onPress={() => void openDeckDetail(item)}>
            <Text style={{ fontSize: 20 }}>🗂️</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.deckTitle}>{item.title}</Text>
              <Text style={styles.taskMeta}>
                {item.count} kart · {item.createdAt.slice(0, 10)}
              </Text>
            </View>
            <Text style={{ color: theme.brand, fontSize: 20 }}>›</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

/* ---------- Ayarlar ---------- */
export function SettingsScreen({ navigation }: { navigation: ScreenNav }) {
  const { user, logout } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const deleteAccount = async () => {
    setError(null);
    try {
      await api.del("/auth/me", { password });
      await logout();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Silme başarısız.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Text style={styles.pageTitle}>Ayarlar</Text>
      <View style={{ padding: 16, gap: 12 }}>
        <Card>
          <Text style={styles.cardTitle}>{user?.name}</Text>
          <Text style={styles.taskMeta}>{user?.email}</Text>
          <View style={{ height: 10 }} />
          <Text style={styles.planBadge}>{user?.planLabel} plan</Text>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Planını yönet</Text>
          <Text style={styles.taskMeta}>
            Pro/Max satın alma ve plan değişikliği için quby.si web sitesini ziyaret et.
          </Text>
          <View style={{ height: 10 }} />
          <Button title="quby.si'yi aç" variant="ghost" onPress={() => navigation.navigate("Dashboard")} />
        </Card>

        <Button title="Çıkış yap" variant="ghost" onPress={() => void logout()} />

        <Card>
          <Text style={[styles.cardTitle, { color: theme.coral }]}>Hesabımı sil</Text>
          <Text style={styles.taskMeta}>
            Hesabını ve tüm verilerini (görevler, notlar, kartlar, dosyalar) kalıcı olarak siler. Geri alınamaz.
          </Text>
          {message ? <Text style={styles.info}>{message}</Text> : null}
          <ErrorText>{error}</ErrorText>
          <View style={{ height: 10 }} />
          {confirming ? (
            <>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Şifreni doğrulamak için gir"
                placeholderTextColor={theme.inkSoft}
                secureTextEntry
                style={styles.addInput}
              />
              <View style={{ height: 10 }} />
              <Button title="Evet, hesabımı kalıcı olarak sil" variant="danger" onPress={() => void deleteAccount()} disabled={!password} />
              <View style={{ height: 8 }} />
              <Button title="Vazgeç" variant="ghost" onPress={() => setConfirming(false)} />
            </>
          ) : (
            <Button title="Hesabımı sil…" variant="danger" onPress={() => setConfirming(true)} />
          )}
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.canvas },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12 },
  bellWrap: { padding: 8 },
  bell: { fontSize: 22 },
  hello: { fontSize: 22, fontWeight: "700", color: theme.ink },
  pageTitle: { fontSize: 22, fontWeight: "700", color: theme.ink, padding: 16, paddingBottom: 4 },
  sub: { fontSize: 13, color: theme.inkSoft, paddingHorizontal: 16, paddingBottom: 8 },
  cardTitle: { fontSize: 15.5, fontWeight: "700", color: theme.ink, marginBottom: 6 },
  empty: { fontSize: 13.5, color: theme.inkSoft, lineHeight: 20 },
  info: { fontSize: 13.5, color: theme.success, marginTop: 8 },
  eventRow: { flexDirection: "row", gap: 12, paddingVertical: 7, alignItems: "center" },
  eventTime: { fontSize: 13, fontWeight: "700", color: theme.brandDark, width: 46 },
  eventTitle: { fontSize: 14.5, color: theme.ink, flex: 1 },
  taskRow: { flexDirection: "row", gap: 10, paddingVertical: 7, alignItems: "center" },
  taskCard: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: theme.surface, borderRadius: 14, borderWidth: 1, borderColor: theme.line, padding: 14 },
  checkbox: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.6, borderColor: theme.brand, color: "#fff", textAlign: "center", lineHeight: 20, fontSize: 13, fontWeight: "800", overflow: "hidden" },
  checkboxDone: { backgroundColor: theme.brand },
  taskTitle: { fontSize: 14.5, color: theme.ink, flex: 1 },
  taskMeta: { fontSize: 12, color: theme.inkSoft, marginTop: 2 },
  taskCat: { fontSize: 11.5, color: theme.inkSoft, backgroundColor: theme.surface2, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, overflow: "hidden" },
  countLine: { fontSize: 12.5, color: theme.inkSoft, marginBottom: 4 },
  addRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, paddingTop: 8 },
  addInput: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, paddingHorizontal: 14, fontSize: 14.5, color: theme.ink },
  deckCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: theme.surface, borderRadius: 14, borderWidth: 1, borderColor: theme.line, padding: 14 },
  deckTitle: { fontSize: 14.5, fontWeight: "600", color: theme.ink, flex: 1 },
  flipCard: { flex: 1, borderRadius: 14, borderWidth: 1, borderColor: theme.line, padding: 12, minHeight: 110 },
  planBadge: { alignSelf: "flex-start", backgroundColor: theme.surface2, color: theme.brandDark, fontWeight: "700", fontSize: 12, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
});
