/* Firebase web config for shared lists. See SETUP-SYNC.md.
   These values identify your Firebase project; they are not secrets. Access is
   controlled by firestore.rules (only the emails you list there can read or write).
   While apiKey still says PASTE_..., the app skips sync and works as before. */
/* authDomain is the address Google names on its sign-in page. Ours is connected to this
   project's Firebase Hosting; sign-in stops working if that connection is removed
   (SETUP-SYNC.md, step 5). */
window.STORERUN_FIREBASE = {
  apiKey: "AIzaSyCxR04jzayUfyKjTQHUKjrpLyrIlSXnYpk",
  authDomain: "auth.getprovender.app",
  projectId: "store-run-f1bd7",
  appId: "1:891914467273:web:ac865dc5272e4cb860da18"
};

/* Reading recipes from photos. false: the free reader that runs on the phone itself (printed
   text only; links are just saved). true: the AI reader in functions/, which also reads
   handwriting and links. Turn it on only after following SETUP-READER.md. */
window.STORERUN_AI_READER = false;
