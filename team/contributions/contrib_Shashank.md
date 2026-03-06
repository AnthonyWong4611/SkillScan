## Shashank Bhagwani

Primary Contributions:

1. PR [#33](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/33) – Implemented the authentication and onboarding system using Firebase. Built the login and registration screens, configured Firebase authentication, and set up Firestore user documents for storing user data.

2. PR [#47](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/47) – Implemented the resume upload entry flow after authentication. Users are redirected to the upload page after login/registration, and the upload screen displays the active username. Also cleaned up unused files and improved routing between authentication and upload screens.

3. PR [#81](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/81) – Prepared the MVP Android release build. Generated a signed APK using Expo/EAS, resolved dependency and build issues, and verified authentication, resume upload, and feedback generation on a physical Android device.

4. PR [#89](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/89) – Implemented the resume history feature backed by Firestore. Stored resume metadata and feedback results per user, implemented functions for saving and retrieving resumes, and built a history interface allowing users to reopen previous feedback.

5. PR [#126](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/126) – Implemented the job recommendation feature integrated into the resume feedback pipeline using the Adzuna API. Added backend endpoints and rendered recommended job cards within the feedback screen.

6. PR [#142](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/142) – Updated backend hosting configuration to use the deployed Azure backend service and adjusted frontend API calls to improve response reliability.

7. PR [#161](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/161) – Implemented the HW04 evaluation test suite and documentation, including unit tests for feedback logic and upload state, integration tests for the upload-to-feedback pipeline, and scripts/docs for running the test suite (22/22 tests passing).

Additional Contributions: Worked on debugging integration issues across the frontend application, backend API, and Firestore database. Assisted with build configuration fixes, authentication UI polish, and improving the reliability of the resume upload and feedback pipeline.

Notes on GitHub Contributions: My commits primarily cover the authentication system, resume upload workflow, resume history storage, job recommendation integration, Android release preparation, and backend integration updates. Some additional work involved debugging and integration fixes which may not appear as large commits but were necessary to make the system function end-to-end.