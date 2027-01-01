# Turning on the free AI photo reader (about 15 minutes)

Without this setup, the app reads recipe photos on your phone. That works for clear printed pages, but small
fractions are hard for it and it can't read handwriting. With this setup, the app asks Google's Gemini AI to read
the photo instead. The on-phone reader stays as the backup.

**What it costs:** nothing. It runs on Firebase's free Spark plan, with no card on file. Google sets a daily limit
on free use. If you reach it, the app uses the on-phone reader for the rest of the day.

**What Google sees:** the photos you take for a recipe. On the free service, Google may use them to improve its
products, and people at Google may look at them. Photograph the recipe page only.

You need to be signed in to the app, because the reader is for signed-in people only.

## 1. Turn on the AI service

1. Open https://console.firebase.google.com and pick the `store-run` project.
2. In the left menu, open **AI Services > AI Logic**, then click **Get started**.
3. Choose **Gemini Developer API**. This is the free one. If you are asked to upgrade to the Blaze plan, stop:
   you picked the other one.
4. Follow the steps to the end. You can skip any code it shows you.

## 2. Create the key that proves a request comes from your app

Think of this as a doorman. Google checks that each request comes from your website and not from a copycat.

1. Open https://console.cloud.google.com/security/recaptcha and pick the same project at the top of the page. If
   Google asks you to accept its terms or enable the reCAPTCHA Enterprise API, do that first.
2. Create a key. Name it `Provender`, and choose **Web** as the type.
3. Under domains, add `getprovender.app`. Do not add `localhost`.
4. Leave the checkbox challenge off, then create the key and copy its ID. The ID is not a secret.
5. Back in Firebase, open **Security > App Check > Apps**. Select your web app, choose **reCAPTCHA Enterprise**,
   paste the key ID and save.
6. On the **APIs** tab, check that **Firebase AI Logic** says **Enforced**.

## 3. Let in signed-in people only

In Firebase, open **AI Services > AI Logic > Settings**. Under **Authenticated-users mode**, switch on **Enforce
authenticated-users mode** and confirm.

## 4. Check the app's Firebase key

The key in `js/firebase-config.js` only works with the Google services on its list.

1. Open https://console.cloud.google.com/apis/credentials and click the browser key for this project.
2. Under **API restrictions**, check that **Firebase AI Logic API** is ticked. Tick it if it is not, and save.
3. Do not tick **Generative Language API** or **Gemini API** on this key. The app does not need it, and it would
   let other people use the key for their own AI requests.

## 5. Switch the app over

In `js/firebase-config.js`, paste the key ID from step 2 between the quotes after `recaptchaKey`, then commit and
push to `main` (or give Claude the key ID and ask). To go back to the on-phone reader, empty the quotes again.

## 6. Try it

Open the app, sign in, and go to **Add recipe > Take a photo**. The line under the button should say that Google's
AI reads the photo. If the message after a photo says the app used the reader on your phone, go back through
steps 1 to 4.
