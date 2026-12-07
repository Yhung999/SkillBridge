# SkillBridge Project Documentation

## 1. Project identity

**Project name:** SkillBridge  
**Platform:** Expo, React Native, TypeScript  
**Backend:** Firebase Authentication, Cloud Firestore, and Firebase Storage  
**Repository:** Yhung999/SkillBridge

## 2. Problem and reason for the project

Students often have useful skills but do not have a simple place to advertise those skills, find people who need them, or communicate safely. SkillBridge gives users one shared app where they can:

- create and verify an account;
- identify themselves as a job seeker or recruiter;
- publish and discover services;
- find people using a shareable account ID;
- request a service;
- send accept/refuse connection requests;
- exchange messages and files;
- review a service provider.

The problem is solved through a cross-platform mobile experience backed by Firebase. The same account and information work across devices, and Firebase security rules protect server-side access.

## 3. Project objectives

1. Provide a simple account registration and login system.
2. Verify users through email before they access main features.
3. Let users create profiles with photos, biographies, skills, and an account type.
4. Let job seekers and recruiters discover and publish services.
5. Let users send and receive connection requests.
6. Provide real-time direct conversations with text and attachments.
7. Let users review service providers.
8. Provide light/dark appearance settings and selectable accent colours.

## 4. Application screenshots

> Add the protected-screen captures after signing in with a verified demonstration account.

### Public authentication screens

#### Sign up

![SkillBridge sign-up screen](./screenshots/signup.png)

The sign-up screen collects the user's full name, email, password, confirmation password, and skills.

#### Login

![SkillBridge login screen](./screenshots/login.png)

The login screen signs the user into Firebase and sends unverified users to email verification.

#### Forgot password

![SkillBridge forgot-password screen](./screenshots/forgot-password.png)

The password reset screen asks Firebase Authentication to send a password reset email.

### Screens to capture during the live app demonstration

Capture these screens with the app running on a phone or an emulator:

1. Home tab with the user's name and recent services.
2. Services tab showing listings and the posting form.
3. Service detail screen showing request, message, and review controls.
4. Messages tab showing account types and connection requests.
5. Chat screen showing sent and received message alignment and timestamps.
6. Profile screen showing account type, SkillBridge ID, skills, and appearance controls.
7. Email verification screen.
8. One accepted connection request and one refused connection request.
9. One service review with a star rating and comment.

Save each screenshot in `screenshots/` using a descriptive name, for example:

```text
screenshots/home.png
screenshots/services.png
screenshots/service-details.png
screenshots/messages.png
screenshots/chat.png
screenshots/profile.png
screenshots/verify-email.png
```

## 5. Technology stack

| Area | Technology | Purpose |
| --- | --- | --- |
| UI framework | Expo and React Native | Builds the app for Android, iOS, and web |
| Language | TypeScript | Provides application types and safer JavaScript code |
| Navigation | Expo Router | Uses file names and folders as routes |
| Authentication | Firebase Authentication | Creates accounts, verifies email, resets passwords, and maintains sessions |
| Database | Cloud Firestore | Stores profiles, services, requests, connections, reviews, and messages |
| File storage | Firebase Cloud Storage | Stores profile photos and chat attachments |
| Persistence | AsyncStorage | Keeps native authentication sessions and theme preferences |
| Notifications | Expo Notifications | Displays incoming-message notifications while the app is active |

## 6. System architecture

```text
Expo React Native interface
          |
          v
React context and screen components
          |
          v
Firebase client SDK
          |
     ---------
     |       |       |
Firebase  Firestore  Storage
  Auth
```

`AuthProvider` supplies the current user to the whole app. `ThemeProvider` supplies colours and appearance preferences. Firebase SDK calls read or write data, while Firestore rules and Storage rules perform server-side authorization.

## 7. Routing and navigation

The app uses Expo Router file-based navigation:

