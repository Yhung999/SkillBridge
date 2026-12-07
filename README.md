# SkillBridge Expo Starter

A student skills and freelance marketplace built with Expo React Native, Firebase Authentication, and Cloud Firestore.

See the [project documentation](./PROJECT_DOCUMENTATION.md) for the architecture and feature details, and the [presentation guide](./PRESENTATION_GUIDE.md) for a talk track and demo checklist.

## Included
- Firebase email/password signup, login, and password reset
- Email verification before entering the app
- Firestore-backed student profiles with profile photos and shareable student IDs
- Browse, search, and create service listings
- Send service requests
- Choose a job-seeker or recruiter account type
- Send, accept, or refuse connection requests
- Submit and view service reviews
- One-to-one messaging with realtime text, image, and file attachments
- Foreground message notifications on iOS and Android
- Saved light/dark appearance and six selectable accent colors
- Four-tab navigation: Home, Services, Messages, Profile

## 1. Install
```bash
npm install
npx expo install
```

## 2. Configure Firebase
1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. In Authentication > Sign-in method, enable **Email/Password**.
3. Create a **Cloud Firestore** database.
4. Enable **Cloud Storage** and create a bucket. Firebase may require the Blaze billing plan for Storage.
5. Register a Web app in Project settings and copy its Firebase configuration values.
6. Copy `.env.example` to `.env` and copy each value from the Firebase config into the matching variable:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=your_apiKey
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_authDomain
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_projectId
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storageBucket
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messagingSenderId
   EXPO_PUBLIC_FIREBASE_APP_ID=your_appId
   ```
   Copy only the values, not the `const firebaseConfig = { ... }` JavaScript block.
7. Publish `firestore.rules` in Firestore > Rules and `storage.rules` in Storage > Rules.

Firebase web app configuration values are identifiers used by client SDKs; never add a Firebase Admin private key or service account credentials to this app.

## 3. Start Expo
```bash
npx expo start -c
```
Scan the QR code using Expo Go.

## Data migration
Changing the app to Firebase does not copy existing Supabase accounts or records. Existing users need to create Firebase accounts, and any Supabase profiles, services, requests, or messages that must be retained need to be migrated separately using a trusted one-time migration process. Do not put Supabase service-role credentials in the Expo app.

## Notes
- Firebase Authentication and Firestore require a configured Firebase project and the Firestore security rules above.
- New accounts must verify their email before using the app. Verification emails and password resets use Firebase Authentication email templates.
- Attachments are limited to 10 MB and profile photos to 5 MB.
- Message notifications are shown only while the app is open. Notifications while backgrounded or closed need a server-side push sender.
- A student's searchable SkillBridge ID is their Firebase Authentication UID; they can copy it from their profile.
- Users can change light/dark mode and accent color in the Profile tab; preferences are saved on the device.
- Request management screens and review submission UI can be added later.
