# SkillScan (Expo)

Mobile-first resume feedback app. Primary platform is mobile; we prefer voice and minimal text input. Heavy resume editing and PDF export are out of scope.

## Mobile Scope (Current)

- Feedback screen focuses on AI suggestions users can copy/share (and email) for editing in external tools.
- In-app full resume editing is intentionally out of scope on mobile.
- In-app PDF editing/export is also out of scope for mobile; web/companion flows can handle full editing later.

## Get started

1. Install dependencies (use [pnpm](https://pnpm.io/))

   ```bash
   pnpm install
   ```

2. Start the app

   ```bash
   pnpm start
   ```
   or `npx expo start`.

## Styling & design

- **[docs/DESIGN_AND_STYLING.md](docs/DESIGN_AND_STYLING.md)** — Where design tokens live (Tailwind, theme, platform-styles) and how to use NativeWind (`className`) and shadows.
- **[docs/design idea.md](docs/design%20idea.md)** — Design philosophy (score as anchor, action cards, thumb zone, whitespace).

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
