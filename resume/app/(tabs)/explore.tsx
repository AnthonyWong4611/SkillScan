import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { Ionicons } from '@expo/vector-icons';
import { Redirect , useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useEffect, useState, useRef } from 'react';
import { ScrollView, Text, TouchableOpacity, View, Animated, Pressable} from 'react-native';
import { useTheme } from '@/contexts/ThemeProvider';

export default function ProfileScreen() {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(false);

  const { theme, toggleTheme, colors } = useTheme();
  const slate = colors.slate ?? {};
  const router = useRouter();


  useEffect(() => {
    const u = auth.currentUser;
    setUser(u);
    if (!u) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', u.uid));
        if (snap.exists()) {
          const d = snap.data();
          setUsername(d.username ?? '');
          setDisplayName(d.displayName ?? d.username ?? 'User');
        } else {
          setDisplayName(u.displayName ?? u.email ?? 'User');
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (!loading && !user) {
    return <Redirect href="../login" />;
  }

  if (loading) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: colors.background }}
      >
        <Text style={{ color: slate[500] }}>Loading…</Text>
      </View>
    );
  }

  const AnimatedToggle = ({
    value,
    onChange,
  }: {
    value: boolean;
    onChange: (next: boolean) => void;
  }) => {
    const width = 44;
    const height = 26;
    const pad = 2;
    const knob = height - pad * 2;     // 22
    const travel = width - pad * 2 - knob; // 18

    const t = useRef(new Animated.Value(value ? 1 : 0)).current;

    useEffect(() => {
      Animated.spring(t, {
        toValue: value ? 1 : 0,
        stiffness: 320,
        damping: 22,
        mass: 0.7,
        useNativeDriver: false, // needed for backgroundColor interpolation
      }).start();
    }, [value, t]);

    const translateX = t.interpolate({
      inputRange: [0, 1],
      outputRange: [0, travel],
    });

    const backgroundColor = t.interpolate({
      inputRange: [0, 1],
      outputRange: [colors.slate[100], colors.tint],
    });

    return (
      <Pressable onPress={() => onChange(!value)} hitSlop={10}>
        <Animated.View
          style={{
            width,
            height,
            padding: pad,
            borderRadius: height / 2,
            justifyContent: "center",
            backgroundColor,
          }}
        >
          <Animated.View
            style={{
              width: knob,
              height: knob,
              borderRadius: knob / 2,
              backgroundColor: colors.background,
              transform: [{ translateX }],
            }}
          />
        </Animated.View>
      </Pressable>
    );
  };

  const Row = ({
    icon,
    label,
    onPress,
    toggle,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress?: () => void;
    toggle?: {
      value: boolean;
      onChange: (next: boolean) => void;
    }
  }) => {
    const Container: any = toggle ? View : TouchableOpacity;

    return (
      <Container
        className="flex-row items-center justify-between py-3.5 px-4"
        style={{ backgroundColor: colors.card }}
        onPress={toggle ? undefined : onPress}
        disabled={toggle ? true : !onPress}
        activateOpacity={toggle ? 1 : 0.7}
        >
        <View className="flex-row items-center gap-3">
          <View
            className="w-9 h-9 rounded-[10px] items-center justify-center"
            style={{ backgroundColor: slate[100] }}
          >
            <Ionicons name={icon} size={18} color={slate[600]} />
          </View>

        <Text className="text-sm font-medium" style={{ color: colors.text }}>
          {label}
        </Text>
        </View>

        {toggle ? (
          <AnimatedToggle
            value={toggle.value}
            onChange={toggle.onChange}
          />
        ) : (
          <Ionicons name="chevron-forward" size={20} color={slate[400]} />
        )}
        </Container>
    )
  };

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingHorizontal: 24,
        paddingTop: 56,
        paddingBottom: 120,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="items-center mb-8">
        <View
          className="w-24 h-24 rounded-full items-center justify-center mb-4"
          style={[
            {
              backgroundColor: slate[100] ?? '#E2E8F0',
              borderWidth: 4,
              borderColor: colors.background,
            },
            platformStyles.shadowCard,
          ]}
        >
          <Text
            className="text-4xl font-bold"
            style={{ color: slate[600] ?? '#475569' }}
          >
            {(displayName || username || 'U').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text
          className="text-2xl font-bold tracking-tight"
          style={{ color: colors.text }}
        >
          {displayName || username || 'User'}
        </Text>
        <Text
          className="text-sm mt-1"
          style={{ color: slate[500] }}
        >
          {username ? `@${username}` : 'SkillScan user'}
        </Text>
        <View className="mt-3">
          <View
            className="px-3 py-1.5 rounded-[20px]"
            style={{
              backgroundColor: (colors as any).indigo[50],
            }}
          >
            <Text
              className="text-xs font-semibold"
              style={{
                color: (colors as any).indigo[600],
              }}
            >
              Pro Plan
            </Text>
          </View>
        </View>
      </View>

      <View className="mb-6">
        <Text
          className="text-[11px] font-bold tracking-widest mb-3"
          style={{ color: slate[400] }}
        >
          ACCOUNT
        </Text>
        <View
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: colors.card, borderColor: slate[100] }}
        >
          <Row icon="person-outline" label="Personal Info" onPress={() => router.push("/profile")} />
          <View
            className="h-px ml-16"
            style={{ backgroundColor: slate[50] }}
          />
          <Row icon="briefcase-outline" label="Career Goals" onPress={() => {}} />
        </View>
      </View>

      <View className="mb-6">
        <Text
          className="text-[11px] font-bold tracking-widest mb-3"
          style={{ color: slate[400] }}
        >
          ACTIVITY
        </Text>
        <View
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: colors.card, borderColor: slate[100] }}
        >
          <Row
            icon="document-text-outline"
            label="Resume History"
            onPress={() => router.push('/history')}
          />
        </View>
      </View>

      <View className="mb-6">
        <Text
          className="text-[11px] font-bold tracking-widest mb-3"
          style={{ color: slate[400] }}
        >
          SETTINGS
        </Text>
        <View
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: colors.card, borderColor: slate[100] }}
        >
          <Row icon="notifications-outline" label="Notifications"
            toggle={{
              value: isNotificationsEnabled,
              onChange: setIsNotificationsEnabled,
            }} />
          <View
            className="h-px ml-16"
            style={{ backgroundColor: slate[50] }}
          />
          <Row icon="shield-checkmark-outline" label="Privacy & Data" onPress={() => {}} />
        </View>
      </View>


      <View className="mb-6">
        <Text
          className="text-[11px] font-bold tracking-widest mb-3"
          style={{ color: slate[400] }}
        >
          THEME
        </Text>
        <View
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: colors.card, borderColor: slate[100] }}
        >
          <Row
            icon="sunny-outline"
            label="Light / Dark Mode"
            toggle={{
              value: theme === 'dark',
              onChange: () => toggleTheme(),
            }}
          />
        </View>
      </View>

        


      <TouchableOpacity
        className="flex-row items-center justify-center gap-2 py-4 mt-2"
        onPress={async () => {
          await signOut(auth);
          router.replace("/login");
        }}        
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={20} color="#DC2626" />
        <Text className="text-sm font-semibold text-red-600">Sign Out</Text>
      </TouchableOpacity>

      <View className="h-8" />
    </ScrollView>
  );
}
