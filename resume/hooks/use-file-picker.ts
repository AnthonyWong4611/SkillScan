import * as ImagePicker from "expo-image-picker";

export type PickedImage = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

function toPickedImage(asset: ImagePicker.ImagePickerAsset): PickedImage {
  if (!asset.uri) throw new Error("No URI from picker");

  return {
    uri: asset.uri,
    name: asset.fileName ?? `photo-${Date.now()}.jpg`,
    mimeType: asset.type ?? "image/jpeg",
    size: asset.fileSize,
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
