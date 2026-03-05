## Shashank Bhagwani

Primary Contributions:

PR #33 – Implemented the authentication and onboarding system using Firebase. Built the login and registration screens, configured Firebase authentication, and set up Firestore user documents for storing user data.

PR #47 – Implemented the resume upload entry flow after authentication. Users are redirected to the upload page after login/registration, and the upload screen displays the active username. Also cleaned up unused files and improved routing between authentication and upload screens.

PR #81 – Prepared the MVP Android release build. Generated a signed APK using Expo/EAS, resolved dependency and build issues, and verified that authentication, resume upload, and feedback generation worked correctly on a physical Android device.

PR #89 – Implemented the resume history feature backed by Firestore. Stored resume metadata and feedback results under each user, added functions to save and retrieve resumes, and built a history screen allowing users to reopen past feedback.

PR #126 – Implemented the job recommendation feature integrated with resume feedback. Added a backend endpoint that retrieves role-aligned job recommendations using the Adzuna API and displays them in the feedback interface.

PR #142 – Updated the backend hosting configuration to use the deployed Azure backend service and adjusted frontend API calls accordingly to improve response reliability.

Additional Contributions:

Worked on debugging integration issues across the frontend app, backend API, and Firestore database. Assisted with build configuration fixes, authentication UI polish, and improving the overall reliability of the resume upload and feedback pipeline.

Notes on GitHub Contributions:

My commits primarily cover the authentication system, resume upload workflow, resume history storage, job recommendation integration, Android release build preparation, and backend connection updates. Some additional work involved debugging and integration fixes which may not appear as large commits but were necessary to make the system function end-to-end.