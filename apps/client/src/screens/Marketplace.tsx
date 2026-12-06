import { theme } from "../theme";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useEffect, useState, useRef } from "react";
import {
  ActivityIndicator,
  Linking,
  Share,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { router, useLocalSearchParams, usePathname } from "expo-router";
import { Image } from "expo-image";
import { useResource } from "../useResource";
import { StatusBar } from "expo-status-bar";
import { createClient, Session } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, Barber, Booking, Service } from "../api";
const auth =
  process.env.EXPO_PUBLIC_SUPABASE_URL &&
  (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY)
    ? createClient(
        process.env.EXPO_PUBLIC_SUPABASE_URL,
        (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY)!,
        {
          auth: {
            storage: AsyncStorage,
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: Platform.OS === "web",
          },
        },
      )
    : null;
const categories = [
  "All cuts",
  "Skin fade",
  "Classic cut",
  "Beard trim",
  "Kids cut",
];
const tomorrow = () =>
  new Date(Date.now() + 86400000 + 7200000).toISOString().slice(0, 10);
const time = (t: string) =>
  new Date(t).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Harare",
  });
function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        s.button,
        secondary && s.secondary,
        disabled && { opacity: 0.45 },
      ]}
    >
      <Text style={[s.buttonText, secondary && { color: theme.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}
export default function App() {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const searchY = useRef(0);
  const wide = useWindowDimensions().width > 850;
  const pathname = usePathname();
  const { barber: rebookBarber, rebook } = useLocalSearchParams<{
    barber?: string;
    rebook?: string;
  }>();
  const tab =
    pathname === "/appointments"
      ? "Appointments"
      : pathname === "/account"
        ? "Account"
        : "Explore";
  const setTab = (value: string) =>
    router.navigate(
      value === "Appointments"
        ? "/appointments"
        : value === "Account"
          ? "/account"
          : "/",
    );
  const [category, setCategory] = useState("All cuts"),
    [budget, setBudget] = useState("Any price"),
    [error, setError] = useState(""),
    [session, setSession] = useState<Session | null>(null),
    [coords, setCoords] = useState({ lat: -17.805, lng: 31.045 }),
    [place, setPlace] = useState("Central Harare"),
    [selected, setSelected] = useState<Barber | null>(null),
    [service, setService] = useState<Service | null>(null),
    [date, setDate] = useState(tomorrow()),
    [slot, setSlot] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [authMessage, setAuthMessage] = useState("");
  const token = session?.access_token;
  const [radius, setRadius] = useState(20),
    [appointmentView, setAppointmentView] = useState("Upcoming");

  const [revision, setRevision] = useState(0),
    [search, setSearch] = useState(""),
    [sort, setSort] = useState("Nearest"),
    [favourites, setFavourites] = useState<string[]>([]),
    [savedOnly, setSavedOnly] = useState(false),
    [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const health = useResource<{ mode: string } | null>(
    "/health",
    null,
    undefined,
    revision,
  );
  const mode = health.data?.mode ?? "";
  const [todayNow, setTodayNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setTodayNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const query = new URLSearchParams({
    radius: String(radius),
    lat: String(coords.lat),
    lng: String(coords.lng),
    maxPrice: budget === "Any price" ? "1000" : budget.slice(1),
    ...(category === "All cuts" ? {} : { service: category }),
  });
  const discovery = useResource<Barber[]>(
    "/barbers?" + query,
    [],
    undefined,
    revision,
  );
  const loading = discovery.loading;
  const barbers = discovery.data
    .filter(
      (b) =>
        (!savedOnly || favourites.includes(b.id)) &&
        [b.name, b.shop, b.area]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Price"
        ? Math.min(...a.services.map((s) => s.price)) -
          Math.min(...b.services.map((s) => s.price))
        : sort === "Rating"
          ? (b.rating ?? 0) - (a.rating ?? 0)
          : a.distance - b.distance,
    );
  const availability = useResource<string[]>(
    selected && service
      ? "/barbers/" +
          selected.id +
          "/availability?" +
          new URLSearchParams({ date, service: service.name })
      : null,
    [],
    undefined,
    revision,
  );
  const slots = availability.data,
    slotsLoading = availability.loading;
  const appointments = useResource<Booking[]>(
    tab === "Appointments" && (mode === "demo" || session) ? "/bookings" : null,
    [],
    token,
    revision,
  );
  const allBookings = appointments.data;
  const upcoming = allBookings
    .filter((b) => b.status === "confirmed" && +new Date(b.start) > todayNow)
    .sort((a, b) => +new Date(a.start) - +new Date(b.start));
  const bookings =
    appointmentView === "Upcoming"
      ? upcoming
      : allBookings
          .filter(
            (b) => b.status !== "confirmed" || +new Date(b.start) <= todayNow,
          )
          .sort((a, b) => +new Date(b.start) - +new Date(a.start));
  const history = async () => {
    setRevision((r) => r + 1);
  };
  useEffect(() => {
    AsyncStorage.getItem("topcut-favourites")
      .then((v) => {
        if (v)
          try {
            const parsed: unknown = JSON.parse(v);
            if (Array.isArray(parsed))
              setFavourites(
                parsed
                  .filter((id): id is string => typeof id === "string")
                  .slice(0, 100),
              );
          } catch {}
      })
      .catch(() => {});
  }, []);
  const [appliedRebook, setAppliedRebook] = useState<string | undefined>();
  if (
    typeof rebookBarber === "string" &&
    rebookBarber &&
    appliedRebook !== (rebook ?? rebookBarber)
  ) {
    setAppliedRebook(rebook ?? rebookBarber);
    setSearch(rebookBarber);
    setCategory("All cuts");
    setBudget("Any price");
    setSavedOnly(false);
  }
  function favourite(id: string) {
    const next = favourites.includes(id)
      ? favourites.filter((x) => x !== id)
      : [...favourites, id];
    setFavourites(next);
    AsyncStorage.setItem("topcut-favourites", JSON.stringify(next)).catch(
      () => {},
    );
  }
  const requestError =
    error ||
    health.error ||
    discovery.error ||
    availability.error ||
    appointments.error;

  useEffect(() => {
    if (!auth) return;
    auth.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = auth.auth.onAuthStateChange((_e, v) => setSession(v));
    return () => data.subscription.unsubscribe();
  }, []);
  async function locate() {
    setError("");
    try {
      const Location = await import("expo-location");
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted")
        throw Error(
          "Location was declined. Choose a Harare area below instead.",
        );
      const p = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
      setPlace("Your location");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function book() {
    if (!selected || !service || !slot || !slots.includes(slot) || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await api(
        "/bookings",
        {
          method: "POST",
          body: JSON.stringify({
            barberId: selected.id,
            service: service.name,
            start: slot,
          }),
        },
        token,
      );
      setSelected(null);
      setAppointmentView("Upcoming");
      setTab("Appointments");
      await history();
    } catch (e) {
      setRevision((r) => r + 1);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function authenticate(signup = false) {
    if (!auth) return;
    setBusy(true);
    setAuthMessage("");
    try {
      const { error } = signup
        ? await auth.auth.signUp({ email, password })
        : await auth.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (signup)
        setAuthMessage(
          "Account created. Check your email to confirm before signing in.",
        );
    } catch (e) {
      setAuthMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const signin = (
    <View style={s.panel}>
      <Text style={s.cardTitle}>Your next good haircut starts here</Text>
      <Text style={s.muted}>Sign in to book and manage appointments.</Text>
      <TextInput
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        accessibilityLabel="Email"
        style={s.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email address"
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        placeholderTextColor={theme.muted}
        selectionColor={theme.accent}
        accessibilityLabel="Password"
        style={s.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        secureTextEntry
      />
      {!!authMessage && <Text style={s.notice}>{authMessage}</Text>}
      {auth ? (
        <View style={s.row}>
          <Button
            label="Sign in"
            onPress={() => authenticate()}
            disabled={busy || !email || password.length < 8}
          />
          <Button
            label="Create account"
            secondary
            onPress={() => authenticate(true)}
            disabled={busy || !email || password.length < 8}
          />
        </View>
      ) : (
        <Text style={s.notice}>
          Connect Supabase to enable accounts. You can try bookings in demo
          mode.
        </Text>
      )}
    </View>
  );
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="light" />
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
      >
        <View style={s.nav}>
          <Pressable onPress={() => setTab("Explore")}>
            <Text style={s.logo}>
              Top Cut<Text style={{ color: theme.accent }}> ●</Text>
            </Text>
          </Pressable>
          <View style={s.row}>
            {["Explore", "Appointments", "Account"].map((t) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t }}
                key={t}
                onPress={() => {
                  setTab(t);
                  setError("");
                }}
                style={[s.navItem, tab === t && s.activeNav]}
              >
                <Text
                  style={{
                    color: tab === t ? theme.accent : theme.muted,
                    fontWeight: "600",
                  }}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        {mode === "demo" && (
          <View style={s.demo}>
            <Text style={s.demoText}>
              DEMO · Sample profiles · Your private test bookings reset on
              restart
            </Text>
          </View>
        )}
        {tab === "Explore" && (
          <>
            <View
              style={[
                s.hero,
                wide && { flexDirection: "row", alignItems: "center" },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.eyebrow}>GOOD HAIR DAYS START LOCAL</Text>
                <Text style={[s.headline, { fontSize: wide ? 62 : 43 }]}>
                  Your style.{"\n"}Your barber.{"\n"}Right nearby.
                </Text>
                <Text style={s.subtitle}>
                  Find a fresh cut that fits your look and your budget. Compare
                  local barbers and make time for yourself.
                </Text>
                <Text style={s.small}>● Free to find. Free to book.</Text>
                <Button
                  label="Explore local barbers ↓"
                  onPress={() =>
                    scrollRef.current?.scrollTo({
                      y: searchY.current,
                      animated: true,
                    })
                  }
                />
              </View>
              <View style={[s.heroGallery, { width: wide ? "48%" : "100%" }]}>
                <View style={[s.heroPhoto, { height: wide ? 330 : 290 }]}>
                  <Image
                    source={require("../../assets/hero-harare-editorial.webp")}
                    style={{ width: "100%", height: "100%" }}
                    contentFit="cover"
                    priority="high"
                    cachePolicy="memory-disk"
                    accessibilityLabel="Illustrative Zimbabwean barber carefully giving a customer a fade haircut"
                  />
                  <View style={s.photoCaption}>
                    <Text style={{ color: theme.text, fontWeight: "700" }}>
                      Good people. Great cuts.
                    </Text>
                    <Text style={{ color: theme.muted, fontSize: 12 }}>
                      Find your chair in the neighbourhood.
                    </Text>
                  </View>
                </View>
                <View style={s.heroDetails}>
                  <View style={s.heroDetailTile}>
                    <Image
                      source={require("../../assets/hero-fade-detail.webp")}
                      style={s.heroDetailImage}
                      contentFit="cover"
                      contentPosition="center"
                      cachePolicy="memory-disk"
                      accessibilityLabel="Illustrative close-up of a precise textured fade haircut"
                    />
                    <Text style={s.heroDetailLabel}>THE FINISHING TOUCH</Text>
                  </View>
                  <View style={s.heroDetailTile}>
                    <Image
                      source={require("../../assets/zim-haircut-detail.webp")}
                      style={s.heroDetailImage}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      accessibilityLabel="Illustrative everyday haircut in a Zimbabwean neighbourhood shop"
                    />
                    <Text style={s.heroDetailLabel}>YOUR LOCAL CONNECTION</Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={s.steps}>
              {[
                ["01", "Find your style", "Choose a haircut and a budget."],
                ["02", "Choose your barber", "Compare talent close to you."],
                ["03", "Book your chair", "Pick a time that works for you."],
              ].map(([n, title, body]) => (
                <View key={n} style={{ flex: 1, minWidth: 180 }}>
                  <Text style={s.eyebrow}>{n}</Text>
                  <Text style={s.cardTitle}>{title}</Text>
                  <Text style={s.muted}>{body}</Text>
                </View>
              ))}
            </View>
            <View
              style={s.searchPanel}
              onLayout={(event) => {
                searchY.current = event.nativeEvent.layout.y;
              }}
            >
              <View
                style={[
                  s.row,
                  { justifyContent: "space-between", flexWrap: "wrap" },
                ]}
              >
                <View>
                  <Text style={s.label}>SEARCHING NEAR</Text>
                  <Text style={s.location}>⌖ {place}</Text>
                </View>
                <Button label="Use my location" secondary onPress={locate} />
              </View>
              <View style={[s.row, { flexWrap: "wrap", marginTop: 14 }]}>
                {[
                  { name: "Central Harare", lat: -17.805, lng: 31.045 },
                  { name: "Avondale", lat: -17.79, lng: 31.033 },
                  { name: "Borrowdale", lat: -17.759, lng: 31.089 },
                ].map((a) => (
                  <Pressable
                    key={a.name}
                    onPress={() => {
                      setCoords({ lat: a.lat, lng: a.lng });
                      setPlace(a.name);
                    }}
                  >
                    <Text
                      style={[
                        s.small,
                        { textDecorationLine: "underline", paddingVertical: 6 },
                      ]}
                    >
                      {a.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={[s.row, { flexWrap: "wrap", marginTop: 16 }]}>
              <Text style={s.muted}>Search distance</Text>
              {[5, 10, 20, 50].map((km) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: radius === km }}
                  key={km}
                  onPress={() => setRadius(km)}
                  style={[s.pill, radius === km && s.pillActive]}
                >
                  <Text
                    style={{
                      color: radius === km ? theme.accentInk : theme.text,
                    }}
                  >
                    {km} km
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              placeholderTextColor={theme.muted}
              selectionColor={theme.accent}
              style={[s.input, { marginTop: 24 }]}
              accessibilityLabel="Search barber shop or area"
              placeholder="Search by barber, shop or neighbourhood"
              value={search}
              onChangeText={setSearch}
            />
            <View style={[s.row, { flexWrap: "wrap", marginTop: 12 }]}>
              {["Nearest", "Price", "Rating"].map((option) => (
                <Pressable
                  key={option}
                  onPress={() => setSort(option)}
                  style={[s.pill, sort === option && s.pillActive]}
                >
                  <Text
                    style={{
                      color: sort === option ? theme.accentInk : theme.text,
                    }}
                  >
                    Sort by {option.toLowerCase()}
                  </Text>
                </Pressable>
              ))}
              <Button
                label={savedOnly ? "♥ Saved barbers" : "♡ Saved barbers"}
                secondary
                onPress={() => setSavedOnly(!savedOnly)}
              />
            </View>
            <View
              style={[
                s.sectionTop,
                wide && { flexDirection: "row", alignItems: "center" },
              ]}
            >
              <View>
                <Text style={s.sectionTitle}>
                  Find your next favourite barber
                </Text>
                <Text style={s.muted}>
                  {barbers.length} matching{" "}
                  {barbers.length === 1 ? "barber" : "barbers"} · within{" "}
                  {radius} km · USD
                </Text>
              </View>
              <View style={[s.row, { flexWrap: "wrap" }]}>
                {["Any price", "$5", "$10", "$15"].map((v) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: budget === v }}
                    key={v}
                    onPress={() => setBudget(v)}
                    style={[s.pill, budget === v && s.pillActive]}
                  >
                    <Text
                      style={{
                        color: budget === v ? theme.accentInk : theme.text,
                      }}
                    >
                      {v === "Any price" ? v : `Up to ${v}`}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 9, marginBottom: 24 }}
            >
              {categories.map((c, i) => (
                <Pressable
                  key={c}
                  onPress={() => setCategory(c)}
                  style={[s.category, category === c && s.categoryActive]}
                >
                  <Text style={s.categoryText}>
                    {["✂", "◒", "⌁", "≋", "☺"][i]} {c}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            {loading ? (
              <ActivityIndicator size="large" color={theme.accent} />
            ) : (
              <View style={s.grid}>
                {barbers.map((b) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`View ${b.name} at ${b.shop}`}
                    key={b.id}
                    onPress={() => {
                      setSelected(b);
                      setService(b.services[0]);
                      setSlot("");
                      setMessage("");
                    }}
                    style={[s.card, { width: wide ? "48%" : "100%" }]}
                  >
                    <View
                      style={[s.portrait, { backgroundColor: theme.raised }]}
                    >
                      <Text style={s.portraitInitials}>{b.initials}</Text>
                      <View style={s.distance}>
                        <Text style={s.small}>
                          {b.distance.toFixed(1)} km away
                        </Text>
                      </View>
                    </View>
                    <View style={s.cardBody}>
                      <View
                        style={[s.row, { justifyContent: "space-between" }]}
                      >
                        <Text style={s.cardTitle}>{b.shop}</Text>
                        <Pressable
                          accessibilityLabel={
                            favourites.includes(b.id)
                              ? "Remove saved barber"
                              : "Save barber"
                          }
                          onPress={(event) => {
                            event.stopPropagation();
                            favourite(b.id);
                          }}
                          style={{ padding: 10 }}
                        >
                          <Text style={{ fontSize: 22, color: theme.muted }}>
                            {favourites.includes(b.id) ? "♥" : "♡"}
                          </Text>
                        </Pressable>
                        <Text style={s.rating}>
                          {b.rating ? `★ ${b.rating}` : "New"}
                        </Text>
                      </View>
                      <Text style={s.muted}>
                        {b.name} · {b.area}
                      </Text>
                      <Text numberOfLines={2} style={s.bio}>
                        {b.bio}
                      </Text>
                      <View
                        style={[s.row, { justifyContent: "space-between" }]}
                      >
                        <Text style={s.price}>
                          From ${Math.min(...b.services.map((x) => x.price))}
                        </Text>
                        <Text style={s.link}>View & book ↗</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
            {!loading && !barbers.length && !error && (
              <View style={s.panel}>
                <Text style={s.cardTitle}>No matching barbers nearby</Text>
                <Text style={s.muted}>
                  Try another haircut, budget or area. You can also widen the
                  search distance.
                </Text>
                <Button
                  label="Reset filters"
                  secondary
                  onPress={() => {
                    setCategory("All cuts");
                    setBudget("Any price");
                    setSearch("");
                    setSavedOnly(false);
                    setRadius(20);
                  }}
                />
              </View>
            )}
            <View style={s.providerBanner}>
              <Image
                source={require("../../assets/zim-haircut-detail.webp")}
                style={{
                  width: "100%",
                  height: 240,
                  borderRadius: 12,
                  marginBottom: 20,
                }}
                contentFit="cover"
                cachePolicy="memory-disk"
                accessibilityLabel="Illustrative Zimbabwean neighbourhood barber giving a customer a fade haircut"
              />
              <Text style={s.cardTitle}>Built for the neighbourhood.</Text>
              <Text style={s.muted}>
                Provider subscriptions keep customer bookings free. Barber
                onboarding is coming in the next release.
              </Text>
            </View>
          </>
        )}
        {tab === "Appointments" && (
          <View style={s.content}>
            <Text style={s.sectionTitle}>Your appointments</Text>
            <Text style={s.muted}>All times are shown in Harare time.</Text>
            <View style={[s.row, { flexWrap: "wrap", marginVertical: 16 }]}>
              {["Upcoming", "History"].map((view) => (
                <Pressable
                  key={view}
                  accessibilityRole="button"
                  accessibilityState={{ selected: appointmentView === view }}
                  onPress={() => setAppointmentView(view)}
                  style={[s.pill, appointmentView === view && s.pillActive]}
                >
                  <Text
                    style={{
                      color:
                        appointmentView === view ? theme.accentInk : theme.text,
                    }}
                  >
                    {view}
                    {view === "Upcoming" ? " (" + upcoming.length + ")" : ""}
                  </Text>
                </Pressable>
              ))}
              <Button
                label="Refresh"
                secondary
                onPress={() => setRevision((r) => r + 1)}
              />
            </View>
            {health.loading || appointments.loading ? (
              <View style={s.panel}>
                <ActivityIndicator color={theme.accent} />
                <Text style={s.muted}>Loading your appointments…</Text>
              </View>
            ) : mode !== "demo" && !session ? (
              signin
            ) : !bookings.length ? (
              <View style={s.panel}>
                <Text style={s.cardTitle}>A fresh start awaits</Text>
                <Text style={s.muted}>
                  {appointmentView === "Upcoming"
                    ? "Your next booked haircut will appear here."
                    : "Past and cancelled appointments will appear here."}
                </Text>
                <Button
                  label="Find a barber"
                  onPress={() => setTab("Explore")}
                />
              </View>
            ) : (
              bookings.map((b) => (
                <View key={b.id} style={s.panel}>
                  <View
                    style={[
                      s.row,
                      { justifyContent: "space-between", flexWrap: "wrap" },
                    ]}
                  >
                    <Text style={s.cardTitle}>{b.shop}</Text>
                    <Text style={s.badge}>{b.status.toUpperCase()}</Text>
                  </View>
                  <Text style={s.bio}>
                    {b.service} with {b.barberName}
                  </Text>
                  <Text style={s.muted}>
                    {new Date(b.start).toLocaleDateString("en-GB", {
                      timeZone: "Africa/Harare",
                    })}{" "}
                    at {time(b.start)} · ${b.price} {b.currency}
                  </Text>
                  <Button
                    label="Book this barber again"
                    secondary
                    onPress={() => {
                      router.navigate({
                        pathname: "/",
                        params: {
                          barber: b.barberName,
                          rebook: String(Date.now()),
                        },
                      });
                    }}
                  />
                  <Button
                    label="Add to calendar"
                    disabled={
                      b.status !== "confirmed" || +new Date(b.start) <= todayNow
                    }
                    secondary
                    onPress={() => {
                      const stamp = (value: string) =>
                        new Date(value)
                          .toISOString()
                          .replace(/[-:]/g, "")
                          .replace(/\.\d{3}Z$/, "Z");
                      Linking.openURL(
                        "https://calendar.google.com/calendar/render?" +
                          new URLSearchParams({
                            action: "TEMPLATE",
                            text: b.service + " at " + b.shop,
                            dates: stamp(b.start) + "/" + stamp(b.end),
                            details:
                              "Booked with " +
                              b.barberName +
                              " through Top Cut. Check your appointment in the app.",
                            location: b.shop,
                          }),
                      );
                    }}
                  />
                  {b.status === "confirmed" &&
                    +new Date(b.start) > todayNow && (
                      <Button
                        label="Cancel appointment"
                        secondary
                        disabled={busy}
                        onPress={() => setCancelTarget(b)}
                      />
                    )}
                </View>
              ))
            )}
          </View>
        )}
        {tab === "Account" && (
          <View style={s.content}>
            <Text style={s.sectionTitle}>Your account</Text>
            {session ? (
              <View style={s.panel}>
                <Text style={s.cardTitle}>{session.user.email}</Text>
                <Button
                  label="Sign out"
                  secondary
                  onPress={() => {
                    auth?.auth.signOut();
                    setRevision((r) => r + 1);
                  }}
                />
              </View>
            ) : (
              signin
            )}
          </View>
        )}
        {!!requestError && (
          <View style={s.notice}>
            <Text accessibilityRole="alert" style={{ color: theme.noticeText }}>
              {requestError}
            </Text>
            <Button
              label="Try again"
              secondary
              onPress={() => {
                setError("");
                setRevision((r) => r + 1);
              }}
            />
          </View>
        )}
        <View style={s.footer}>
          <Text style={s.logo}>Top Cut ●</Text>
          <Text style={s.small}>A good cut. A local connection.</Text>
          <Text style={s.small}>
            Built for your neighbourhood · Harare pilot
          </Text>
        </View>
      </ScrollView>
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={s.overlay}>
          <ScrollView
            contentContainerStyle={s.modalScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={s.modal}>
              <View style={[s.row, { justifyContent: "space-between" }]}>
                <Text style={s.eyebrow}>YOUR NEXT CUT</Text>
                <Button
                  label="Close"
                  secondary
                  onPress={() => setSelected(null)}
                />
              </View>
              <Text style={s.sectionTitle}>{selected?.shop}</Text>
              <Button
                label="Share barber"
                secondary
                onPress={() => {
                  if (selected)
                    Share.share({
                      message:
                        selected.shop +
                        " in " +
                        selected.area +
                        " — find " +
                        selected.name +
                        " on Top Cut: https://top-cut.onrender.com",
                    });
                }}
              />
              <Text style={s.muted}>
                {selected?.name} · {selected?.area}
              </Text>
              <Text style={s.bio}>{selected?.bio}</Text>
              <Button
                label="Open shop area in maps"
                secondary
                onPress={() => {
                  if (selected)
                    Linking.openURL(
                      `https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`,
                    );
                }}
              />
              <Text style={s.label}>CHOOSE YOUR SERVICE</Text>
              {selected?.services.map((v) => (
                <Pressable
                  key={v.name}
                  onPress={() => {
                    setService(v);
                    setSlot("");
                  }}
                  style={[
                    s.service,
                    service?.name === v.name && s.serviceActive,
                  ]}
                >
                  <Text style={s.categoryText}>
                    {v.name} · {v.duration} min
                  </Text>
                  <Text style={s.price}>${v.price}</Text>
                </Pressable>
              ))}
              <Text style={s.label}>CHOOSE YOUR DAY</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {Array.from({ length: 14 }, (_, i) =>
                  new Date(todayNow + (i + 1) * 86400000 + 7200000)
                    .toISOString()
                    .slice(0, 10),
                ).map((day) => (
                  <Pressable
                    key={day}
                    onPress={() => {
                      setDate(day);
                      setSlot("");
                    }}
                    style={[s.pill, date === day && s.pillActive]}
                  >
                    <Text
                      style={{
                        color: date === day ? theme.accentInk : theme.text,
                      }}
                    >
                      {new Date(day + "T12:00:00Z").toLocaleDateString(
                        "en-GB",
                        {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          timeZone: "Africa/Harare",
                        },
                      )}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={s.label}>OR ENTER A DATE · YYYY-MM-DD</Text>
              <TextInput
                placeholderTextColor={theme.muted}
                selectionColor={theme.accent}
                accessibilityLabel="Appointment date YYYY-MM-DD"
                style={s.input}
                value={date}
                onChangeText={(value) => {
                  setDate(value);
                  setSlot("");
                }}
                placeholder="YYYY-MM-DD"
              />
              <Text style={s.label}>AVAILABLE TIMES · HARARE</Text>
              {slotsLoading ? (
                <ActivityIndicator />
              ) : (
                <View style={[s.row, { flexWrap: "wrap" }]}>
                  {slots.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setSlot(t)}
                      style={[s.pill, t === slot && s.pillActive]}
                    >
                      <Text
                        style={{
                          color: t === slot ? theme.accentInk : theme.text,
                        }}
                      >
                        {time(t)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {!slotsLoading && !slots.length && (
                <Text style={s.muted}>
                  No available times. Try another date.
                </Text>
              )}
              {!!availability.error && (
                <Text accessibilityRole="alert" style={s.notice}>
                  {availability.error}
                </Text>
              )}
              {!!message && (
                <Text accessibilityRole="alert" style={s.notice}>
                  {message}
                </Text>
              )}
              <Text style={s.bio}>
                {mode === "demo"
                  ? "Demo booking only. No real barber is notified."
                  : "Pay the barber at the shop. Cancel any time before the appointment starts."}
              </Text>
              {mode === "demo" || session ? (
                <Button
                  label={
                    busy
                      ? "Booking…"
                      : `Confirm appointment${service ? ` · $${service.price}` : ""}`
                  }
                  disabled={!slot || !slots.includes(slot) || busy}
                  onPress={book}
                />
              ) : (
                <Button
                  label="Sign in to book"
                  onPress={() => {
                    setSelected(null);
                    setTab("Account");
                  }}
                />
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>
      <Modal
        transparent
        visible={!!cancelTarget}
        onRequestClose={() => setCancelTarget(null)}
        animationType="fade"
      >
        <View style={[s.overlay, { justifyContent: "center", padding: 24 }]}>
          <View style={s.modal}>
            <Text style={s.sectionTitle}>Cancel this appointment?</Text>
            <Text style={s.bio}>
              Your reserved time at {cancelTarget?.shop} will become available
              for someone else.
            </Text>
            <Button
              label="Keep appointment"
              onPress={() => setCancelTarget(null)}
            />
            <Button
              label={busy ? "Cancelling…" : "Yes, cancel appointment"}
              secondary
              disabled={busy}
              onPress={async () => {
                if (!cancelTarget) return;
                setBusy(true);
                try {
                  await api(
                    "/bookings/" + cancelTarget.id + "/cancel",
                    { method: "POST" },
                    token,
                  );
                  setCancelTarget(null);
                  await history();
                } catch (e) {
                  setError((e as Error).message);
                  setCancelTarget(null);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.background },
  page: {
    maxWidth: 1220,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 24,
  },
  nav: {
    paddingVertical: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 16,
  },
  logo: {
    fontSize: 29,
    fontWeight: "800",
    letterSpacing: -1.5,
    color: theme.text,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  navItem: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  activeNav: { backgroundColor: theme.selected },
  demo: { padding: 10, backgroundColor: theme.notice, borderRadius: 8 },
  demoText: {
    fontSize: 11,
    color: theme.noticeText,
    textAlign: "center",
    letterSpacing: 0.6,
  },
  hero: { paddingVertical: 44, gap: 30 },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    color: theme.accent,
    marginBottom: 16,
  },
  headline: { fontWeight: "800", letterSpacing: -2.8, color: theme.text },
  subtitle: {
    fontSize: 16,
    lineHeight: 25,
    color: theme.muted,
    maxWidth: 490,
    marginTop: 20,
    marginBottom: 20,
  },
  small: { fontSize: 12, color: theme.muted },
  heroPhoto: {
    height: 440,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: theme.raised,
  },
  heroGallery: { gap: 12 },
  heroDetails: { flexDirection: "row", gap: 12 },
  heroDetailTile: {
    flex: 1,
    backgroundColor: theme.surface,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.border,
  },
  heroDetailImage: { height: 140, width: "100%" },
  heroDetailLabel: {
    color: theme.muted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    padding: 12,
  },
  photoCaption: {
    position: "absolute",
    bottom: 18,
    left: 18,
    right: 18,
    padding: 18,
    borderRadius: 12,
    backgroundColor: theme.overlay,
    gap: 5,
  },
  steps: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 24,
    paddingVertical: 26,
    marginBottom: 16,
  },
  heroArt: {
    minHeight: 320,
    backgroundColor: theme.raised,
    borderTopLeftRadius: 130,
    borderTopRightRadius: 130,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    alignItems: "center",
    padding: 27,
    justifyContent: "space-between",
  },
  artEyebrow: {
    fontSize: 9,
    letterSpacing: 2,
    color: theme.accent,
    marginTop: 22,
  },
  scissors: { fontSize: 96, color: theme.text },
  artTitle: {
    fontSize: 26,
    fontWeight: "600",
    textAlign: "center",
    color: theme.text,
  },
  artFoot: {
    fontSize: 8,
    letterSpacing: 1.4,
    color: theme.accent,
    marginTop: 20,
  },
  searchPanel: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 14,
    padding: 22,
  },
  label: {
    fontSize: 10,
    letterSpacing: 1.3,
    fontWeight: "700",
    color: theme.muted,
    marginTop: 12,
    marginBottom: 10,
  },
  location: { fontSize: 18, fontWeight: "600", color: theme.text },
  button: {
    minHeight: 48,
    backgroundColor: theme.accent,
    paddingVertical: 13,
    paddingHorizontal: 19,
    borderRadius: 8,
    alignItems: "center",
    marginVertical: 6,
  },
  buttonText: { color: theme.accentInk, fontWeight: "600", fontSize: 13 },
  secondary: { backgroundColor: theme.raised },
  sectionTop: {
    justifyContent: "space-between",
    gap: 20,
    marginTop: 40,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: theme.text,
    marginBottom: 8,
  },
  muted: {
    fontSize: 13,
    color: theme.muted,
    lineHeight: 21,
    fontWeight: "400",
  },
  pill: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  pillActive: { backgroundColor: theme.accent, borderColor: theme.border },
  category: {
    minHeight: 48,
    paddingVertical: 14,
    paddingHorizontal: 21,
    backgroundColor: theme.raised,
    borderRadius: 10,
  },
  categoryActive: {
    backgroundColor: theme.selected,
    borderWidth: 1,
    borderColor: theme.border,
  },
  categoryText: { fontSize: 14, color: theme.muted, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 20 },
  card: {
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 15,
    overflow: "hidden",
  },
  portrait: { height: 155, alignItems: "center", justifyContent: "center" },
  portraitInitials: {
    fontSize: 68,
    fontWeight: "800",
    color: theme.accent,
    opacity: 0.8,
    letterSpacing: -5,
  },
  distance: {
    position: "absolute",
    bottom: 12,
    left: 14,
    backgroundColor: theme.surface,
    padding: 7,
    borderRadius: 6,
  },
  cardBody: { padding: 20 },
  cardTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: theme.text,
    marginBottom: 5,
  },
  rating: { fontSize: 13, color: theme.accent, fontWeight: "600" },
  bio: { fontSize: 13, lineHeight: 22, color: theme.muted, marginVertical: 14 },
  price: { fontSize: 18, fontWeight: "700", color: theme.text },
  link: { fontSize: 13, color: theme.accent, fontWeight: "700" },
  providerBanner: {
    marginTop: 40,
    padding: 25,
    backgroundColor: theme.selected,
    borderRadius: 14,
  },
  content: { minHeight: 450, paddingVertical: 35 },
  panel: {
    padding: 24,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    marginVertical: 12,
    gap: 8,
  },
  input: {
    minHeight: 48,
    color: theme.text,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
    borderRadius: 7,
    padding: 14,
    fontSize: 15,
    marginVertical: 6,
  },
  notice: {
    backgroundColor: theme.notice,
    padding: 14,
    color: theme.noticeText,
    lineHeight: 21,
    borderRadius: 8,
    marginVertical: 14,
  },
  badge: { fontSize: 10, fontWeight: "700", color: theme.accent },
  footer: {
    marginTop: 45,
    paddingVertical: 28,
    borderTopWidth: 1,
    borderColor: theme.border,
    gap: 10,
  },
  overlay: { flex: 1, backgroundColor: theme.overlay },
  modalScroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  modal: {
    backgroundColor: theme.surface,
    borderRadius: 18,
    padding: 25,
    maxWidth: 580,
    width: "100%",
    alignSelf: "center",
  },
  service: {
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
    marginVertical: 5,
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  serviceActive: { backgroundColor: theme.selected, borderColor: theme.border },
});
