let pendingFile: File | null = null;

export function setPendingUploadFile(file: File | null) {
  pendingFile = file;
}

export function getPendingUploadFile() {
  return pendingFile;
}

export function clearPendingUploadFile() {
  pendingFile = null;
}
