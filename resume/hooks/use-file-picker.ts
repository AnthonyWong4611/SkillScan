import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { MAX_RESUME_SIZE_BYTES } from '@/constants/api';

export type PickedImage = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
  file?: File;
};

function toPickedImage(asset: ImagePicker.ImagePickerAsset): PickedImage {
  if (!asset.uri) throw new Error('No URI from picker');

  return {
    uri: asset.uri,
    name: asset.fileName ?? `photo-${Date.now()}.jpg`,
    mimeType: asset.type ?? 'image/jpeg',
    size: asset.fileSize,
    file: (asset as any).file ?? undefined,
  };
}

/** Pick a PDF or image from the device. Returns same shape as image pickers. */
export async function pickDocument(): Promise<PickedImage | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled) return null;

  const file = result.assets[0];
  if (!file?.uri) return null;

  if (file.size != null && file.size > MAX_RESUME_SIZE_BYTES) {
    throw new Error(
      `File is too large. Maximum size is ${MAX_RESUME_SIZE_BYTES / 1024 / 1024} MB.`,
    );
  }

  return {
    uri: file.uri,
    name: file.name ?? `resume-${Date.now()}.pdf`,
    mimeType: file.mimeType ?? 'application/pdf',
    size: file.size,
    file: (file as any).file ?? undefined,
  };
}

export async function pickFromLibrary() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Camera roll permission denied");
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    aspect: [4, 3],
    quality: 1,
  });

  if (result.canceled) return null;

  return toPickedImage(result.assets[0]);
}

export async function takePhoto() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error("Camera permission denied");
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    aspect: [4, 3],
    quality: 1,
  });

  if (result.canceled) return null;

  return toPickedImage(result.assets[0]);
}
