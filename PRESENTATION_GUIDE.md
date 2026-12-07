# SkillBridge Presentation Guide

This guide is written for a short class or project presentation. Adjust the wording to match your own speaking style.

## Suggested presentation flow

1. Introduce the problem and the app.
2. Walk through the main student experience.
3. Explain how the app is built and how user data is protected.
4. Mention the current scope and possible next steps.

## Ready-to-say script

### Opening

> Good morning. My project is called SkillBridge. It is a mobile app that helps students find each other's skills, offer services, and communicate in one place.
>
> The idea came from a common problem: students may have useful skills, but it can be difficult to find people who need them or to show what they can offer. SkillBridge gives students a shared place to make those connections.

### What the app does

> A student creates an account and verifies their email. They can then complete a profile, add a photo, and share a unique SkillBridge ID. Other students can use that ID to find them.
>
> In the Services area, students can browse listings or publish their own by adding a title, description, category, and optional price. Someone interested in a listing can send a request or message the student directly. A completed interaction can be reviewed with a star rating and written comment.
>
> Messaging works in real time and supports text, images, and file attachments. Sent messages are aligned on the right, received messages are aligned on the left, and timestamps identify when each message was sent.
>
> Users choose whether they are looking for opportunities or are a recruiter. Finding another member creates a connection request rather than adding that member directly. The receiving member can accept or refuse the request.
>
> Users can also change the app to light or dark mode and choose an accent color in their profile settings.

### How it is built

> The app is built with Expo, React Native, and TypeScript, so the same project can run on mobile platforms and the web. Expo Router handles navigation.
>
> Firebase Authentication manages accounts and email verification. Cloud Firestore stores profiles, services, requests, and messages, while Firebase Storage holds profile photos and message attachments.

### Security and current scope

> Firebase security rules check who is signed in and what data they are allowed to access. For example, a message is only available to its sender and receiver, and profile photos and attachments have size limits.
>
> Notifications currently appear only while the app is open. The project does not yet include payment processing, a dedicated request-management screen, or a review-submission flow.

### Closing

> To sum up, SkillBridge gives students a simple way to discover skills, share services, and start conversations. The next steps could include managing incoming requests, adding reviews, and supporting notifications when the app is closed. Thank you.

## Live demo checklist

Before presenting:

- Confirm the Firebase project is available and the app can sign in.
- Use a verified demo account.
- Confirm Firestore and Storage rules have been published.
- Grant notification permission if you plan to demonstrate a foreground notification.
- Prepare two accounts if you want to show searching for another student and messaging.
- Keep a sample service and a small image or file ready.

Suggested demo order:

1. Show the Home and Services tabs.
2. Open a listing and point out the request and message actions.
3. Show the Messages tab and find a second demo account using its SkillBridge ID.
4. Send a short message and, if time allows, attach a small image or file.
5. Open Profile to show the profile details, shareable ID, and appearance controls.

## Questions you may be asked

**Why use Firebase?**  
Firebase provides the app's authentication, database, and file storage in one service. Its client SDK also supports real-time message updates.

**How do users find one another?**  
Each student's SkillBridge ID is their Firebase Authentication UID. A user can copy it from their profile and another student can search for it in Messages.

**Are notifications sent when the app is closed?**  
Not currently. The implemented notifications are local and foreground-only. Background delivery would require a server-side push notification setup.

**Can users pay for services in the app?**  
No. Listings can display a price, but payments are not processed in the app.

**What would you add next?**  
Useful next steps include request management, reviews, and server-side push notifications.

## Quick presentation summary

> SkillBridge is a cross-platform student services app. Students verify an account, create a profile, browse or publish services, find one another by a shareable ID, and communicate with real-time messages and attachments. It uses Expo and React Native with Firebase Authentication, Firestore, and Storage.
