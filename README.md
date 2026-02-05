# team09-SkillScan

## Project Description
This project is a cross-platform mobile application that helps users evaluate and improve their resumes using Gemini feedback. The app allows users to upload a resume in either PDF or image format, after which the resume is analyzed using Google Gemini to generate a structured rating and feedback. The goal is to provide quick, accessible, and actionable resume insights for students and job seekers directly from their mobile devices.

## Platform
React Native (Expo). Mobile-first: the primary platform is mobile; we prefer voice and minimal text input. Heavy in-app resume editing and PDF export are out of scope for this app.

## Backend
The resume analysis API lives in **[\`resume/backend\`](resume/backend)** (Flask + Google Gemini). It exposes `GET /` (health) and `POST /analyze` (upload a resume file). See [resume/backend/README.md](resume/backend/README.md) for setup and run instructions.

## Roles
#### Product Owner - Shiyuan Wang
#### Scrum Master - Fred Zheng
#### Scribe - Fred Zheng

## Team Members
- Shiyuan Wang
- Fred Zheng
- Derrick Lee
- Shashank Bhagwani
- Anthony Wong
- Ayala Wang
- Junjie Liu
