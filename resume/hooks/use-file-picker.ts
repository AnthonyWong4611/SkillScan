import {Asset, launchCamera, launchImageLibrary } from "react-native-image-picker";

export type PickedImage = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};

function toPickedImage(a: Asset): PickedImage {
  if (!a.uri) throw new Error("No URI from picker");

  return {
    uri: a.uri,
    name: a.fileName ?? `photo-${Date.now()}.jpg`,
    mimeType: a.type ?? "image/jpeg",
    size: a.fileSize,
  };
}


export async function pickFromLibrary() {
  const result = await launchImageLibrary({ mediaType: "photo", selectionLimit: 1 });
  if (result.didCancel) return null;
  if (result.errorCode) throw new Error(result.errorMessage || result.errorCode);
  const asset = result.assets?.[0];
  if (!asset) return null;

  return toPickedImage(asset);
}

export async function takePhoto() {
  const result = await launchCamera({ mediaType: "photo", cameraType: "back" });
  if (result.didCancel) return null;
  if (result.errorCode) throw new Error(result.errorMessage || result.errorCode);
  const asset = result.assets?.[0];
  if (!asset) return null;

  return toPickedImage(asset);
}
// { uri, fileName, type, ... }