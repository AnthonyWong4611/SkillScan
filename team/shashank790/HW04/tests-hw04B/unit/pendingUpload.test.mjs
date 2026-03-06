import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clearPendingUploadFile,
  getPendingUploadFile,
  getSourceUploadFile,
  setPendingUploadFile,
  setSourceUploadFile,
} from '../.compiled/resume/utils/pendingUpload.js';

test('pending upload store can set and clear a pending file', () => {
  const file = { name: 'resume.pdf' };

  setPendingUploadFile(file);
  assert.equal(getPendingUploadFile(), file);

  clearPendingUploadFile();
  assert.equal(getPendingUploadFile(), null);
});

test('source upload store tracks the original file separately', () => {
  const sourceFile = { name: 'original-resume.pdf' };
  const pendingFile = { name: 'working-resume.pdf' };

  setSourceUploadFile(sourceFile);
  setPendingUploadFile(pendingFile);

  assert.equal(getSourceUploadFile(), sourceFile);
  assert.equal(getPendingUploadFile(), pendingFile);
});
