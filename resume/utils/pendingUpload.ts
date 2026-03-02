let pendingFile: File | null = null;
let sourceFile: File | null = null;

export function setPendingUploadFile(file: File | null) {
  pendingFile = file;
}

export function getPendingUploadFile() {
  return pendingFile;
}

export function clearPendingUploadFile() {
  pendingFile = null;
}

export function setSourceUploadFile(file: File | null) {
  sourceFile = file;
}

export function getSourceUploadFile() {
  return sourceFile;
}
