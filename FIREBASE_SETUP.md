# Firebase setup

## One-time Firebase Console setup

1. Enable Email/Password and Google under **Authentication → Sign-in method**.
2. Add the deployed site host to **Authentication → Settings → Authorized domains**.
3. Create the default Firestore database. Choose its location before creating it; Firebase does not let you change the location later.
4. Enable the Firebase Storage bucket if profile photos or resumes should be stored.

## GitHub push deployment

Add a repository Actions secret named `FIREBASE_SERVICE_ACCOUNT` containing the JSON key for a service account with Firebase Hosting, Firebase Rules, Firestore data write, and Storage Rules permissions. The workflow deploys Hosting and both rule files on pushes to `main`, then seeds the starter job listings into Firestore.

The Firebase web config in `js/data.js` and the `.env*` files is public client configuration. Do not put a service account key in the repository or any `.env` file.

## Data access

- Job listings and company cards are public.
- User profile, saved jobs, and notifications are private to that Firebase UID.
- Applications are readable by the applicant and the employer who owns the job.
- Profile photos and resumes use Firebase Storage; Firestore stores their URLs and metadata.
