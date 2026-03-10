# HW04 Contribution – Anthony Wong

## Contribution Summary

My contribution focused on improving the user upload flow. Previously, users hopped between 2-3 upload screens before finally selecting a file. Now it's a more standard one-press button to reach the media display.

Users can now upload resumes through:

- Camera capture
- File selection
- Selecting an image from the device gallery
all after clicking the upload button

This redesign reduces friction and allows users to upload resumes more quickly.

---

## Starting Point

Before this contribution, the upload process required the following steps:

1. Press the Scan button in the tab bar
2. Navigate to a separate upload screen
3. Choose a method of upload (general, pdf, camera, or photos)

This was confusing and had too many steps, being one of the main comments during group testing

Evidence of the original implementation can be seen in the repository code:

- `components/design-tab-bar.tsx`
- `app/(tabs)/upload.tsx`

---

## Changes Implemented

### Upload Interface Redesign
- Implemented a media-picker style upload screen
- Added camera tile for capturing resume images
- Added file tile for selecting documents
- Displayed recent photos using Expo Media Library

### Navigation 
- Modified the Scan tab navigation
- Removed the intermediate upload screen
- Scan now directly opens the upload interface

---

## Key Files Modified

- `resume/app/(tabs)/upload.tsx`
- `resume/components/design-tab-bar.tsx`
- `app.json` (media permissions configuration)

---

## Screenshots

### Old Upload Flow
<img width="2238" height="1910" alt="image" src="https://github.com/user-attachments/assets/5f69e5d3-dad9-4fc0-bde0-eb52d288b6f6" />

### New Upload Flow
<img width="854" height="1912" alt="image" src="https://github.com/user-attachments/assets/23adba34-bdf2-4e06-bd7d-5b8d6582f4ea" />