| Route | Description |
| --- | --- |
| `app/login.tsx` | Email/password login |
| `app/signup.tsx` | Account creation |
| `app/verify-email.tsx` | Email verification and resend |
| `app/forgot-password.tsx` | Password reset |
| `app/(tabs)/home.tsx` | Home and recent services |
| `app/(tabs)/services.tsx` | Service list and posting |
| `app/service/[id].tsx` | Service details, requests, and reviews |
| `app/(tabs)/messages.tsx` | Conversation list and connection requests |
| `app/chat/[id].tsx` | Direct chat |
| `app/(tabs)/profile.tsx` | Profile, account type, and appearance |

`app/_layout.tsx` checks authentication and verification before opening protected routes. It redirects signed-out users to login and unverified users to email verification.

## 8. Firebase configuration

`lib/firebase.ts` reads public Firebase web configuration values from `EXPO_PUBLIC_FIREBASE_*` environment variables.

On native platforms, Firebase Authentication uses React Native AsyncStorage persistence. On web, it uses browser persistence.

The Firebase API key is a public client identifier, not an administrator secret. Do not put Firebase Admin private keys or service-account credentials in this app.

## 9. Authentication code explanation

### `context/AuthContext.tsx`

- `AuthContext` creates shared authentication state.
- `user` contains the active Firebase `User` or `null`.
- `loading` prevents route redirects before Firebase restores the session.
- `onIdTokenChanged` listens for login, logout, token refresh, and verification changes.
- `signOut` calls Firebase `signOut(auth)`.
- The notification effect listens for taps on incoming-message notifications and opens the matching chat.
- A native-only Firestore listener shows a local notification for new received messages.

### `app/signup.tsx`

- Validates name, email, password length, and password confirmation.
- Calls `createUserWithEmailAndPassword`.
- Updates the Firebase display name.
- Creates `profiles/{uid}` in Firestore.
- Stores `account_type: "job_seeker"` as the default account type.
- Calls `sendEmailVerification`.
- Redirects the user to the verification screen.

### `app/login.tsx`

- Calls `signInWithEmailAndPassword`.
- Redirects verified users to Home.
- Redirects unverified users to email verification.
- Displays Firebase or network errors to the user.

### `app/verify-email.tsx`

- Uses `reload(user)` to obtain the current verification status.
- Calls `getIdToken(true)` to refresh authentication claims.
- Uses `emailVerified` to decide whether the app may continue.
- Creates a fallback profile if the verification page is reached before profile creation is complete.
- Uses `sendEmailVerification` to resend the verification link.

### `app/forgot-password.tsx`

- Calls `sendPasswordResetEmail`.
- Firebase sends a password reset link to the submitted email address.

## 10. Profile and account type

`app/(tabs)/profile.tsx` allows a user to:

- edit full name, biography, and comma-separated skills;
- upload a profile photo;
- copy their Firebase UID;
- choose **Looking for opportunities** or **Recruiter**;
- choose light or dark mode;
- choose an accent colour;
- sign out.

The profile is saved to `profiles/{uid}`. The account type is stored as `job_seeker` or `recruiter` and is displayed wherever a person's role is relevant.

## 11. Services

`app/(tabs)/services.tsx` loads service documents ordered by newest first. Publishing a service creates a document in `services` containing:

- `user_id`;
- `full_name`;
- `title`;
- `description`;
- `category`;
- `price`;
- `created_at`.

`app/service/[id].tsx` loads one service and provides:

- service title and description;
- provider name and category;
- price;
- a service request button;
- a message button;
- ratings and written reviews;
- a review form for users who are not the service owner.

## 12. Connections

Connection requests replace direct automatic adding.

The `connection_requests` collection stores:

- `sender_id`;
- `sender_name`;
- `receiver_id`;
- `status`;
- `created_at`;
- optional `responded_at`.

The status begins as `pending`. The receiving member can change it to `accepted` or `refused`.

In `app/(tabs)/messages.tsx`:

- a member is found by SkillBridge ID;
- the member's role is displayed;
- **Connect** sends a pending request;
- the receiver sees incoming requests;
- **Accept** creates an accepted connection;
- **Refuse** declines the connection.

The Firestore rules only allow the receiver to update a pending request to accepted or refused.

## 13. Reviews

