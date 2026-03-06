import test from 'node:test';
import assert from 'node:assert/strict';

import { loadTsModule } from '../lib/loadTsModule.mjs';

function loadFilePickerModule(overrides = {}) {
  const documentPickerStub = overrides.documentPicker ?? {
    getDocumentAsync: async () => ({
      canceled: false,
      assets: [
        {
          uri: 'file:///resume.pdf',
          name: 'resume.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
      ],
    }),
  };

  const imagePickerStub = overrides.imagePicker ?? {
    requestMediaLibraryPermissionsAsync: async () => ({ granted: true }),
    requestCameraPermissionsAsync: async () => ({ granted: true }),
    launchImageLibraryAsync: async () => ({
      canceled: false,
      assets: [
        {
          uri: 'file:///photo.jpg',
          fileName: 'photo.jpg',
          type: 'image/jpeg',
          fileSize: 2048,
        },
      ],
    }),
    launchCameraAsync: async () => ({
      canceled: false,
      assets: [
        {
          uri: 'file:///camera.jpg',
          fileName: 'camera.jpg',
          type: 'image/jpeg',
          fileSize: 4096,
        },
      ],
    }),
  };

  return loadTsModule(
    '/Users/shashank/Desktop/184/hw4b/team09-SkillScan/resume/hooks/use-file-picker.ts',
    {
      stubs: {
        'expo-document-picker': documentPickerStub,
        'expo-image-picker': imagePickerStub,
        '@/constants/api': {
          MAX_RESUME_SIZE_BYTES: 10 * 1024 * 1024,
        },
      },
    },
  );
}

test('pickDocument returns a normalized PDF file payload', async () => {
  const { pickDocument } = loadFilePickerModule();
  const file = await pickDocument();

  assert.equal(file.uri, 'file:///resume.pdf');
  assert.equal(file.name, 'resume.pdf');
  assert.equal(file.mimeType, 'application/pdf');
});

test('pickDocument rejects files larger than the max limit', async () => {
  const { pickDocument } = loadFilePickerModule({
    documentPicker: {
      getDocumentAsync: async () => ({
        canceled: false,
        assets: [
          {
            uri: 'file:///huge.pdf',
            name: 'huge.pdf',
            mimeType: 'application/pdf',
            size: 11 * 1024 * 1024,
          },
        ],
      }),
    },
  });

  await assert.rejects(
    pickDocument(),
    /File is too large/,
  );
});

test('pickFromLibrary throws when photo permissions are denied', async () => {
  const { pickFromLibrary } = loadFilePickerModule({
    imagePicker: {
      requestMediaLibraryPermissionsAsync: async () => ({ granted: false }),
    },
  });

  await assert.rejects(pickFromLibrary(), /Camera roll permission denied/);
});

test('takePhoto returns a normalized camera image payload', async () => {
  const { takePhoto } = loadFilePickerModule();
  const image = await takePhoto();

  assert.equal(image.name, 'camera.jpg');
  assert.equal(image.mimeType, 'image/jpeg');
  assert.equal(image.size, 4096);
});
