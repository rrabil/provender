/* Firebase web config for shared lists. See SETUP-SYNC.md.
   These values identify your Firebase project; they are not secrets. Access is
   controlled by firestore.rules (only the emails you list there can read or write).
   While apiKey still says PASTE_..., the app skips sync and works as before. */
window.STORERUN_FIREBASE = {
  apiKey: "AIzaSyCxR04jzayUfyKjTQHUKjrpLyrIlSXnYpk",
  authDomain: "store-run-f1bd7.firebaseapp.com",
  projectId: "store-run-f1bd7",
  appId: "1:891914467273:web:ac865dc5272e4cb860da18"
};

/* The free AI photo reader (js/photo-ai.js). Paste the reCAPTCHA key ID from SETUP-PHOTO-AI.md to
   turn it on; it is not a secret. Empty: photos are read on the phone itself. */
window.STORERUN_PHOTO_AI = { recaptchaKey: "", model: "gemini-3.8-flash" };

/* The paid AI reader, which also reads links. false: the free reader that runs on the phone itself (printed
   text only; links are just saved). true: the AI reader in functions/, which also reads
   handwriting and links. Turn it on only after following SETUP-READER.md. */
window.STORERUN_AI_READER = false;