A review can be submitted for a service offered by another user. The review document uses the key `${reviewerUid}_${serviceId}` and stores:

- `reviewer_id`;
- `reviewer_name`;
- `service_owner_id`;
- `service_id`;
- `rating` from 1 to 5;
- `comment`;
- `created_at`.

The service detail screen calculates an average rating and displays all reviews. A user may not review their own service, and a review form is hidden after that user has submitted a review.

## 14. Messaging

`app/(tabs)/messages.tsx`:

- loads messages sent by the current user;
- loads messages received by the current user;
- combines them by participant;
- identifies the other user in each conversation;
- loads profile and account-type information;
- sorts conversations and messages by timestamp;
- displays the latest message and conversation time.

`app/chat/[id].tsx`:

- creates two real-time Firestore listeners:
  - messages sent from the current user to the recipient;
  - messages received by the current user from the recipient;
- merges and sorts them chronologically;
- aligns the user's sent messages on the right;
- aligns received messages on the left;
- displays time for today's messages and date/time for older messages;
- supports text, image, and file attachments;
- uploads attachments to Firebase Storage;
- stores the attachment URL and metadata in Firestore.

## 15. Firestore data model

| Collection | Document fields |
| --- | --- |
| `profiles/{uid}` | `full_name`, `email`, `bio`, `skills`, `avatar_url`, `avatar_path`, `account_type` |
| `services/{serviceId}` | `user_id`, `full_name`, `title`, `description`, `category`, `price`, `created_at` |
| `job_requests/{requestId}` | `requester_id`, `provider_id`, `service_id`, `description`, `status`, `created_at` |
| `messages/{messageId}` | `sender_id`, `receiver_id`, `sender_name`, `content`, `created_at`, attachment fields |
| `connection_requests/{requestId}` | `sender_id`, `sender_name`, `receiver_id`, `status`, timestamps |
| `reviews/{reviewId}` | `reviewer_id`, `reviewer_name`, `service_owner_id`, `service_id`, `rating`, `comment`, `created_at` |

## 16. Security rules

`firestore.rules` and `storage.rules` define server-side access.

Important checks include:

- signed-in Firebase user;
- verified email for main application features;
- profile ID matching the authenticated UID;
- service owner matching the authenticated UID;
- message sender or receiver matching the authenticated UID;
- connection receiver being allowed to accept or refuse;
- review owner and rating restrictions;
- attachment and profile image size limits.

Client-side navigation and validation improve usability, but Firebase rules remain the actual security boundary.

## 17. Setup and deployment

1. Create a Firebase project.
2. Enable Email/Password authentication.
3. Create a Firestore database.
4. Enable Firebase Storage.
5. Register a Web application in Firebase.
6. Copy the public configuration values into `.env`.
7. Publish `firestore.rules`.
8. Publish `storage.rules`.
9. Run:

```bash
npm install
npx expo start -c
```

Scan the Expo QR code or open the web build for demonstration.

## 18. Testing checklist

- Account creation works.
- Verification email arrives.
- Unverified accounts cannot enter protected screens.
- Login works and invalid passwords show an error.
- Password reset email arrives.
- Profile and account type save.
- A recruiter and job seeker are shown correctly.
- Service publishing works.
- Requesting a service works.
- Connection requests can be accepted and refused.
- Sent messages appear on the right.
- Received messages appear on the left.
- Timestamps are displayed.
- Image and file attachments open correctly.
- A service can be reviewed by someone else.
- A provider cannot review their own service.
- Light/dark mode and accent colours persist.
- Unauthorized Firestore operations are rejected.

## 19. Current limitations

- Push notifications are not implemented for closed or backgrounded apps.
- There is no in-app payment processor.
- Job requests do not yet have a dedicated management workflow.
- Connection and review operations rely on Firestore rules and client UI.
- The web build may not support native Expo notification APIs.

## 20. Possible future improvements

- In-app accepted-connection state.
- Job-request status management.
- Recruiter candidate search.
- Server-side push notifications.
- Service availability and booking dates.
- Payment integration.
- Review editing and report moderation.
- Online/offline presence indicators.
- Automated tests and continuous integration.
