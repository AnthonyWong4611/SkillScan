import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { fetchResumes } from '@/utils/resumeUtils';
import { Ionicons } from '@expo/vector-icons';
import { Redirect , useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View, Animated, Pressable} from 'react-native';
import { useTheme } from '@/contexts/ThemeProvider';

export default function ProfileScreen() {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [resumeCount, setResumeCount] = useState(0);
  const [matchedResumeCount, setMatchedResumeCount] = useState(0);

  const { theme, toggleTheme, colors } = useTheme();
  const slate = colors.slate ?? {};
  const router = useRouter();

  const loadProfile = useCallback(async () => {
    const currentUser = auth.currentUser;
    setUser(currentUser);

    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid));
      const resumes = await fetchResumes(currentUser.uid);
      if (snap.exists()) {
        const d = snap.data();
        setUsername(d.username ?? '');
        setDisplayName(d.displayName ?? d.username ?? 'User');
      } else {
        setUsername('');
        setDisplayName(currentUser.displayName ?? currentUser.email ?? 'User');
      }
      setResumeCount(resumes.length);
      setMatchedResumeCount(
        resumes.filter(
          (resume) =>
            Array.isArray(resume.jobRecommendations) &&
            resume.jobRecommendations.length > 0
        ).length
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile])
  );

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
        paddingTop: 64,
        paddingBottom: 28,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-4">
        <Text
          className="text-3xl font-bold tracking-tight"
          style={{ color: colors.text }}
        >
          Profile
        </Text>
        <Text
          className="text-sm mt-2 leading-5"
          style={{ color: slate[500] }}
        >
          Manage your account, review saved activity, and keep your resume workflow moving.
        </Text>
      </View>

      <View
        className="rounded-3xl p-4 mb-4"
        style={[
          { backgroundColor: colors.indigo[50] },
          platformStyles.shadowCardSubtle,
        ]}
      >
        <View className="flex-row items-center">
          <View
            className="w-20 h-20 rounded-full items-center justify-center mr-4 border-4 border-white"
            style={[
              { backgroundColor: slate[100] ?? '#E2E8F0' },
              platformStyles.shadowCardSubtle,
            ]}
          >
            <Text
              className="text-3xl font-bold"
              style={{ color: slate[600] ?? '#475569' }}
            >
              {(displayName || username || 'U').charAt(0).toUpperCase()}
            </Text>
          </View>

          <View className="flex-1">
            <Text
              className="text-2xl font-bold tracking-tight"
              style={{ color: colors.text }}
              numberOfLines={1}
            >
              {displayName || username || 'User'}
            </Text>
            <Text
              className="text-sm mt-1"
              style={{ color: slate[500] }}
            >
              {username ? `@${username}` : 'SkillScan user'}
            </Text>
            <Text
              className="text-[11px] font-semibold tracking-widest mt-2"
              style={{ color: slate[500] }}
            >
              ACCOUNT SUMMARY
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-row gap-3 mb-4">
        <View
          className="flex-1 rounded-2xl p-3.5"
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text className="text-xs font-semibold" style={{ color: slate[500] }}>
            Scanned Resumes
          </Text>
          <Text
            className="text-2xl font-bold mt-2"
            style={{ color: colors.text }}
          >
            {resumeCount}
          </Text>
        </View>
        <View
          className="flex-1 rounded-2xl p-3.5"
          style={[
            { backgroundColor: colors.card, borderColor: slate[100], borderWidth: 1 },
            platformStyles.shadowCardSubtle,
          ]}
        >
          <Text className="text-xs font-semibold" style={{ color: slate[500] }}>
            Job Match Sets
          </Text>
          <Text
            className="text-2xl font-bold mt-2"
            style={{ color: colors.text }}
          >
            {matchedResumeCount}
          </Text>
        </View>
      </View>

      <View className="mb-4">
        <Text
          className="text-[11px] font-bold tracking-widest mb-2"
          style={{ color: slate[400] }}
        >
          ACCOUNT
        </Text>
        <View
          className="rounded-2xl border overflow-hidden"
          style={{ backgroundColor: colors.card, borderColor: slate[100] }}
        >
          <Row icon="person-outline" label="Personal Info" onPress={() => router.push("/profile")} />
        </View>
      </View>

      <View className="mb-4">
        <Text
          className="text-[11px] font-bold tracking-widest mb-2"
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
            label="My Resumes"
            onPress={() => router.push('/history')}
          />
          <View
            className="h-px ml-16"
            style={{ backgroundColor: slate[50] }}
          />
          <Row
            icon="briefcase-outline"
            label="Recommended Jobs"
            onPress={() => router.push('/recommended-jobs' as any)}
          />
        </View>
      </View>

      <View className="mb-4">
        <Text
          className="text-[11px] font-bold tracking-widest mb-2"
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
        className="flex-row items-center justify-center gap-2 py-3 mt-0.5"
        onPress={async () => {
          await signOut(auth);
          router.replace("/login");
        }}        
        activeOpacity={0.8}
      >
        <Ionicons name="log-out-outline" size={20} color="#DC2626" />
        <Text className="text-sm font-semibold text-red-600">Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
