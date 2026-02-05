import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  ALLOWED_TYPES_LABEL,
  MAX_RESUME_SIZE_BYTES,
  MAX_RESUME_SIZE_LABEL,
} from '@/constants/api';
import { auth } from '@/constants/firebase';
import { db } from '@/constants/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Button,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

import {
  PickedImage,
  pickDocument,
  pickFromLibrary,
  takePhoto,
} from '@/hooks/use-file-picker';

export default function UploadScreen() {
  const [selectedFile, setSelectedFile] = useState<PickedImage | null>(null);
  const [picking, setPicking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const loadUser = async () => {
      const user = auth.currentUser;
      if (!user) return;
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        setUsername(snap.data().username);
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
      if (file) setSelectedFile(file);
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

  const isImage = selectedFile?.mimeType?.startsWith('image/');
  const busy = picking || submitting;

  return (
    <ScrollView style={styles.container}>
      <ThemedView style={styles.content}>
        <ThemedText type="subtitle" style={styles.greeting}>
          Hello {username}
        </ThemedText>
        <ThemedText type="title" style={styles.title}>
          Upload Resume
        </ThemedText>
        <ThemedText style={styles.helper}>
          {ALLOWED_TYPES_LABEL}. Max size: {MAX_RESUME_SIZE_LABEL}.
        </ThemedText>
        <ThemedText style={styles.emptyStateCopy}>
          Choose a file below to get AI feedback on your resume.
        </ThemedText>

        <ThemedView style={styles.buttonContainer}>
          <Button
            title="Pick from Library"
            onPress={handlePickFromLibrary}
            disabled={busy}
          />
        </ThemedView>
        <ThemedView style={styles.buttonContainer}>
          <Button
            title="Take Photo"
            onPress={handleTakePhoto}
            disabled={busy}
          />
        </ThemedView>
        <ThemedView style={styles.buttonContainer}>
          <Button
            title="Pick PDF or Image"
            onPress={handlePickDocument}
            disabled={busy}
          />
        </ThemedView>

        {picking && (
          <ThemedView style={styles.loadingContainer}>
            <ActivityIndicator size="large" />
            <ThemedText>Choosing file...</ThemedText>
          </ThemedView>
        )}

        {selectedFile && !picking && (
          <ThemedView style={styles.fileContainer}>
            <ThemedText type="subtitle">Selected File</ThemedText>
            {isImage && (
              <Image
                source={{ uri: selectedFile.uri }}
                style={styles.preview}
              />
            )}
            {!isImage && (
              <ThemedText style={styles.fileName}>{selectedFile.name}</ThemedText>
            )}
            <ThemedView style={styles.infoContainer}>
              <ThemedText>Name: {selectedFile.name}</ThemedText>
              <ThemedText>Type: {selectedFile.mimeType}</ThemedText>
              {selectedFile.size != null && (
                <ThemedText>
                  Size: {(selectedFile.size / 1024).toFixed(2)} KB
                </ThemedText>
              )}
            </ThemedView>

            <TouchableOpacity
              style={[styles.analyzeBtn, submitting && styles.analyzeBtnDisabled]}
              onPress={handleAnalyze}
              disabled={submitting}
            >
              <ThemedText style={styles.analyzeBtnText}>
                {submitting ? 'Analyzing…' : 'Analyze Resume'}
              </ThemedText>
            </TouchableOpacity>

            <ThemedView style={styles.buttonContainer}>
              <Button
                title="Clear Selection"
                onPress={handleClear}
                disabled={submitting}
              />
            </ThemedView>
          </ThemedView>
        )}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  greeting: { marginTop: 20 },
  title: { marginTop: 5 },
  helper: {
    marginTop: 8,
    marginBottom: 4,
    opacity: 0.8,
  },
  emptyStateCopy: {
    marginBottom: 20,
    opacity: 0.9,
    fontStyle: 'italic',
  },
  buttonContainer: {
    marginVertical: 10,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  fileContainer: {
    marginTop: 20,
    borderRadius: 8,
    padding: 15,
  },
  preview: {
    width: '100%',
    height: 300,
    borderRadius: 8,
    marginVertical: 15,
  },
  fileName: {
    marginVertical: 12,
    fontWeight: '600',
  },
  infoContainer: {
    marginVertical: 10,
  },
  analyzeBtn: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#0a7ea4',
    alignItems: 'center',
  },
  analyzeBtnDisabled: {
    opacity: 0.6,
  },
  analyzeBtnText: {
    color: '#fff',
    fontWeight: '600',
  },
});
