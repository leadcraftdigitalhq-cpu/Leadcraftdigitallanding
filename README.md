# Leadcraft Digital landing page

Plain HTML, CSS and JavaScript. No build step. Deploy it as a **new** Netlify site so your current site stays as it is.

## 1. Switch on the form (required)
1. Sign up at formspree.io with leadcraftdigitalhq@gmail.com and verify the email.
2. Create a form. Its endpoint looks like `https://formspree.io/f/abcdwxyz`.
3. In `config.js`, set `FORMSPREE_ID: "abcdwxyz"`.

Until you do this, the form says the enquiry was NOT sent and offers email instead.
In Formspree, check the spam filtering settings and your plan's monthly submission limit.
If you enable Formspree's own reCAPTCHA, this AJAX form can be rejected; leave it off or add the CAPTCHA to the page.

## 2. Deploy
On a computer: unzip, then drag the folder onto app.netlify.com/drop.

On an iPhone:
1. In the Files app, tap the zip to unzip it.
2. On github.com, create a new repository, then "Add file" > "Upload files".
   Keep the `fonts` and `images` folders: their files must sit inside folders with those names
   (use "Create new file" and type `fonts/` to make a folder if your phone flattens them).
3. In Netlify: "Add new site" > "Import an existing project" > pick the repository.
   Leave the build command empty and set the publish directory to `.`

Then, in `index.html`, replace `YOUR-SITE-NAME` with your Netlify address.

## 3. Tracking (before you run ads)
Fill in EITHER `GTM_ID`, OR `GA4_ID` / `ADS_ID` / `ADS_LEAD_LABEL` in `config.js`.
A cookie banner appears once any ID is set; tags load only after "Accept".

Events: `cta_click`, `contact_click`, `form_submit` (valid attempt), `lead_success` (Formspree accepted it).
With direct GA4, a `generate_lead` event is also sent. In GTM, create Custom Event triggers with these names,
and fire your Ads conversion on `lead_success` only. Don't also count a thank-you page or `generate_lead`.

## 4. Your projects
Search `index.html` for `PROJECT:`. Replace `images/project-1.svg` etc. with screenshots
(about 1280x840, saved as .jpg or .webp) and update the text and link. Label work as client work only if it is.

## 5. Test before spending money
- Send a real enquiry on the live site and check it arrives (check spam too).
- Try it on a phone: menu, buttons, FAQ.
- With tracking on, use Tag Assistant to confirm the conversion fires once.

## Before publishing
Read `privacy.html` and `terms.html`. They are starting drafts, not legal advice.
If you change which services collect data, update the privacy policy.
