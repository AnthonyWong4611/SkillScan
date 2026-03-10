import {
  ALLOWED_TYPES_LABEL,
  MAX_RESUME_SIZE_BYTES,
  MAX_RESUME_SIZE_LABEL,
} from '@/constants/api';
import { auth, db } from '@/constants/firebase';
import { platformStyles } from '@/constants/platform-styles';
import { Platform ,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  PickedImage,
  pickDocument,
  pickFromLibrary,
  takePhoto,
} from '@/hooks/use-file-picker';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc } from 'firebase/firestore';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTheme } from '@/contexts/ThemeProvider';
import { setPendingUploadFile, setSourceUploadFile } from '@/utils/pendingUpload';

export default function UploadScreen() {

  const [selectedFile, setSelectedFile] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [username, setUsername] = useState('');
  // const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const { colors } = useTheme();
  // const colors = Colors[theme];
  // const slate = (colors as any).slate ?? {};
  // const tint = colors.tint as string;

  // useFocusEffect(
  //   useCallback(() => {
  //     const updateTheme = async () => {
  //       const saved = await AsyncStorage.getItem('theme');
  //       if (saved === 'light' || saved === 'dark') setTheme(saved);
  //     };
  //     updateTheme();
  //   }, [])
  // );

  useEffect(() => {
    const loadUser = async () => {
      const user = auth.currentUser;
      if (!user) return;
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        setUsername(snap.data().username ?? '');
      }
    };
    loadUser();
  }, []);

  useFocusEffect(
    useCallback(() => {
      setSubmitting(false);
    }, []),
  );

  const validateSize = (size: number | undefined) => {
    if (size != null && size > MAX_RESUME_SIZE_BYTES) {
      throw new Error(
        `File is too large. Maximum size is ${MAX_RESUME_SIZE_LABEL}.`,
      );
    }
  };

  const handlePickFromLibrary = async () => {
    try {
      setPicking(true);
      const image = await pickFromLibrary();
      if (image) {
        validateSize(image.size);
        setSelectedFile(image);
        if (Platform.OS === 'web') {
          const webFile = image.file ?? null;
          setPendingUploadFile(webFile);
          setSourceUploadFile(webFile);
        }
      }
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to pick image',
      );
    } finally {
      setPicking(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      setPicking(true);
      const image = await takePhoto();
      if (image) {
        validateSize(image.size);
        setSelectedFile(image);
        if (Platform.OS === 'web') {
          const webFile = image.file ?? null;
          setPendingUploadFile(webFile);
          setSourceUploadFile(webFile);
        }
      }
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to take photo',
      );
    } finally {
      setPicking(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      setPicking(true);
      const file = await pickDocument();
      if (file) {
        const name = file.name?.toLowerCase() || '';

        const image =
          file.mimeType?.startsWith('image/') ||
          name.endsWith('.png') ||
          name.endsWith('.jpg') ||
          name.endsWith('.jpeg') ||
          name.endsWith('.heic');

        const pdf =
          file.mimeType === 'application/pdf' ||
          name.endsWith('.pdf');

        if (!image && !pdf) {
          Alert.alert(
            'Unsupported File',
            'Please upload a PDF or image (PNG/JPG).'
          );
          return;
        }

        setSelectedFile(file);
        if (Platform.OS === 'web') {
          const webFile = file.file ?? null;
          setPendingUploadFile(webFile);
          setSourceUploadFile(webFile);
        }
      }
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to pick file',
      );
    } finally {
      setPicking(false);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    if (Platform.OS === 'web') {
      setPendingUploadFile(null);
      setSourceUploadFile(null);
    }
  };

  const handleAnalyze = () => {
    if (!selectedFile || submitting) return;
    setSubmitting(true);
    router.push({
      pathname: '/LoadingScreen',
      params: {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.mimeType,
      },
    });
  };


  const fileName = selectedFile?.name?.toLowerCase() || '';

  const isImage =
    selectedFile?.mimeType?.startsWith('image/') ||
    fileName.endsWith('.png') ||
    fileName.endsWith('.jpg') ||
    fileName.endsWith('.jpeg') ||
    fileName.endsWith('.heic');

  const isPdf =
    selectedFile?.mimeType === 'application/pdf' ||
    fileName.endsWith('.pdf');
  const busy = picking || submitting;
  const tint = colors.tint as string;
  const slate = (colors as any).slate ?? {};
  const borderColor = slate[100] ?? '#E2E8F0';
  const previewBg = slate[50] ?? colors.surface ?? '#F8FAFC';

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
      <View className="mb-8">
        <Text className="text-sm mb-1" style={{ color: colors.text }}>
          Hello, {username || 'there'}
        </Text>
        <Text
          className="text-2xl font-bold tracking-tight"
          style={{ color: colors.text }}
        >
          Scan Resume
        </Text>
        <Text
          className="text-sm mt-2"
          style={{ color: slate[500] ?? '#64748B' }}
        >
          {ALLOWED_TYPES_LABEL}. Max size: {MAX_RESUME_SIZE_LABEL}.
        </Text>
      </View>

      {!selectedFile ? (
        <View className="items-center">
          <TouchableOpacity
            className="flex-row items-center justify-center gap-2.5 w-full py-[18px] px-6 rounded-2xl"
            style={[{ backgroundColor: tint }, platformStyles.shadowCardTint]}
            onPress={handlePickDocument}
            disabled={busy}
            activeOpacity={0.9}
          >
            <Ionicons name="scan" size={22} color="#fff" />
            <Text className="text-white text-base font-semibold">
              Upload & Scan Resume
            </Text>
          </TouchableOpacity>
          <TouchableOpacity className="mt-4 py-2" onPress={() => { }}>
            <Text className="text-xs font-semibold" style={{ color: tint }}>
              Import from LinkedIn
            </Text>
          </TouchableOpacity>
          <View
            className="w-full h-px my-6"
            style={{ backgroundColor: slate[100] ?? '#E2E8F0' }}
          />
          <Text
            className="text-[13px] mb-4"
            style={{ color: slate[500] ?? '#64748B' }}
          >
            Or choose from device
          </Text>
          <View className="flex-row gap-3 w-full">
            <TouchableOpacity
              className="flex-1 items-center justify-center py-5 rounded-2xl"
              style={[
                {
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor,
                },
                platformStyles.shadowCardSubtle,
              ]}
              onPress={handlePickFromLibrary}
              disabled={busy}
            >
              <Ionicons
                name="images"
                size={24}
                color={slate[600] ?? '#475569'}
              />
              <Text
                className="text-xs font-semibold mt-2"
                style={{ color: colors.text }}
              >
                Library
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center justify-center py-5 rounded-2xl"
              style={[
                {
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor,
                },
                platformStyles.shadowCardSubtle,
              ]}
              onPress={handleTakePhoto}
              disabled={busy}
            >
              <Ionicons
                name="camera"
                size={24}
                color={slate[600] ?? '#475569'}
              />
              <Text
                className="text-xs font-semibold mt-2"
                style={{ color: colors.text }}
              >
                Camera
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center justify-center py-5 rounded-2xl"
              style={[
                {
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor,
                },
                platformStyles.shadowCardSubtle,
              ]}
              onPress={handlePickDocument}
              disabled={busy}
            >
              <Ionicons
                name="document-text"
                size={24}
                color={slate[600] ?? '#475569'}
              />
              <Text
                className="text-xs font-semibold mt-2"
                style={{ color: colors.text }}
              >
                PDF / File
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View
          className="rounded-[20px] p-5"
          style={[
            {
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor,
            },
            platformStyles.shadowFileCard,
          ]}
        >
          <Text
            className="text-base font-semibold mb-3"
            style={{ color: colors.text }}
          >
            Selected File
          </Text>

          {isImage && (
            <View
              className="mb-4 rounded-xl overflow-hidden"
              style={{ height: 420, backgroundColor: previewBg }}
            >
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ alignItems: 'center' }}
                maximumZoomScale={3}
                minimumZoomScale={1}
                centerContent
              >
                <Image
                  source={{ uri: selectedFile.uri }}
                  style={{
                    width: '100%',
                    height: 420,
                    resizeMode: 'contain',
                  }}
                />
              </ScrollView>
            </View>
          )}

          {isPdf && (
            Platform.OS === 'web' ? (
              <View
                className="mb-4 rounded-xl overflow-hidden"
                style={{ height: 420, backgroundColor: previewBg }}
              >
                <iframe
                  src={`${selectedFile.uri}#toolbar=1&navpanes=0&scrollbar=1`}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                  }}
                />
              </View>
            ) : (
              <View className="mb-4 rounded-xl overflow-hidden" style={{ backgroundColor: previewBg }}>
                <View className="flex-row items-center gap-3 p-5">
                  <View className="w-12 h-12 rounded-xl bg-indigo-100 items-center justify-center">
                    <Ionicons name="document-text" size={24} color={tint} />
                  </View>

                  <View className="flex-1">
                    <Text
                      className="text-sm font-semibold"
                      style={{ color: colors.text }}
                    >
                      {selectedFile.name}
                    </Text>
                    <Text
                      className="text-xs mt-1"
                      style={{ color: slate[500] ?? '#64748B' }}
                    >
                      PDF selected. Preview available on web.
                    </Text>
                  </View>
                </View>
              </View>
            )
          )}
          <View className="mb-5">
            <Text
              className="text-[13px]"
              style={{ color: slate[500] ?? '#64748B' }}
            >
              {selectedFile.mimeType}
              {selectedFile.size != null &&
                ` · ${(selectedFile.size / 1024).toFixed(1)} KB`}
            </Text>
          </View>
          <TouchableOpacity
            className="py-4 rounded-xl items-center justify-center min-h-[52px]"
            style={{ backgroundColor: tint }}
            onPress={handleAnalyze}
            disabled={submitting}
            activeOpacity={0.9}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text className="text-white text-base font-semibold">
                Analyze Resume
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            className="items-center py-3 mt-2"
            onPress={handleClear}
            disabled={submitting}
          >
            <Text
              className="text-sm font-medium"
              style={{ color: slate[600] ?? '#475569' }}
            >
              Clear & choose another
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {picking && (
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: colors.background + 'E6' }} // 90% opacity
        >
          <ActivityIndicator size="large" color={tint} />
          <Text
            className="mt-3 text-sm"
            style={{ color: slate[600] ?? '#475569' }}
          >
            Choosing file…
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
