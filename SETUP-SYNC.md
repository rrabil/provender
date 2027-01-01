# Setting up shared lists (one-time, ~10 minutes)

Until you do this, Provender works exactly as before (one list per browser). After it, you and
your wife sign in with your Google accounts and each week's list syncs live between your phones
and computers.

## 1. Create a Firebase project

1. Go to https://console.firebase.google.com and sign in with your Google account.
2. **Add project** > name it `store-run` > you can turn Google Analytics off > **Create**.

## 2. Turn on Google sign-in

1. **Build > Authentication > Get started**.
2. **Sign-in method > Google > Enable**, pick your email as the support email, **Save**.
3. **Settings > Authorized domains > Add domain**: `getprovender.app` (the live site).
   `localhost` is already there for testing.

## 3. Create the database

1. **Build > Firestore Database > Create database**.
2. Choose a location near you (e.g. `us-east1`), start in **production mode**, **Enable**.
3. Open the **Rules** tab and paste in the contents of `firestore.rules`, replacing
   `YOUR_EMAIL@gmail.com` and `WIFES_EMAIL@gmail.com` with the two real Gmail addresses.
   Click **Publish**. Anyone else who signs in is refused.

## 4. Register the web app and copy its config

1. Project overview > the `</>` (web) icon > nickname `store-run` > **Register app**
   (skip hosting).
2. Copy the `firebaseConfig` values into `js/firebase-config.js` (`apiKey`, `authDomain`,
   `projectId`, `appId`). These are not secrets; the rules above are what protect the data.
3. Commit and push to `main`; GitHub Pages redeploys.

## 5. Show your own address on Google's sign-in page (optional)

Without this step, Google's sign-in page says "to continue to" followed by your project's
`firebaseapp.com` address. Do the steps in this order, because sign-in fails if the app uses
the new address before it is ready.

1. In Firebase, open **Hosting**, click **Get started** if you see it, then
   **Add custom domain**. Enter `auth.getprovender.app`.
2. Add the DNS records that Firebase shows you at your domain provider. In Cloudflare, set each
   one to **DNS only**. Wait until Firebase shows the domain as **Connected** (up to 24 hours).
3. In the Google Cloud console, open the same project, then **Google Auth Platform > Clients >
   Web client (auto created by Google Service)**. Under **Authorized redirect URIs**, add
   `https://auth.getprovender.app/__/auth/handler`. Keep the `firebaseapp.com` entry.
4. Set `authDomain` in `js/firebase-config.js` to `auth.getprovender.app`, then push to `main`.

To undo it, set `authDomain` back to the `firebaseapp.com` address.

## 6. Upload your recipes (once)

Your real recipes live in `private/data/` on your computer and are never published. To use
them from any signed-in device:

1. Open the app, sign in, and on the home screen click **Upload my recipes**.
2. Select all three files from `private/data/`: `recipes.json`, `staples.json`,
   `routing.json` (Ctrl-click to select several).

They're stored in your Firestore database, readable only by the two emails in the rules. From
then on, signing in on any device shows your recipes in the Meals step. If a recipe changes,
update the files in `private/data/` and use **Replace recipes** to re-upload.

## 7. Install on phones

- **Android (Chrome):** open https://getprovender.app/ > menu > **Install app** / **Add to Home screen**.
- **iPhone (Safari):** open the URL > Share > **Add to Home Screen**. Sign in with Google once
  from the installed icon. If the sign-in popup is blocked there, sign in once in Safari first.
- Your wife does the same with her own Google account.

## How sharing behaves

- Each week is its own list. **Meal plan** on the home screen builds one; older weeks stay
  under **Your lists** on the home screen.
- The **Shopping list** is one standing list you both add to and tick off. It's shared live too.
- Edits sync within a second or two. If you both change the same list at the same moment,
  the later save wins, so it's best not to edit the same item together.
- Offline in the store is fine: ticks and edits are saved on the phone and sync when you have
  signal again.
- You can do the whole flow from any signed-in phone or computer: sign in, pick meals from
  your recipes, build the list, and it appears for your wife. Nothing needs to be built
  locally anymore.
- Until you upload recipes (or when signed out) the app shows the fictional sample set, and
  lists built from it are not shared.
