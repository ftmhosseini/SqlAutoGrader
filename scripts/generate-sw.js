/* eslint-disable */
// Runs before `npm start` and `npm run build`.
// Writes public/firebase-messaging-sw.js using env vars so credentials
// are never committed to source control.
// In CI, vars come from GitHub secrets. Locally, they come from .env.

try { require('dotenv').config(); } catch (e) { /* dotenv optional */ }

const fs = require('fs');
const path = require('path');

const required = [
  'REACT_APP_FIREBASE_API_KEY',
  'REACT_APP_FIREBASE_AUTH_DOMAIN',
  'REACT_APP_FIREBASE_PROJECT_ID',
  'REACT_APP_FIREBASE_STORAGE_BUCKET',
  'REACT_APP_FIREBASE_MESSAGING_SENDER_ID',
  'REACT_APP_FIREBASE_APP_ID',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error('[generate-sw] Missing required env vars:', missing.join(', '));
  process.exit(1);
}

const content = `/* eslint-disable no-undef */
/* AUTO-GENERATED — do not edit. See scripts/generate-sw.js */
importScripts("https://www.gstatic.com/firebasejs/12.9.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/12.9.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "${process.env.REACT_APP_FIREBASE_API_KEY}",
  authDomain: "${process.env.REACT_APP_FIREBASE_AUTH_DOMAIN}",
  projectId: "${process.env.REACT_APP_FIREBASE_PROJECT_ID}",
  storageBucket: "${process.env.REACT_APP_FIREBASE_STORAGE_BUCKET}",
  messagingSenderId: "${process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID}",
  appId: "${process.env.REACT_APP_FIREBASE_APP_ID}",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification || {};
  self.registration.showNotification(title || "New Notification", {
    body: body || "",
    icon: "/Sql-logo.png",
  });
});
`;

const outPath = path.resolve(__dirname, '../public/firebase-messaging-sw.js');
fs.writeFileSync(outPath, content, 'utf8');
console.log('[generate-sw] Written:', outPath);
