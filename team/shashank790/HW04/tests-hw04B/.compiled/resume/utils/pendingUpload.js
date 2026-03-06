"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setPendingUploadFile = setPendingUploadFile;
exports.getPendingUploadFile = getPendingUploadFile;
exports.clearPendingUploadFile = clearPendingUploadFile;
exports.setSourceUploadFile = setSourceUploadFile;
exports.getSourceUploadFile = getSourceUploadFile;
let pendingFile = null;
let sourceFile = null;
function setPendingUploadFile(file) {
    pendingFile = file;
}
function getPendingUploadFile() {
    return pendingFile;
}
function clearPendingUploadFile() {
    pendingFile = null;
}
function setSourceUploadFile(file) {
    sourceFile = file;
}
function getSourceUploadFile() {
    return sourceFile;
}
