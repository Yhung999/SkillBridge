# SkillBridge Project Documentation

## Project overview

SkillBridge is a cross-platform app for students to discover one another's skills, offer services, and communicate. A student can use the same account to browse services and publish their own.

The app focuses on making it easy to:

- Create an account and verify an email address.
- Build a profile, add a photo, and share a SkillBridge ID.
- Browse and publish student service listings.
- Send a service request or start a direct conversation.
- Exchange text messages, images, and files.
- Personalize the app's appearance.

## User experience

### Account and profile

Users sign up with an email address and password. Firebase Authentication sends the verification email; the app asks the user to verify before using the main features. Profiles are stored in Firestore and can include a name, bio, skills, and a profile photo.

Each profile uses its owner's Firebase Authentication UID as its document ID and shareable SkillBridge ID. Users can copy that ID from their profile, and another student can use it to find them in Messages.

### Services

The Services tab lists student offerings. A signed-in, verified user can publish a listing with a title, description, category, and optional price. A listing's detail page lets another user send a service request or open a direct chat with its owner.

### Messaging

Messages are stored in Firestore and displayed in real time. Users can send text, images, and other files. Files are stored in Firebase Storage; the message document contains the attachment URL and basic file details.

The app can show a local notification for a newly received message while the app is open and notification permission is granted. Background or closed-app push notifications are not implemented.

### Appearance

In Profile → Appearance, users can choose light or dark mode and one of six accent colors: violet, blue, teal, rose, amber, or green. These preferences are saved locally on the device.

## Technology and architecture

| Area | Technology | Responsibility |
| --- | --- | --- |
| App | Expo, React Native, TypeScript | Cross-platform screens and application behavior |
| Navigation | Expo Router | File-based routes and tab navigation |
| Authentication | Firebase Authentication | Email/password accounts and email verification |
| Database | Cloud Firestore | Profiles, services, requests, and messages |
| File storage | Firebase Cloud Storage | Profile photos and message attachments |
| Local preferences | AsyncStorage | Authentication persistence on native and appearance preferences |
| Notifications | Expo Notifications | Foreground local message notifications |

### Important source locations

| Path | Purpose |
| --- | --- |
| `app/(tabs)/home.tsx` | Welcome screen and recent service listings |
| `app/(tabs)/services.tsx` | Service list and service publishing form |
| `app/service/[id].tsx` | Service details, request action, and message action |
| `app/(tabs)/messages.tsx` | Conversation list and SkillBridge ID lookup |
| `app/chat/[id].tsx` | Real-time chat and attachment handling |
| `app/(tabs)/profile.tsx` | Profile editing, profile photo, ID sharing, and appearance settings |
| `app/login.tsx`, `app/signup.tsx`, `app/verify-email.tsx` | Authentication and verification screens |
| `context/AuthContext.tsx` | Current-user state and incoming-message notification listener |
| `context/ThemeContext.tsx` | Appearance preferences, palette, and local persistence |
| `lib/firebase.ts` | Firebase app, Authentication, Firestore, and Storage initialization |
| `firestore.rules`, `storage.rules` | Firebase access controls |

## Firestore data model

- **`profiles/{uid}`** — a student's profile. The document ID is the Firebase Auth UID. Profile photos are stored separately in Firebase Storage.
- **`services/{serviceId}`** — a listing with its owner ID, title, description, category, price, and creation time.
- **`job_requests/{requestId}`** — a request connecting a requester, a service provider, and a service listing.
- **`messages/{messageId}`** — a message with sender and receiver IDs, text, timestamp, and optional attachment metadata.

## Security and file limits

Firebase Rules are part of the app's security boundary and must be published to the Firebase project. In brief:

- Most profile, service, request, and message access requires a signed-in user with a verified email.
- A user can create their own profile before verification so the signup flow can complete.
- Profile updates are limited to the profile owner; service creation records the authenticated owner.
- Requests are limited to the requester and provider. Messages are readable by their sender and receiver.
- Profile images are restricted to the owner's folder and to files smaller than 5 MB.
- Message attachments are restricted to the sender/receiver pair and to files smaller than 10 MB.

See `firestore.rules` and `storage.rules` for the exact rules. Client-side checks are helpful for usability but do not replace these server-enforced rules.

## Setup and running the app

Use the [README setup instructions](./README.md) to create and configure the Firebase project, set the `EXPO_PUBLIC_FIREBASE_*` variables in `.env`, enable Email/Password authentication, create Firestore and Storage, and publish both rules files.

Start the development server with:

```bash
npx expo start -c
```

The `-c` option clears the Metro cache, which is useful after configuration changes. Firebase web configuration values belong in the local environment file; never add a Firebase Admin private key or service-account credentials to the app.

## Current scope and future work

The current app supports service discovery, publishing, sending a request, and direct messaging. It does not include payment processing, a dedicated request-management screen, or a review-submission flow. Notifications are foreground-only; notifications when the app is backgrounded or closed would need a server-side push sender.

Existing Supabase records are not copied automatically. Any required migration should be handled separately with a trusted, one-time migration process.
