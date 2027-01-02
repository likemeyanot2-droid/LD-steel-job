// All-India Steel Industry Data, Dynamic Area/SEO/Sitemap Engine, Smart Matching & Notifications

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAroXz2fVl_dwOC-8YxPmHwdh4qIf5tygc",
  authDomain: "ld-steel-job.firebaseapp.com",
  projectId: "ld-steel-job",
  storageBucket: "ld-steel-job.firebasestorage.app",
  messagingSenderId: "309722449208",
  appId: "1:309722449208:web:98cdbdc6a9d0c9ce5fedcd",
  measurementId: "G-MV0NQ15KV7"
};
let firebaseServicesPromise;
let firebaseAnalyticsPromise;

function initializeFirebaseAnalytics(app) {
  if (!firebaseAnalyticsPromise) {
    firebaseAnalyticsPromise = import("https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js")
      .then(async ({ getAnalytics, isSupported }) => await isSupported() ? getAnalytics(app) : null)
      .catch(() => null);
  }
  return firebaseAnalyticsPromise;
}

async function getFirebaseServices() {
  if (!firebaseServicesPromise) {
    firebaseServicesPromise = Promise.all([
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js"),
      import("https://www.gstatic.com/firebasejs/13.5.1/firebase-storage.js")
    ]).then(([appSdk, authSdk, firestoreSdk, storageSdk]) => {
      const app = appSdk.initializeApp(FIREBASE_CONFIG);
      const auth = authSdk.getAuth(app);
      if (typeof authSdk.setPersistence === "function" && authSdk.browserLocalPersistence) {
        authSdk.setPersistence(auth, authSdk.browserLocalPersistence).catch(() => { });
      }
      initializeFirebaseAnalytics(app);
      return {
        auth,
        db: firestoreSdk.getFirestore(app),
        storage: storageSdk.getStorage(app),
        ...authSdk,
        ...firestoreSdk,
        ...storageSdk
      };
    });
  }
  return firebaseServicesPromise;
}

const getFirebaseAuth = getFirebaseServices;

const DEVELOPER_ADMIN_EMAIL = "luxmankumar628@gmail.com";
const DEFAULT_SYSTEM_ADMIN_EMAIL = "sureshbansal342@gmail.com";
const ADMIN_ROLES = ["developer_admin", "system_admin", "admin"];
const ADMIN_RANK = { developer_admin: 3, system_admin: 2, admin: 1 };
const ADMIN_ROLE_LABELS = {
  developer_admin: "Developer Admin",
  system_admin: "System Admin",
  admin: "Admin",
  seeker: "Candidate",
  employer: "Employer"
};

const isAdminRole = role => ADMIN_ROLES.includes(role);
const userEmailLower = u => String(typeof u === "string" ? u : (u?.email || "")).trim().toLowerCase();

function defaultAdminRoles() {
  return {
    [DEVELOPER_ADMIN_EMAIL]: { email: DEVELOPER_ADMIN_EMAIL, name: "Developer Admin", role: "developer_admin", assignedBy: "system", at: today(), locked: true },
    [DEFAULT_SYSTEM_ADMIN_EMAIL]: { email: DEFAULT_SYSTEM_ADMIN_EMAIL, name: "Suresh Bansal", role: "system_admin", assignedBy: DEVELOPER_ADMIN_EMAIL, at: today() }
  };
}

function getAdminTier(userOrEmail) {
  const email = userEmailLower(userOrEmail);
  if (email === DEVELOPER_ADMIN_EMAIL) return "developer_admin";
  const roles = (D && D.adminRoles) || defaultAdminRoles();
  if (email && roles[email]?.role && isAdminRole(roles[email].role)) return roles[email].role;
  const r = typeof userOrEmail === "object" ? userOrEmail?.role : "";
  if (isAdminRole(r)) return r;
  return null;
}

function canViewUser(viewer, target) {
  const vTier = getAdminTier(viewer);
  if (!vTier) return false;
  if (vTier === "developer_admin") return true;
  const tTier = getAdminTier(target);
  if (vTier === "system_admin") return tTier !== "developer_admin";
  return tTier !== "developer_admin" && tTier !== "system_admin";
}

function canViewLog(viewer, log) {
  const vTier = getAdminTier(viewer);
  if (!vTier) return false;
  if (vTier === "developer_admin") return true;
  const emails = [log?.email, log?.by, log?.actorEmail, log?.targetEmail].map(e => String(e || "").trim().toLowerCase());
  const roles = [log?.role, log?.actorRole, log?.targetRole].map(r => String(r || ""));
  if (emails.includes(DEVELOPER_ADMIN_EMAIL) || roles.includes("developer_admin")) return false;
  if (vTier === "admin") {
    const sysEmails = Object.entries((D && D.adminRoles) || defaultAdminRoles())
      .filter(([, v]) => v.role === "system_admin" || v.role === "developer_admin")
      .map(([k]) => k.toLowerCase());
    if (roles.includes("system_admin") || emails.some(e => e && sysEmails.includes(e))) return false;
  }
  return true;
}

function canAssignRole(viewer, roleToAssign) {
  const vTier = getAdminTier(viewer);
  if (vTier === "developer_admin") return roleToAssign === "system_admin" || roleToAssign === "admin";
  if (vTier === "system_admin") return roleToAssign === "admin";
  return false;
}

function canDeleteUser(viewer, target) {
  const vTier = getAdminTier(viewer);
  if (!vTier || !target) return false;
  if (userEmailLower(target) === DEVELOPER_ADMIN_EMAIL) return false;
  if (viewer.id === target.id) return false;
  const tTier = getAdminTier(target);
  if (!tTier) return true;
  return (ADMIN_RANK[vTier] || 0) > (ADMIN_RANK[tTier] || 0);
}

function authProfileFromUser(authUser, draft = {}) {
  const email = String(authUser.email || draft.email || "").trim();
  const emailLow = email.toLowerCase();
  const resolvedRole = getAdminTier(emailLow) || draft.role || "seeker";
  return {
    id: authUser.uid,
    authId: authUser.uid,
    authProvider: authUser.providerData?.[0]?.providerId === "google.com" ? "google" : "password",
    email,
    name: draft.name || authUser.displayName || email.split("@")[0] || "User",
    photo: draft.photo || authUser.photoURL || "",
    role: resolvedRole,
    phone: draft.phone || authUser.phoneNumber || "",
    address: draft.address || "",
    ploc: draft.ploc || "",
    interests: draft.interests || [],
    company: draft.company || "",
    vs: draft.vs || "",
    alerts: draft.alerts || { enabled: true, city: "", minSal: "" }
  };
}

function firestoreProfile(user) {
  const profile = { ...user, updatedAt: new Date().toISOString() };
  if (!profile.createdAt) profile.createdAt = profile.updatedAt;
  delete profile.pw;
  delete profile.cvData;
  return profile;
}

async function firebaseStoreDataUrl(path, value) {
  if (typeof value !== "string" || !value.startsWith("data:")) return value || "";
  const { storage, ref, uploadString, getDownloadURL } = await getFirebaseServices();
  const fileRef = ref(storage, path);
  const uploaded = await uploadString(fileRef, value, "data_url");
  return getDownloadURL(uploaded.ref);
}

async function persistFirebaseProfile(user) {
  if (!user?.authId || location.protocol === "file:") return;
  const { db, doc, setDoc } = await getFirebaseServices();
  const profile = firestoreProfile(user);
  if (user.photo?.startsWith("data:")) {
    try {
      user.photo = profile.photo = await firebaseStoreDataUrl(`users/${user.authId}/profile/avatar`, user.photo);
    } catch (e) {
      console.warn("Avatar upload skipped:", e);
      delete profile.photo;
    }
  }
  if (user.cvData && user.cvData.startsWith("data:")) {
    try {
      user.cvData = profile.cvUrl = await firebaseStoreDataUrl(`users/${user.authId}/profile/resume`, user.cvData);
    } catch (e) {
      console.warn("Resume upload skipped:", e);
    }
  }
  await setDoc(doc(db, "users", user.authId), profile, { merge: true });
  if (typeof syncDynamicSEOIndex === "function") syncDynamicSEOIndex();
}

async function createFirebaseEmailAccount(email, password, draft) {
  const { auth, createUserWithEmailAndPassword, updateProfile } = await getFirebaseServices();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (draft.name) await updateProfile(credential.user, { displayName: draft.name, photoURL: draft.photo || null });
  const user = authProfileFromUser(credential.user, draft);
  await persistFirebaseProfile(user);
  return user;
}

async function signInFirebaseEmailAccount(email, password, draft = {}) {
  const { auth, signInWithEmailAndPassword, doc, getDoc, db } = await getFirebaseServices();
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const profileSnap = await getDoc(doc(db, "users", credential.user.uid));
  const user = authProfileFromUser(credential.user, profileSnap.exists() ? profileSnap.data() : draft);
  if (!profileSnap.exists()) await persistFirebaseProfile(user);
  return user;
}

async function signOutFirebaseAccount() {
  try { sessionStorage.removeItem("ld_session_uid"); } catch (e) { }
  const { auth, signOut } = await getFirebaseServices();
  await signOut(auth);
}

function firebaseAuthErrorText(error) {
  const messages = {
    "auth/email-already-in-use": "An account with this email already exists. Please log in.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/user-not-found": "No account exists for this email. Please register first.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/weak-password": "Choose a stronger password with at least 6 characters.",
    "auth/operation-not-allowed": "Google or Email sign-in is not enabled in Firebase Console yet.",
    "auth/popup-closed-by-user": "Sign-in popup was closed before completing login.",
    "auth/unauthorized-domain": "This domain is not authorized in Firebase Authentication settings.",
    "auth/network-request-failed": "Could not reach Firebase. Check your internet connection."
  };
  return messages[error?.code] || error?.message || "Firebase authentication failed.";
}

function moveLocalAccountData(oldUserId, firebaseUid) {
  if (!oldUserId || oldUserId === firebaseUid) return;
  D.jobs = D.jobs.map(job => job.owner === oldUserId ? { ...job, owner: firebaseUid } : job);
  D.apps = D.apps
    .filter(app => app.u === oldUserId)
    .map(app => ({ ...app, u: firebaseUid }));
  D.saved = D.saved
    .filter(saved => saved.u === oldUserId)
    .map(saved => ({ ...saved, u: firebaseUid }));
  D.notifications = D.notifications
    .filter(notification => notification.u === oldUserId)
    .map(notification => ({ ...notification, u: firebaseUid }));
}

const hasPendingGoogleSignIn = () => sessionStorage.getItem("ldsteeljobs_firebase_google_pending") === "1";

function saveLocalDB() {
  try {
    if (D?.me) sessionStorage.setItem("ld_session_uid", String(D.me));
    else sessionStorage.removeItem("ld_session_uid");
  } catch (e) { }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(D));
    return true;
  } catch (e) {
    // Strip large inline base64 blobs from local cache retry so session (D.me) & records always save
    try {
      const slim = JSON.parse(JSON.stringify(D));
      (slim.apps || []).forEach(a => {
        if (a.details?.cvData?.length > 100000) a.details.cvData = "";
        if (a.details?.extraDocData?.length > 100000) a.details.extraDocData = "";
      });
      (slim.users || []).forEach(u => {
        if (u.cvData?.length > 100000) u.cvData = "";
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
      return true;
    } catch (e2) {
      if (typeof toast === "function") toast("Browser storage full — try a smaller file.");
      return false;
    }
  }
}

async function ensureSessionUser() {
  const existing = currentUser();
  if (existing) return existing;
  try {
    const sid = sessionStorage.getItem("ld_session_uid");
    if (sid) {
      const bySid = D.users.find(u => u.id === sid || u.authId === sid);
      if (bySid) { D.me = bySid.id; return bySid; }
    }
  } catch (e) { }
  if (location.protocol === "file:") return null;
  try {
    const { auth } = await Promise.race([
      getFirebaseServices(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 8000))
    ]);
    await auth.authStateReady();
    if (auth.currentUser) {
      return await finalizeGoogleAuthUser(auth.currentUser);
    }
  } catch (e) { }
  return currentUser();
}

async function finalizeGoogleAuthUser(authUser, role, company = "") {
  const emailLower = String(authUser.email || "").trim().toLowerCase();
  let remoteProfile = null;
  let remoteExists = false;
  if (location.protocol !== "file:") {
    try {
      const { db, doc, getDoc } = await getFirebaseServices();
      const [snap, roleSnap] = await Promise.race([
        Promise.all([
          getDoc(doc(db, "users", authUser.uid)).catch(() => null),
          emailLower ? getDoc(doc(db, "adminRoles", emailLower)).catch(() => null) : Promise.resolve(null)
        ]),
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 2500))
      ]);
      if (snap && snap.exists()) {
        remoteExists = true;
        remoteProfile = { ...snap.data(), id: authUser.uid, authId: authUser.uid };
      }
      if (roleSnap && roleSnap.exists()) {
        D.adminRoles = D.adminRoles || defaultAdminRoles();
        D.adminRoles[emailLower] = { email: emailLower, ...roleSnap.data() };
      }
    } catch (e) {
      console.warn("Could not check existing Firestore profile:", e);
    }
  }
  const previous = remoteProfile || D.users.find(u => u.id === authUser.uid || u.authId === authUser.uid || (emailLower && String(u.email || "").toLowerCase() === emailLower));
  if (previous && previous.id !== authUser.uid) moveLocalAccountData(previous.id, authUser.uid);
  const draft = previous || {
    role: role || sessionStorage.getItem("ldsteeljobs_firebase_google_role") || "seeker",
    company: company || sessionStorage.getItem("ldsteeljobs_firebase_google_company") || ""
  };
  if (draft.company && !draft.vs) draft.vs = "Unverified";
  const user = authProfileFromUser(authUser, draft);
  if (previous) Object.assign(user, previous, { id: authUser.uid, authId: authUser.uid, email: authUser.email || previous.email });
  const tier = getAdminTier(user.email);
  if (tier) user.role = tier;
  delete user.pw;
  D.users = D.users.filter(u => u.id !== authUser.uid && (!emailLower || String(u.email || "").toLowerCase() !== emailLower));
  D.users.push(user);
  D.me = user.id;
  recordLoginEvent(user, "google");
  saveLocalDB();
  if (user.role === "seeker") syncSmartJobAlerts(user);
  if (location.protocol !== "file:") {
    if (!remoteExists) {
      try {
        await persistFirebaseProfile(user);
      } catch (e) {
        console.error("Google Firestore profile create failed:", e?.code || e?.message || e);
        if (typeof toast === "function") toast("Signed in, but cloud profile sync failed (" + (e?.code || "check Firestore rules") + ").");
      }
    }
    try {
      saveDB();
      await Promise.race([firestoreSaveQueue, new Promise(r => setTimeout(r, 2500))]);
      await Promise.race([loadFirestoreState(), new Promise(r => setTimeout(r, 2500))]);
    } catch (e) {
      console.warn("Google profile sync deferred:", e);
    }
  }
  saveLocalDB();
  sessionStorage.removeItem("ldsteeljobs_firebase_google_role");
  sessionStorage.removeItem("ldsteeljobs_firebase_google_company");
  sessionStorage.removeItem("ldsteeljobs_firebase_google_pending");
  return currentUser() || user;
}

async function beginGoogleSignIn(role, next, company = "") {
  const chosenRole = role || "seeker";
  sessionStorage.setItem("ldsteeljobs_firebase_google_role", chosenRole);
  sessionStorage.setItem("ldsteeljobs_firebase_google_company", company || "");
  sessionStorage.removeItem("ldsteeljobs_firebase_google_pending");
  try {
    const { auth, GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await getFirebaseAuth();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const result = await signInWithPopup(auth, provider);
      if (result?.user) return await finalizeGoogleAuthUser(result.user, chosenRole, company);
      return null;
    } catch (popupErr) {
      if (popupErr?.code === "auth/operation-not-supported-in-this-environment") {
        sessionStorage.setItem("ldsteeljobs_firebase_google_pending", "1");
        await signInWithRedirect(auth, provider);
        return null;
      }
      if (popupErr?.code === "auth/popup-blocked") {
        throw new Error("Popup was blocked by your browser. Please allow popups for this site and click Continue with Google again.");
      }
      throw popupErr;
    }
  } catch (error) {
    sessionStorage.removeItem("ldsteeljobs_firebase_google_role");
    sessionStorage.removeItem("ldsteeljobs_firebase_google_company");
    sessionStorage.removeItem("ldsteeljobs_firebase_google_pending");
    throw error;
  }
}

async function finishGoogleSignIn() {
  if (!hasPendingGoogleSignIn()) return null;
  const role = sessionStorage.getItem("ldsteeljobs_firebase_google_role") || "seeker";
  const company = sessionStorage.getItem("ldsteeljobs_firebase_google_company") || "";
  sessionStorage.removeItem("ldsteeljobs_firebase_google_pending");
  try {
    const { auth, getRedirectResult } = await getFirebaseAuth();
    const result = await getRedirectResult(auth);
    let authUser = result?.user || null;
    if (!authUser) {
      await auth.authStateReady();
      authUser = auth.currentUser || null;
    }
    if (!authUser) {
      sessionStorage.removeItem("ldsteeljobs_firebase_google_role");
      sessionStorage.removeItem("ldsteeljobs_firebase_google_company");
      return null;
    }
    return await finalizeGoogleAuthUser(authUser, role, company);
  } catch (err) {
    sessionStorage.removeItem("ldsteeljobs_firebase_google_role");
    sessionStorage.removeItem("ldsteeljobs_firebase_google_company");
    throw err;
  }
}

const CATS = [
  ["Engineering Jobs", "helmet", "Steel Engineer,Mechanical Engineer,Electrical Engineer,Production Engineer,Metallurgical Engineer,Structural Engineer,Welding Engineer,Quality Control Engineer,Maintenance Engineer,Instrumentation Engineer,Automation Engineer,Design Engineer"],
  ["Production Jobs", "factory", "Steel Plant Manager,Factory Manager,Production Manager,Operations Manager,Maintenance Manager,Project Manager,Shift In-charge,Production Supervisor,Maintenance Supervisor,Workshop Supervisor,Site Supervisor"],
  ["Welding Jobs", "welder", "MIG Welder,TIG Welder,ARC Welder,Gas Welder,Pipe Welder,Structural Welder,Welding Technician,Gas Cutter,Boilermaker,Welding Helper"],
  ["Fitter & Fabrication", "wrench", "Mechanical Fitter,Fabricator,Pattern Marker,Hydraulic Technician,Pneumatic Technician,Electrical Technician,Rigger,Millwright,Plumber,Instrument Technician"],
  ["Machine Operators", "gear", "Furnace Operator,Induction Furnace Operator,Electric Arc Furnace Operator,Rolling Mill Operator,Crane Operator,EOT Operator,Forklift Operator,CNC Operator,Lathe Machine Operator,Hydraulic Press Operator,Boiler Operator,CCM Operator,Shredder Plant Operator"],
  ["Quality & Safety", "shield", "Quality Control Inspector,Quality Assurance Officer,Safety Officer,Safety Supervisor,Environmental Officer,Metallurgist,Laboratory Technician,NDT Technician,Calibration Technician"],
  ["Scrap Industry", "cycle", "Scrap Procurement Manager,Scrap Buyer,Scrap Purchase Executive,Scrap Sales Manager,Scrap Trader,Ferrous Scrap Trader,Scrap Yard Manager,Scrap Sorting Supervisor,Scrap Grading Specialist"],
  ["Import & Export", "globe", "Import Manager,Export Manager,Export Documentation Officer,International Sales Manager,Global Sourcing Manager,Trade Compliance Officer,Steel Commodity Broker,Shipping Documentation Executive"],
  ["Logistics & Transport", "truck", "Logistics Manager,Supply Chain Manager,Shipping Manager,Freight Forwarding Executive,Dispatch Supervisor,Transport Manager,Warehouse Manager,Dispatch Manager,Fleet Operations Manager"],
  ["Labour & Helpers", "hat", "Skilled Labour,Semi-Skilled Labour,Unskilled Labour,Contract Workers,Factory Workers,Helpers,Machine Helpers,Fitter Helpers,Crane Helpers,Loading and Unloading Workers,Weight Bridge Operator,Security Guard,Fireman,Moulder,Melter"]
].map(c => ({ n: c[0], i: c[1], t: c[2].split(",") }));

const TITLES = CATS.flatMap((c, i) => c.t.map(t => [t, i]));

// Hidden backend SEO regional terms (injected only into <head> SEO / JSON-LD, never shown in visible UI)
const HIDDEN_SEO_REGION_TERMS = [
  "Punjab", "Punjab steel jobs", "steel plant jobs in Punjab",
  "Fatehgarh Sahib", "SAS Nagar", "GT Road steel belt",
  "steel jobs in India", "rolling mill jobs India", "induction furnace operator jobs"
];

// Visible All-India regions / districts for UI dropdowns
const STATES = [
  "Ludhiana Region", "Fatehgarh Sahib Belt", "Tricity (Chandigarh–Mohali)", "Patiala Belt",
  "Jalandhar–Amritsar", "Haryana (Karnal–Panipat)", "Delhi NCR", "Gujarat",
  "Maharashtra", "Chhattisgarh", "Odisha", "Jharkhand", "Tamil Nadu", "Karnataka", "West Bengal", "Other City"
];

const LOC_HUBS = [
  { city: "Mandi Gobindgarh", state: "Fatehgarh Sahib Belt", tag: "Induction Melting & Rolling Hub", img: "images/banner-post-job.jpg" },
  { city: "Ludhiana", state: "Ludhiana Region", tag: "Focal Point · Auto Forging & Fasteners", img: "images/hero-steel-plant.jpg" },
  { city: "Mohali", state: "Tricity (Chandigarh–Mohali)", tag: "JLPL Sec 82 · Precision CNC & Engineering", img: "images/steel-hiring.jpg" },
  { city: "Chandigarh", state: "Tricity (Chandigarh–Mohali)", tag: "Industrial Area I & II · Steel HQ & Sales", img: "images/plant-campus.jpg" },
  { city: "Zirakpur", state: "Tricity (Chandigarh–Mohali)", tag: "Highway Steel Yard & Dispatch Hub", img: "images/banner-coils.jpg" },
  { city: "Patiala", state: "Patiala Belt", tag: "Heavy Fabrication & Structural Sheds", img: "images/banner-plant-night.jpg" },
  { city: "Jalandhar", state: "Jalandhar–Amritsar", tag: "Focal Point · Pipe Fittings & Hand Tools", img: "images/hero-steel-plant.jpg" },
  { city: "Amritsar", state: "Jalandhar–Amritsar", tag: "Steel Wire Drawing & Rolling Units", img: "images/plant-campus.jpg" },
  { city: "Khanna", state: "Ludhiana Region", tag: "GT Road · Re-Rolling & Ingot Mills", img: "images/banner-post-job.jpg" },
  { city: "Rajpura", state: "Patiala Belt", tag: "TMT Bar Mills & Industrial Estate", img: "images/banner-coils.jpg" },
  { city: "Dera Bassi", state: "Tricity (Chandigarh–Mohali)", tag: "Steel Tubes & Cold Rolling Corridor", img: "images/steel-hiring.jpg" },
  { city: "Batala", state: "Jalandhar–Amritsar", tag: "Cast Iron Foundry & Machine Tools", img: "images/banner-plant-night.jpg" },
  { city: "Bathinda", state: "Other City", tag: "Industrial Growth Centre & Stockyards", img: "images/plant-campus.jpg" },
  { city: "Phagwara", state: "Jalandhar–Amritsar", tag: "Auto Forging & Steel Components", img: "images/hero-steel-plant.jpg" },
  { city: "Karnal", state: "Haryana (Karnal–Panipat)", tag: "Sec 3 HSIDC · Agro-Steel & Fabrication", img: "images/banner-coils.jpg" },
  { city: "Raipur", state: "Chhattisgarh", tag: "Siltara & Urla Integrated Steel Cluster", img: "images/banner-plant-night.jpg" },
  { city: "Jamshedpur", state: "Jharkhand", tag: "Adityapur Industrial Steel Hub", img: "images/plant-campus.jpg" },
  { city: "Pune", state: "Maharashtra", tag: "Bhosari MIDC · Precision & Auto Steel", img: "images/steel-hiring.jpg" }
];

const CITIES = LOC_HUBS.map(h => h.city);
const ST = ["Applied", "Under Review", "Shortlisted", "Interview", "Offered", "Hired", "Rejected", "Withdrawn"];
const TYPES = ["Permanent", "Temporary", "Contract", "Project-Based"];
const SHIFTS = ["Day Shift", "Night Shift", "Rotational Shift (8 hrs)", "12-Hour Shift", "General Shift"];
const EDUS = ["Any / 8th-10th", "10th / 12th Pass", "ITI / NCVT", "Diploma", "B.Tech / B.E.", "Graduate / Post-Graduate"];
const EDU_RANK = Object.fromEntries(EDUS.map((e, i) => [e, i]));
const BENEFITS = ["PF / ESI", "Free Accommodation", "Canteen / Meals", "Overtime Paid", "Safety Gear (PPE)", "Transport Facility"];
const DOCS_REQ = ["Education / ITI Certificate", "Experience Letter", "Skill / Trade Certificate", "Medical Fitness Certificate", "Bank Details (Salary)", "Photo ID"];
const POP = ["MIG Welder", "Rolling Mill Operator", "Mechanical Fitter", "CNC Operator", "Induction Furnace Operator", "Plant Supervisor"];

const STORAGE_KEY = "ldsteeljobs_india_v5";
const WIN = 6e5;
let D = null;
let firestoreSaveQueue = Promise.resolve();

const today = (offset = 0) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);
const jobCatIdx = title => {
  const found = TITLES.find(a => a[0].toLowerCase() === String(title || "").toLowerCase());
  return found ? found[1] : 9;
};

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, "0")).join("");
}

function saveDB() {
  const ok = saveLocalDB();
  if (D?.me && location.protocol !== "file:") {
    firestoreSaveQueue = firestoreSaveQueue
      .then(() => persistCurrentFirestoreData())
      .catch(error => {
        console.error("Firestore save failed", error);
      });
  }
  return ok;
}

async function persistCurrentFirestoreData() {
  if (location.protocol === "file:") return;
  const { auth, db, collection, deleteDoc, doc, getDocs, query, setDoc, where } = await getFirebaseServices();
  await auth.authStateReady();
  const signedIn = auth.currentUser;
  if (!signedIn || !D || D.me !== signedIn.uid) return;
  const user = D.users.find(u => u.id === signedIn.uid || u.authId === signedIn.uid);
  if (!user) return;

  try {
    await persistFirebaseProfile(user);
  } catch (e) {
    console.warn("Profile sync skipped:", e);
  }
  if (user.company) {
    try {
      await setDoc(doc(db, "companies", signedIn.uid), {
        ownerUid: signedIn.uid,
        name: user.name || "",
        company: user.company,
        photo: user.photo || "",
        headline: user.headline || "",
        city: user.ploc || "",
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (e) {
      console.warn("Company sync skipped:", e);
    }
  }

  const ownedJobs = D.jobs.filter(j => j.owner === signedIn.uid);
  const savedJobIds = new Set(ownedJobs.map(job => String(job.id)));
  try {
    const existingJobs = await getDocs(query(collection(db, "jobs"), where("ownerUid", "==", signedIn.uid)));
    for (const snapshot of existingJobs.docs) {
      if (!savedJobIds.has(snapshot.id)) await deleteDoc(snapshot.ref);
    }
    for (const job of ownedJobs) {
      await setDoc(doc(db, "jobs", String(job.id)), { ...job, ownerUid: signedIn.uid });
    }
  } catch (e) {
    console.warn("Jobs sync skipped:", e);
  }

  const visibleApps = D.apps.filter(app => app.u === signedIn.uid || D.jobs.some(j => j.id === app.j && j.owner === signedIn.uid));
  for (const app of visibleApps) {
    const job = D.jobs.find(j => j.id === app.j);
    const safeApp = JSON.parse(JSON.stringify(app));
    if (safeApp.details?.cvData?.startsWith?.("data:")) {
      try {
        safeApp.details.cvUrl = await firebaseStoreDataUrl(
          `users/${signedIn.uid}/applications/${app.id}/resume`,
          safeApp.details.cvData
        );
        delete safeApp.details.cvData;
      } catch (e) {
        if (safeApp.details.cvData.length > 250000) delete safeApp.details.cvData;
      }
    }
    if (safeApp.details?.extraDocData?.startsWith?.("data:")) {
      try {
        safeApp.details.extraDocUrl = await firebaseStoreDataUrl(
          `users/${signedIn.uid}/applications/${app.id}/document`,
          safeApp.details.extraDocData
        );
        delete safeApp.details.extraDocData;
      } catch (e) {
        if (safeApp.details.extraDocData.length > 250000) delete safeApp.details.extraDocData;
      }
    }
    try {
      await setDoc(doc(db, "applications", String(app.id)), {
        ...safeApp,
        applicantUid: app.u,
        employerUid: job?.owner || app.employerUid || "seed",
        jobId: app.j
      }, { merge: true });
    } catch (e) {
      console.warn("Application sync skipped:", app.id, e);
    }
  }

  const savedRef = collection(db, "users", signedIn.uid, "savedJobs");
  const savedDocs = await getDocs(savedRef);
  const wantedSaved = new Set(D.saved.filter(s => s.u === signedIn.uid).map(s => String(s.j)));
  for (const saved of D.saved.filter(s => s.u === signedIn.uid)) {
    await setDoc(doc(db, "users", signedIn.uid, "savedJobs", String(saved.j)), { jobId: String(saved.j), addedAt: saved.addedAt || new Date().toISOString() });
  }
  for (const saved of savedDocs.docs) {
    if (!wantedSaved.has(saved.id)) await deleteDoc(saved.ref);
  }

  for (const notification of D.notifications.filter(n => n.u === signedIn.uid)) {
    await setDoc(doc(db, "users", signedIn.uid, "notifications", String(notification.id)), notification);
  }
}

function seedJobs() {
  const rows = [
    ["Induction Furnace Operator", "Gobindgarh Ispat Udyog", "Induction Melting & Billets", "Mandi Gobindgarh", "Fatehgarh Sahib Belt", 24000, 34000, 3, "Permanent", "Direct", 1, "12-Hour Shift", "10th / 12th Pass", "15T Induction Furnace, Alloy Charging, Pyrometer Check, Lining Patching", "SMS & Melting", "Immediate", ["PF / ESI", "Free Accommodation", "Overtime Paid", "Safety Gear (PPE)"], ["Experience Letter", "Medical Fitness Certificate"], "Harpreet Singh Gill", "+91 98140 22310", "hr@gobindgarhispat.in", "Walk-in Furnace Floor Test", "Amloh Road Industrial Zone, Mandi Gobindgarh", "Operate 15-ton induction furnace heats from scrap charging to ladle tapping, maintain bath temperature logs, and coordinate slag skimming with shift melters."],
    ["MIG Welder", "Doaba Heavy Fab Works", "Structural Fabrication", "Ludhiana", "Ludhiana Region", 19500, 27000, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "MIG Welding, CO2 Welding, 6G Pipe, Structural Drawing", "Fabrication Bay B", "Immediate", ["PF / ESI", "Safety Gear (PPE)", "Overtime Paid"], ["Education / ITI Certificate", "Experience Letter"], "Rajesh Sharma", "+91 98150 11223", "jobs@doabafab.in", "Practical Bead Test + HR", "Focal Point Phase VIII, Ludhiana", "Perform multi-pass MIG/CO2 welding on heavy steel girders, crane beams, and industrial hoppers as per WPS drawings with ultrasonic weld clearance."],
    ["CNC Operator", "Sahibzada Precision Alloys", "CNC & Precision Machining", "Mohali", "Tricity (Chandigarh–Mohali)", 22000, 31000, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "CNC Turning, Fanuc Control, Offset Setting, Micrometer", "Precision Machine Shop", "Within 7 days", ["PF / ESI", "Canteen / Meals", "Transport Facility"], ["Education / ITI Certificate", "Skill / Trade Certificate"], "Simranjit Kaur", "+91 98760 44190", "careers@sahibzadaalloys.in", "Machine Trial + Interview", "JLPL Sector 82, Mohali", "Set up jaws and tool offsets on Fanuc CNC turning centers for forged steel shafts and flanges, verifying tolerances within 0.02 mm."],
    ["Mechanical Engineer", "Tricity Steel & Rolling Ltd.", "Steel Distribution & Mill Ops", "Chandigarh", "Tricity (Chandigarh–Mohali)", 36000, 54000, 4, "Permanent", "Direct", 1, "General Shift", "B.Tech / B.E.", "Preventive Maintenance, AutoCAD, Rolling Stand Hydraulics, BOM", "Plant Engineering", "Within 15 days", ["PF / ESI", "Canteen / Meals", "Transport Facility"], ["Education / ITI Certificate", "Experience Letter"], "Vikram Malhotra", "+91 98142 77880", "hr@tricitysteel.in", "Technical + Management Round", "Industrial Area Phase II, Chandigarh", "Oversee mechanical reliability, spare-parts planning, and shutdown schedules across partner rolling mills in the Tricity industrial belt."],
    ["Logistics Manager", "Zirakpur Steel Terminal", "Steel Logistics & Stockyard", "Zirakpur", "Tricity (Chandigarh–Mohali)", 30000, 44000, 3, "Permanent", "Direct", 1, "General Shift", "Graduate / Post-Graduate", "Coil Dispatch, Weighbridge Billing, Fleet Scheduling, E-Way Bill", "Yard & Dispatch", "Immediate", ["PF / ESI", "Canteen / Meals"], ["Experience Letter", "Bank Details (Salary)"], "Manpreet Bedi", "+91 98722 66104", "ops@zirakpursteel.in", "Direct Yard Interview", "Ambala-Chandigarh Highway Yard, Zirakpur", "Manage daily dispatch of HR coils, TMT bundles, and MS angles across northern routes, coordinating trailers, weighbridge slips, and e-way bills."],
    ["Mechanical Fitter", "Patiala Forge & Rolling", "Forging & Mill Maintenance", "Patiala", "Patiala Belt", 20000, 28000, 2, "Permanent", "Direct", 1, "Day Shift", "ITI / NCVT", "Bearing Replacement, Gearbox Alignment, Coupling Fitment, Gas Cutting", "Mill Maintenance", "Immediate", ["PF / ESI", "Free Accommodation", "Overtime Paid", "Safety Gear (PPE)"], ["Education / ITI Certificate", "Experience Letter"], "Gurinder Singh", "+91 98155 33901", "hr@patialaforge.in", "Walk-in Trade Assessment", "Focal Point Extension, Patiala", "Handle breakdown and preventive fitting work on roughing and finishing rolling stands, conveyor rollers, and cooling bed shear assemblies."],
    ["Quality Control Inspector", "Jalandhar Bright Bars", "Bright Bars & Pipe Fittings", "Jalandhar", "Jalandhar–Amritsar", 21000, 29000, 2, "Permanent", "Direct", 1, "General Shift", "Diploma", "UTM Testing, Hardness Tester, Spectrometer Check, Mill QA", "Metallurgical Lab", "Within 7 days", ["PF / ESI", "Canteen / Meals", "Safety Gear (PPE)"], ["Education / ITI Certificate", "Experience Letter"], "Nitin Mahajan", "+91 98141 90812", "qa@jalandharbright.in", "Lab Skill Check + Interview", "Focal Point Gadai Pur, Jalandhar", "Conduct tensile, hardness, and surface crack inspections on EN8/EN19 bright steel bars and maintain batch test certificates for export dispatch."],
    ["Rolling Mill Operator", "Amritsar Steel Strip Mills", "Cold & Hot Strip Rolling", "Amritsar", "Jalandhar–Amritsar", 23000, 33000, 3, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "10th / 12th Pass", "Pass Setting, Guide Alignment, Strip Thickness Gauge, Shearing", "Rolling Mill Line 2", "Immediate", ["PF / ESI", "Free Accommodation", "Overtime Paid"], ["Experience Letter", "Bank Details (Salary)"], "Kulwant Singh", "+91 98159 20411", "plant@amritsarstrips.in", "Walk-in at Mill Gate", "Focal Point Mehta Road, Amritsar", "Control rolling pass reductions, guide box alignment, and looper tension for MS strip and patti production with minimal cobble downtime."],
    ["Scrap Buyer", "Khanna Ferrous Recyclers", "Ferrous Scrap & Grading", "Khanna", "Ludhiana Region", 26000, 42000, 2, "Permanent", "Direct", 1, "Day Shift", "Graduate / Post-Graduate", "HMS 1 & 2 Grading, Sponge Iron Pricing, Mandi Auctions, Vendor Sourcing", "Procurement & Yard", "Immediate", ["PF / ESI", "Transport Facility"], ["Experience Letter", "Bank Details (Salary)"], "Rakesh Bansal", "+91 98143 55092", "scrap@khannarecyclers.in", "Yard Assessment + HR", "G.T. Road Steel Corridor, Khanna", "Inspect incoming melting scrap, sponge iron, and turning borings; negotiate lot pricing with Mandi Gobindgarh and Khanna suppliers."],
    ["Production Supervisor", "Rajpura TMT Rolling Co.", "TMT Bar Manufacturing", "Rajpura", "Patiala Belt", 28000, 40000, 4, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "Diploma", "TMT Quenching Box, Shift Output Target, Labour Handling, Safety Audit", "Production Floor", "Within 7 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals"], ["Education / ITI Certificate", "Experience Letter"], "Sandeep Sharma", "+91 98764 11805", "hr@rajpuratmt.in", "Plant Round + HR Interview", "Focal Point Rajpura", "Lead a 28-worker rolling mill shift producing Fe-500D TMT bars, tracking hourly tonnage, billet heating yield, and zero-LTI safety discipline."],
    ["Crane Operator", "Dera Bassi Cold Tubes", "ERW Pipes & Steel Tubes", "Dera Bassi", "Tricity (Chandigarh–Mohali)", 19000, 26000, 2, "Permanent", "Direct", 1, "12-Hour Shift", "10th / 12th Pass", "EOT Overhead Crane 20T, Coil Unloading, Sling Rigging, Cabin Control", "Coil Bay", "Immediate", ["PF / ESI", "Free Accommodation", "Overtime Paid", "Safety Gear (PPE)"], ["Experience Letter", "Skill / Trade Certificate"], "Jaswinder Singh", "+91 98151 77430", "jobs@derabassitubes.in", "Cabin Practical Test", "Barwala Road Steel Belt, Dera Bassi", "Safely lift and position 15–20 ton HR steel coils onto slitting decoilers and stack finished ERW pipe bundles for trailer loading."],
    ["Electrical Technician", "Batala Foundry & Castings", "Cast Iron Foundry", "Batala", "Jalandhar–Amritsar", 18500, 26500, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "HT/LT Switchgear, Induction Panel, VFD Drive, Motor Rewinding", "Electrical Maintenance", "Immediate", ["PF / ESI", "Safety Gear (PPE)", "Overtime Paid"], ["Education / ITI Certificate", "Experience Letter"], "Tarsem Lal", "+91 98148 39201", "hr@batalafoundry.in", "Panel Test + Interview", "Focal Point Batala", "Troubleshoot VFD drives, capacitor banks, furnace cooling pumps, and 440V distribution panels across cupola and shot-blasting bays."],
    ["Safety Officer", "Malwa Infra & Alloys", "Structural Steel & Fabrication", "Bathinda", "Other City", 27000, 38000, 3, "Permanent", "Direct", 0, "General Shift", "Diploma", "Industrial Safety, Work-at-Height Permit, Fire Drill, PPE Compliance", "HSE & Compliance", "Within 15 days", ["PF / ESI", "Free Accommodation", "Safety Gear (PPE)"], ["Education / ITI Certificate", "Experience Letter"], "Deepak Garg", "+91 94170 61234", "hse@malwaalloys.in", "Phone + Site Audit Round", "Industrial Growth Centre, Bathinda", "Enforce daily toolbox talks, hot-work permits, crane rigging checklists, and fire readiness across structural fabrication and stockyard teams."],
    ["CNC Operator", "Phagwara Auto Forgings", "Forged Steel Components", "Phagwara", "Jalandhar–Amritsar", 21000, 30000, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "VMC & CNC Milling, Bore Gauge, Tool Life Monitoring", "CNC Cell 3", "Immediate", ["PF / ESI", "Canteen / Meals", "Overtime Paid"], ["Education / ITI Certificate"], "Paramjit Singh", "+91 98146 88321", "careers@phagwaraforgings.in", "Shopfloor Trial + HR", "G.T. Road Chachoki, Phagwara", "Run high-volume CNC turning and VMC drilling batches on forged steel yokes and gears, logging SPC dimensions every 20 pieces."],
    ["Skilled Labour", "Karnal Steel & Agro Fab", "Steel Fabrication & Sheds", "Karnal", "Haryana (Karnal–Panipat)", 15000, 19500, 0, "Contract", "Contract", 1, "Day Shift", "Any / 8th-10th", "Grinding, Plate Marking, Material Shifting, Welder Helper", "Fabrication Yard", "Immediate", ["Free Accommodation", "Overtime Paid", "Safety Gear (PPE)"], ["Photo ID", "Bank Details (Salary)"], "Anil Hooda", "+91 98120 44910", "jobs@karnalsteelfab.in", "Walk-in Gate Screening", "Sector 3 HSIDC, Karnal", "Assist fabricators and MIG welders with bevel grinding, angle-iron cutting, steel plate stacking, and shed erection site prep."],
    ["Mechanical Engineer", "Bharat Steel Rolling", "Integrated Steel Rolling", "Raipur", "Chhattisgarh", 35000, 55000, 4, "Permanent", "Direct", 1, "General Shift", "B.Tech / B.E.", "Rolling Mill Maintenance, AutoCAD, Preventive Maintenance", "Rolling Mill", "Within 15 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals"], ["Education / ITI Certificate", "Experience Letter"], "Anil Verma", "+91 94252 44556", "careers@bharatsteel.in", "Technical + HR Interview", "Siltara Industrial Area, Raipur", "Manage rolling mill stand maintenance, hydraulic systems, and shutdown execution for high-tonnage billet rolling operations."],
    ["Safety Officer", "Eastern Alloys", "Alloys & HSE", "Jamshedpur", "Jharkhand", 30000, 45000, 3, "Permanent", "Direct", 1, "General Shift", "Diploma", "Industrial Safety, PPE Audit, Fire & Hazard Control", "HSE Department", "Within 15 days", ["PF / ESI", "Free Accommodation", "Canteen / Meals", "Safety Gear (PPE)"], ["Education / ITI Certificate", "Experience Letter"], "S. K. Mishra", "+91 94311 66778", "safety.hr@easternalloys.in", "Phone + Plant Interview", "Adityapur Industrial Area, Jamshedpur", "Lead plant safety audits, crane inspection logs, and hot-metal PPE compliance across alloy melting units."],
    ["CNC Operator", "Precision Metals", "Precision Machining", "Pune", "Maharashtra", 22000, 32000, 2, "Permanent", "Direct", 1, "Rotational Shift (8 hrs)", "ITI / NCVT", "CNC Turning, Fanuc Control, Vernier & Micrometer", "Machining Shop", "Within 7 days", ["PF / ESI", "Canteen / Meals", "Transport Facility"], ["Education / ITI Certificate"], "Sneha Kulkarni", "+91 97654 22110", "jobs@precisionmetals.in", "Skill Test + Interview", "Bhosari MIDC, Pune", "Operate multi-axis CNC turning centers for automotive forged steel shafts and industrial flanges."]
  ];

  return rows.map((r, i) => ({
    id: `seed_${[r[0], r[1], r[3]].join("_").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")}`,
    title: r[0],
    cat: jobCatIdx(r[0]),
    company: r[1],
    sector: r[2],
    city: r[3],
    state: r[4],
    min: r[5],
    max: r[6],
    exp: r[7],
    type: r[8],
    hire: r[9],
    v: !!r[10],
    owner: "seed",
    vac: 4 + (i % 4),
    shift: r[11],
    hours: r[11].includes("12") ? "12 hrs / 6 days" : "8 hrs / 6 days",
    edu: r[12],
    skills: r[13],
    dept: r[14],
    joining: r[15],
    deadline: today(-20 - i),
    benefits: r[16],
    docsReq: r[17],
    hrName: r[18],
    hrPhone: r[19],
    hrEmail: r[20],
    interviewMode: r[21],
    address: r[22],
    desc: r[23],
    conditions: {
      reqResume: r[7] >= 2,
      reqEmail: true,
      reqPhone: true,
      reqExpMin: r[7],
      reqEdu: r[12],
      reqLoc: "All India / Ready to Relocate"
    },
    date: today(i % 7),
    open: true
  }));
}

async function loadFirestoreState() {
  const { auth, collection, db, doc, getDoc, getDocs, query, where } = await getFirebaseServices();
  await auth.authStateReady();
  const signedIn = auth.currentUser;
  const oldUsers = D.users || [];
  const oldJobs = D.jobs || [];
  const oldApps = D.apps || [];
  const oldSaved = D.saved || [];
  const oldNotifications = D.notifications || [];
  const cachedUser = signedIn ? oldUsers.find(u => u.id === signedIn.uid || u.authId === signedIn.uid) : null;
  const legacyUser = signedIn
    ? oldUsers.find(u => u.id !== signedIn.uid && String(u.email || "").toLowerCase() === String(signedIn.email || "").toLowerCase())
    : null;

  const [jobsSnap, companiesSnap] = await Promise.all([
    getDocs(collection(db, "jobs")),
    getDocs(collection(db, "companies"))
  ]);
  const jobsById = new Map(seedJobs().map(job => [String(job.id), job]));
  for (const job of oldJobs) {
    if (job && job.id) jobsById.set(String(job.id), job);
  }
  jobsSnap.forEach(snapshot => jobsById.set(snapshot.id, { id: snapshot.id, ...snapshot.data() }));
  if (signedIn && legacyUser) {
    for (const job of oldJobs.filter(item => item.owner === legacyUser.id)) {
      const migratedJob = { ...job, owner: signedIn.uid };
      if (!jobsById.has(String(job.id))) jobsById.set(String(job.id), migratedJob);
    }
  }
  D.jobs = [...jobsById.values()];

  const companies = companiesSnap.docs.map(snapshot => {
    const company = snapshot.data();
    return {
      id: snapshot.id,
      authId: snapshot.id,
      role: "employer",
      name: company.name || company.company || "Employer",
      company: company.company || "",
      photo: company.photo || "",
      headline: company.headline || "",
      ploc: company.city || "",
      vs: company.vs || "Unverified"
    };
  });

  const mergeUsers = (...lists) => {
    const map = new Map();
    for (const list of lists) {
      for (const u of (list || [])) {
        if (u && u.id) map.set(String(u.id), { ...(map.get(String(u.id)) || {}), ...u });
      }
    }
    return [...map.values()];
  };

  if (!signedIn) {
    D.users = mergeUsers(oldUsers, companies);
    D.apps = oldApps;
    D.saved = oldSaved;
    D.notifications = oldNotifications;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(D)); } catch (e) { }
    return;
  }

  const userSnap = await getDoc(doc(db, "users", signedIn.uid));
  let profile = userSnap.exists()
    ? { ...userSnap.data(), id: signedIn.uid, authId: signedIn.uid }
    : authProfileFromUser(signedIn, cachedUser || legacyUser || {});
  if (profile.cvUrl && !profile.cvData) profile.cvData = profile.cvUrl;
  if (legacyUser || (!userSnap.exists() && cachedUser)) {
    profile = { ...(legacyUser || cachedUser), ...profile, id: signedIn.uid, authId: signedIn.uid };
    delete profile.pw;
  }
  D.me = signedIn.uid;
  D.users = mergeUsers(oldUsers, companies, [profile]);

  const [candidateApps, employerApps, savedSnap, notificationsSnap] = await Promise.all([
    getDocs(query(collection(db, "applications"), where("applicantUid", "==", signedIn.uid))),
    getDocs(query(collection(db, "applications"), where("employerUid", "==", signedIn.uid))),
    getDocs(collection(db, "users", signedIn.uid, "savedJobs")),
    getDocs(collection(db, "users", signedIn.uid, "notifications"))
  ]);
  const remoteApps = new Map();
  for (const app of oldApps) {
    if (app && app.id) {
      const migrated = legacyUser && app.u === legacyUser.id ? { ...app, u: signedIn.uid } : app;
      remoteApps.set(String(migrated.id), migrated);
    }
  }
  for (const snapshot of [...candidateApps.docs, ...employerApps.docs]) {
    const value = snapshot.data();
    const localApp = remoteApps.get(snapshot.id);
    remoteApps.set(snapshot.id, {
      ...(localApp || {}),
      ...value,
      details: value.details ? {
        ...(localApp?.details || {}),
        ...value.details,
        cvData: value.details.cvUrl || value.details.cvData || localApp?.details?.cvData || "",
        extraDocData: value.details.extraDocUrl || value.details.extraDocData || localApp?.details?.extraDocData || ""
      } : localApp?.details,
      id: snapshot.id,
      u: value.applicantUid || value.u || localApp?.u,
      j: value.jobId || value.j || localApp?.j
    });
  }
  D.apps = [...remoteApps.values()];
  const applicationProfiles = D.apps
    .filter(app => app.u !== signedIn.uid && app.details)
    .map(app => ({
      id: app.u,
      name: app.details.name || "Candidate",
      email: app.details.email || "",
      phone: app.details.phone || "",
      photo: app.details.photo || "",
      role: "seeker"
    }));
  for (const applicant of applicationProfiles) {
    if (!D.users.some(user => user.id === applicant.id)) D.users.push(applicant);
  }
  const savedMap = new Map();
  for (const s of oldSaved) {
    const uId = legacyUser && s.u === legacyUser.id ? signedIn.uid : s.u;
    if (uId && s.j) savedMap.set(`${uId}:${s.j}`, { u: uId, j: s.j });
  }
  savedSnap.docs.forEach(snapshot => savedMap.set(`${signedIn.uid}:${snapshot.id}`, { u: signedIn.uid, j: snapshot.id }));
  D.saved = [...savedMap.values()];

  const notifMap = new Map();
  for (const n of oldNotifications) {
    const uId = legacyUser && n.u === legacyUser.id ? signedIn.uid : n.u;
    if (n && n.id) notifMap.set(String(n.id), { ...n, u: uId });
  }
  notificationsSnap.docs.forEach(snapshot => notifMap.set(snapshot.id, { ...snapshot.data(), id: snapshot.id, u: signedIn.uid }));
  D.notifications = [...notifMap.values()];
  // Sync assigned admin role & hydrate admin collections if permitted by Firestore rules
  try {
    const emailLow = String(signedIn.email || "").trim().toLowerCase();
    const roleDoc = await getDoc(doc(db, "adminRoles", emailLow)).catch(() => null);
    if (roleDoc && roleDoc.exists()) {
      D.adminRoles = D.adminRoles || defaultAdminRoles();
      D.adminRoles[emailLow] = { email: emailLow, ...roleDoc.data() };
      const resolved = getAdminTier(emailLow);
      if (resolved) profile.role = resolved;
    }
    if (getAdminTier(profile)) {
      const [rolesSnap, usersSnap, loginSnap, logsSnap] = await Promise.all([
        getDocs(collection(db, "adminRoles")).catch(() => null),
        getDocs(collection(db, "users")).catch(() => null),
        getDocs(collection(db, "loginLogs")).catch(() => null),
        getDocs(collection(db, "adminLogs")).catch(() => null)
      ]);
      if (rolesSnap) {
        D.adminRoles = { ...(D.adminRoles || defaultAdminRoles()) };
        rolesSnap.forEach(s => { D.adminRoles[s.id.toLowerCase()] = { email: s.id.toLowerCase(), ...s.data() }; });
      }
      if (usersSnap) {
        const fetched = usersSnap.docs.map(s => ({ id: s.id, ...s.data() }));
        D.users = mergeUsers(D.users, fetched);
      }
      if (loginSnap) {
        const lm = new Map((D.loginLogs || []).map(x => [x.id, x]));
        loginSnap.forEach(s => lm.set(s.id, { id: s.id, ...s.data() }));
        D.loginLogs = [...lm.values()].sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 500);
      }
      if (logsSnap) {
        const am = new Map((D.adminLogs || []).map(x => [x.id, x]));
        logsSnap.forEach(s => am.set(s.id, { id: s.id, ...s.data() }));
        D.adminLogs = [...am.values()].sort((a, b) => String(b.at || "").localeCompare(String(a.at || ""))).slice(0, 300);
      }
    }
  } catch (e) { }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(D)); } catch (e) { }
  if (!userSnap.exists()) await persistCurrentFirestoreData();
}

async function initDB() {
  try {
    D = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    D = null;
  }

  if (!D) {
    let prev = null;
    try {
      prev = JSON.parse(localStorage.getItem("ldsteeljobs_punjab_v4")) ||
        JSON.parse(localStorage.getItem("ldsteeljobs_v3")) ||
        JSON.parse(localStorage.getItem("ldsteeljobs_v2"));
    } catch (e) { }

    D = {
      users: (prev && Array.isArray(prev.users) && prev.users.length) ? prev.users : [
        {
          id: "admin",
          role: "admin",
          name: "Administrator",
          email: "admin@ldsteeljobs.in",
          pw: await sha256("admin@ldsteeljobs.inAdmin@123")
        }
      ],
      jobs: seedJobs(),
      apps: [],
      saved: [],
      notifications: [],
      adminLogs: [],
      seoLog: { updatedAt: today(), indexedCities: [], indexedUrls: 0 },
      inquiries: (prev && Array.isArray(prev.inquiries)) ? prev.inquiries : [],
      me: prev ? prev.me : null,
      rl: {}
    };
    syncDynamicSEOIndex();
    saveDB();
  }
  if (!Array.isArray(D.notifications)) { D.notifications = []; saveDB(); }
  if (!Array.isArray(D.adminLogs)) { D.adminLogs = []; saveDB(); }
  if (!Array.isArray(D.loginLogs)) { D.loginLogs = []; saveLocalDB(); }
  if (!D.adminRoles || typeof D.adminRoles !== "object") { D.adminRoles = defaultAdminRoles(); saveDB(); }
  else {
    D.adminRoles[DEVELOPER_ADMIN_EMAIL] = defaultAdminRoles()[DEVELOPER_ADMIN_EMAIL];
    if (!D.adminRoles[DEFAULT_SYSTEM_ADMIN_EMAIL] && !D.adminRolesRevoked?.[DEFAULT_SYSTEM_ADMIN_EMAIL]) {
      D.adminRoles[DEFAULT_SYSTEM_ADMIN_EMAIL] = defaultAdminRoles()[DEFAULT_SYSTEM_ADMIN_EMAIL];
    }
  }
  if (!D.seoLog) { syncDynamicSEOIndex(); saveDB(); }
  if (location.protocol !== "file:") {
    // Do not block initial render on remote Firestore fetch; hydrate in background and notify UI.
    Promise.race([
      loadFirestoreState(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Firestore load timed out")), 3500))
    ])
      .then(() => {
        if (typeof document !== "undefined" && typeof Event === "function") {
          document.dispatchEvent(new Event("ld:saved-changed"));
        }
      })
      .catch(error => {
        console.warn("Firestore data is not available yet; keeping the local cache.", error);
      });
  }
  return D;
}

const currentUser = () => D.users.find(u => u.id === D.me || (D.me && u.authId === D.me)) || null;
const findJob = id => D.jobs.find(j => j.id === id) || null;
const liveJobs = () => D.jobs.filter(j => j.open);
const jobCat = j => typeof j.cat === "number" ? j.cat : jobCatIdx(j.title);

const jobVerified = j => {
  if (j.owner === "seed") return !!j.v;
  const owner = D.users.find(u => u.id === j.owner);
  return owner ? owner.vs === "Verified" : false;
};

const companyPhoto = j => {
  if (j.owner === "seed") return "";
  const owner = D.users.find(u => u.id === j.owner);
  return owner?.photo || "";
};

const getQuery = () => new URLSearchParams(location.search);

// --- Dynamic Cities, Areas, SEO Keywords & Auto-Updating Sitemap ---
function getDynamicLocations() {
  const hubMap = new Map(LOC_HUBS.map(h => [h.city.toLowerCase(), { ...h }]));
  liveJobs().forEach(j => {
    const city = String(j.city || "").trim();
    if (!city) return;
    const key = city.toLowerCase();
    if (!hubMap.has(key)) {
      hubMap.set(key, {
        city,
        state: j.state || "Other City",
        tag: j.dept ? `${j.dept} · Active Steel Area` : "Active Industrial City",
        img: "images/plant-campus.jpg",
        autoAdded: true
      });
    }
  });
  return [...hubMap.values()];
}

function getDynamicAreas() {
  const set = new Set();
  liveJobs().forEach(j => {
    if (j.city) set.add(j.city.trim());
    if (j.dept) set.add(j.dept.trim());
    if (j.address) {
      const part = j.address.split(",")[0].trim();
      if (part && part.length > 3) set.add(part);
    }
  });
  return [...set];
}

function getDynamicCompanies() {
  const names = new Set();
  liveJobs().forEach(j => { if (j.company) names.add(String(j.company).trim()); });
  (D?.users || []).forEach(u => { if (u.company && !isAdminRole(u.role)) names.add(String(u.company).trim()); });
  return [...names];
}

function getDynamicSEOKeywords(extra = "") {
  const dynCities = getDynamicLocations().map(h => `${h.city} steel jobs`);
  const dynTitles = [...new Set(liveJobs().map(j => `${j.title} ${j.city}`))];
  const dynCompanies = getDynamicCompanies().map(c => `${c} jobs`);
  const userCities = (D?.users || []).map(u => String(u.ploc || u.city || "").trim()).filter(c => c.length > 2 && !isAdminRole(c)).map(c => `${c} steel jobs`);
  const userSkills = (D?.users || []).flatMap(u => String(u.skills || "").split(/[,;/]+/)).map(s => s.trim()).filter(s => s.length > 2 && s.length < 32).slice(0, 40);
  const all = [
    ...HIDDEN_SEO_REGION_TERMS,
    ...dynCities,
    ...userCities,
    ...dynTitles,
    ...dynCompanies,
    ...userSkills,
    "Steel Industry Recruitment India",
    "Welder Fitter CNC Furnace Operator Jobs",
    "Rolling Mill Jobs India"
  ];
  if (extra) all.unshift(extra);
  return [...new Set(all)].join(", ");
}

function buildSitemapXml(baseUrl = "https://ldsteeljobs.com") {
  const staticPages = [
    ["index.html", "1.0", "daily"],
    ["jobs.html", "0.9", "hourly"],
    ["locations.html", "0.9", "daily"],
    ["categories.html", "0.85", "weekly"],
    ["companies.html", "0.85", "daily"],
    ["post-job.html", "0.8", "weekly"],
    ["about.html", "0.6", "monthly"],
    ["contact.html", "0.6", "monthly"],
    ["help.html", "0.6", "monthly"],
    ["privacy.html", "0.4", "yearly"],
    ["terms.html", "0.4", "yearly"],
    ["login.html", "0.3", "yearly"],
    ["register.html", "0.3", "yearly"]
  ];

  const urls = staticPages.map(([p, pri, freq]) =>
    `  <url><loc>${baseUrl}/${p}</loc><lastmod>${today()}</lastmod><changefreq>${freq}</changefreq><priority>${pri}</priority></url>`
  );

  // Auto-index every city (preset + newly posted custom cities)
  getDynamicLocations().forEach(h => {
    const cityJobs = liveJobs().filter(j => j.city.toLowerCase() === h.city.toLowerCase());
    const lastmod = cityJobs.length ? cityJobs.sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0].date : today();
    urls.push(`  <url><loc>${baseUrl}/jobs.html?loc=${encodeURIComponent(h.city)}</loc><lastmod>${lastmod}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>`);
  });

  // Auto-index every category
  CATS.forEach((_, idx) => {
    urls.push(`  <url><loc>${baseUrl}/jobs.html?cat=${idx}</loc><lastmod>${today()}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`);
  });

  // Auto-index every dynamic company search page
  getDynamicCompanies().forEach(c => {
    urls.push(`  <url><loc>${baseUrl}/jobs.html?q=${encodeURIComponent(c)}</loc><lastmod>${today()}</lastmod><changefreq>daily</changefreq><priority>0.75</priority></url>`);
  });

  // Auto-index every individual live job post
  liveJobs().forEach(j => {
    urls.push(`  <url><loc>${baseUrl}/job.html?id=${encodeURIComponent(j.id)}</loc><lastmod>${j.date || today()}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`);
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
}

function buildRobotsTxt(baseUrl = "https://ldsteeljobs.com") {
  const bots = [
    "*", "Googlebot", "Bingbot", "Applebot", "DuckDuckBot",
    "GPTBot", "OAI-SearchBot", "ChatGPT-User",
    "Google-Extended", "GoogleOther",
    "ClaudeBot", "Claude-Web", "anthropic-ai", "Claude-User",
    "GrokBot", "xAI-Bot",
    "Meta-ExternalAgent", "Meta-ExternalFetcher", "FacebookBot",
    "PerplexityBot", "Perplexity-User",
    "Applebot-Extended", "Amazonbot", "MistralAI-User", "cohere-ai", "DeepSeekBot", "YouBot", "Bytespider"
  ];
  return bots.map(b => `User-agent: ${b}\nAllow: /\nDisallow: /admin.html\nDisallow: /dashboard.html\nDisallow: /profile.html`).join("\n\n")
    + `\n\nSitemap: ${baseUrl}/sitemap.xml\nSitemap: https://ld-steel-jobs.vercel.app/sitemap.xml\n# LLMs context file: ${baseUrl}/llms.txt\n`;
}

function buildLlmsTxt(baseUrl = "https://ldsteeljobs.com") {
  const locs = getDynamicLocations();
  const cos = getDynamicCompanies();
  const jobs = liveJobs();
  return [
    "# LD Steel Jobs",
    "",
    "> India's dedicated Steel & Manufacturing Industry recruitment portal connecting verified steel plants, induction furnaces, rolling mills, foundries, and fabrication units with skilled workers, engineers, technicians, and plant managers.",
    "",
    `- Website: ${baseUrl} (also hosted at https://ld-steel-jobs.vercel.app)`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    `- Robots: ${baseUrl}/robots.txt`,
    `- Live Jobs Indexed: ${jobs.length}`,
    `- Active Cities Indexed: ${locs.length}`,
    `- Hiring Companies Indexed: ${cos.length}`,
    `- Updated: ${today()}`,
    "",
    "## Key Pages",
    `- [Home](${baseUrl}/index.html)`,
    `- [Find Jobs](${baseUrl}/jobs.html)`,
    `- [Categories](${baseUrl}/categories.html)`,
    `- [Companies](${baseUrl}/companies.html)`,
    `- [Locations](${baseUrl}/locations.html)`,
    `- [Post a Job](${baseUrl}/post-job.html)`,
    `- [About Us](${baseUrl}/about.html)`,
    `- [Help & Guide](${baseUrl}/help.html)`,
    `- [Contact Us](${baseUrl}/contact.html)`,
    `- [Privacy Policy](${baseUrl}/privacy.html)`,
    `- [Terms & Conditions](${baseUrl}/terms.html)`,
    "",
    "## Job Categories",
    ...CATS.map((c, i) => `- [${c.n}](${baseUrl}/jobs.html?cat=${i}): ${c.t.slice(0, 6).join(", ")}`),
    "",
    "## Active Industrial City Hubs",
    ...locs.map(h => `- [${h.city}](${baseUrl}/jobs.html?loc=${encodeURIComponent(h.city)}) (${h.tag || h.state})`),
    "",
    "## Active Hiring Companies",
    ...cos.slice(0, 50).map(c => `- [${c}](${baseUrl}/jobs.html?q=${encodeURIComponent(c)})`),
    "",
    "## Live SEO Keywords",
    getDynamicSEOKeywords(),
    ""
  ].join("\n");
}

function buildRobotsTxt(baseUrl = "https://ldsteeljobs.com") {
  const bots = [
    "*", "Googlebot", "Bingbot", "Applebot", "DuckDuckBot",
    "GPTBot", "OAI-SearchBot", "ChatGPT-User",
    "Google-Extended", "GoogleOther",
    "ClaudeBot", "Claude-Web", "anthropic-ai", "Claude-User",
    "GrokBot", "xAI-Bot",
    "Meta-ExternalAgent", "Meta-ExternalFetcher", "FacebookBot",
    "PerplexityBot", "Perplexity-User",
    "Applebot-Extended", "Amazonbot", "MistralAI-User", "cohere-ai", "DeepSeekBot", "YouBot", "Bytespider"
  ];
  return bots.map(b => `User-agent: ${b}\nAllow: /\nDisallow: /admin.html\nDisallow: /dashboard.html\nDisallow: /profile.html`).join("\n\n")
    + `\n\nSitemap: ${baseUrl}/sitemap.xml\nSitemap: https://ld-steel-jobs.vercel.app/sitemap.xml\n# LLMs context file: ${baseUrl}/llms.txt\n`;
}

function buildLlmsTxt(baseUrl = "https://ldsteeljobs.com") {
  const locs = getDynamicLocations();
  const cos = getDynamicCompanies();
  const jobs = liveJobs();
  return [
    "# LD Steel Jobs",
    "",
    "> India's dedicated Steel & Manufacturing Industry recruitment portal connecting verified steel plants, induction furnaces, rolling mills, foundries, and fabrication units with skilled workers, engineers, technicians, and plant managers.",
    "",
    `- Website: ${baseUrl} (also hosted at https://ld-steel-jobs.vercel.app)`,
    `- Sitemap: ${baseUrl}/sitemap.xml`,
    `- Robots: ${baseUrl}/robots.txt`,
    `- Live Jobs Indexed: ${jobs.length}`,
    `- Active Cities Indexed: ${locs.length}`,
    `- Hiring Companies Indexed: ${cos.length}`,
    `- Updated: ${today()}`,
    "",
    "## Key Pages",
    `- [Home](${baseUrl}/index.html)`,
    `- [Find Jobs](${baseUrl}/jobs.html)`,
    `- [Categories](${baseUrl}/categories.html)`,
    `- [Companies](${baseUrl}/companies.html)`,
    `- [Locations](${baseUrl}/locations.html)`,
    `- [Post a Job](${baseUrl}/post-job.html)`,
    `- [About Us](${baseUrl}/about.html)`,
    `- [Help & Guide](${baseUrl}/help.html)`,
    `- [Contact Us](${baseUrl}/contact.html)`,
    `- [Privacy Policy](${baseUrl}/privacy.html)`,
    `- [Terms & Conditions](${baseUrl}/terms.html)`,
    "",
    "## Job Categories",
    ...CATS.map((c, i) => `- [${c.n}](${baseUrl}/jobs.html?cat=${i}): ${c.t.slice(0, 6).join(", ")}`),
    "",
    "## Active Industrial City Hubs",
    ...locs.map(h => `- [${h.city}](${baseUrl}/jobs.html?loc=${encodeURIComponent(h.city)}) (${h.tag || h.state})`),
    "",
    "## Active Hiring Companies",
    ...cos.slice(0, 50).map(c => `- [${c}](${baseUrl}/jobs.html?q=${encodeURIComponent(c)})`),
    "",
    "## Live SEO Keywords",
    getDynamicSEOKeywords(),
    ""
  ].join("\n");
}

function syncDynamicSEOIndex() {
  if (!D) return;
  const cities = getDynamicLocations().map(h => h.city);
  const areas = getDynamicAreas();
  const companies = getDynamicCompanies();
  const kwList = getDynamicSEOKeywords().split(",").map(s => s.trim()).filter(Boolean);
  D.seoLog = {
    updatedAt: new Date().toISOString(),
    indexedCities: cities,
    indexedAreas: areas,
    indexedCompanies: companies,
    indexedKeywordsCount: kwList.length,
    indexedJobs: liveJobs().length,
    indexedUrls: 13 + cities.length + CATS.length + companies.length + liveJobs().length
  };
}

// --- Smart Job Matching Engine ---
function computeMatch(job, user) {
  if (!job || !user) return null;

  const reasons = [];
  const missing = [];
  let score = 0;

  // 1. Skills & Title Match (30 pts) + Interested Area Match (15 pts)
  const uTokens = (String(user.skills || "") + " " + String(user.headline || ""))
    .toLowerCase().split(/[\s,;/&]+/).filter(w => w.length > 2);
  const jCat = jobCat(job);
  const jHay = `${job.title} ${job.skills} ${job.dept} ${CATS[jCat]?.n || ""}`.toLowerCase();
  const matchedTokens = [...new Set(uTokens.filter(t => jHay.includes(t)))];

  if (matchedTokens.length >= 2) {
    score += 30;
    reasons.push(`Skills match (${matchedTokens.slice(0, 3).join(", ")})`);
  } else if (matchedTokens.length === 1) {
    score += 18;
    reasons.push(`Matched skill: ${matchedTokens[0]}`);
  } else {
    missing.push("Skills alignment");
  }

  const uInterests = Array.isArray(user.interests) ? user.interests.map(Number) : [];
  if (uInterests.includes(jCat)) {
    score += 15;
    reasons.push(`Interested area (${CATS[jCat]?.n.replace(" Jobs", "")})`);
  }

  // 2. City / Address Match (25 pts)
  const uLoc = (String(user.ploc || "") + " " + String(user.address || "")).toLowerCase();
  const jCity = String(job.city || "").toLowerCase();
  const jState = String(job.state || "").toLowerCase();
  if (uLoc.trim() && jCity && uLoc.includes(jCity)) {
    score += 25;
    reasons.push(`Same city (${job.city})`);
  } else if (uLoc.trim() && jState && uLoc.includes(jState.split(" ")[0])) {
    score += 18;
    reasons.push(`Nearby belt (${job.state})`);
  } else if (uLoc.trim()) {
    score += 10;
  } else {
    missing.push("Preferred city / address");
  }

  // 3. Experience Match (15 pts)
  const uExp = Number(user.exp || 0);
  const jExp = Number(job.exp || 0);
  if (uExp >= jExp) {
    score += 15;
    reasons.push(jExp ? `${uExp} yrs meets ${jExp}+ yrs req` : "Open to freshers");
  } else if (uExp >= jExp - 1) {
    score += 8;
    missing.push(`Prefers ${jExp}+ yrs experience`);
  } else {
    missing.push(`Requires ${jExp}+ yrs experience`);
  }

  // 4. Qualification Match (10 pts)
  const uRank = EDU_RANK[user.edu] ?? -1;
  const jRank = EDU_RANK[job.edu] ?? 0;
  if (uRank >= jRank) {
    score += 10;
    reasons.push(`Qualification (${user.edu || job.edu})`);
  } else if (user.edu) {
    score += 4;
    missing.push(`Prefers ${job.edu}`);
  } else {
    missing.push(`Qualification (${job.edu})`);
  }

  // 5. Salary Fit (5 pts)
  const uSal = Number(user.sal || 0);
  if (!uSal || uSal <= job.max) {
    score += 5;
    if (uSal) reasons.push("Salary within range");
  } else {
    missing.push(`Expected ₹${uSal.toLocaleString("en-IN")} > max ₹${job.max.toLocaleString("en-IN")}`);
  }

  const cond = job.conditions || {};
  const checks = [
    { label: "Email ID", ok: !cond.reqEmail || !!user.email },
    { label: "Contact No.", ok: !cond.reqPhone || !!user.phone },
    { label: "Resume (CV)", ok: !cond.reqResume || !!user.cv },
    { label: `Exp >= ${cond.reqExpMin ?? job.exp} yrs`, ok: uExp >= (cond.reqExpMin ?? job.exp) },
    { label: `Qualification (${cond.reqEdu || job.edu})`, ok: uRank >= (EDU_RANK[cond.reqEdu || job.edu] ?? 0) },
    { label: "Full Address", ok: !!(user.address || user.ploc) }
  ];

  return {
    score: Math.min(100, Math.max(10, score)),
    reasons,
    missing,
    checks,
    eligible: checks.every(c => c.ok)
  };
}

// --- Smart Notifications Engine ---
function addNotification(userId, title, body, link = "jobs.html", kind = "match") {
  if (!userId) return;
  D.notifications = D.notifications || [];
  D.notifications.unshift({
    id: uid(),
    u: userId,
    title,
    body,
    link,
    kind,
    read: false,
    date: today()
  });
  if (D.notifications.length > 200) D.notifications.length = 200;
}

function syncSmartJobAlerts(user) {
  if (!user || user.role !== "seeker") return;
  const alertsOn = user.alerts?.enabled !== false;
  if (!alertsOn) return;

  const existingLinks = new Set((D.notifications || []).filter(n => n.u === user.id).map(n => n.link));
  const matches = liveJobs()
    .map(j => ({ job: j, m: computeMatch(j, user) }))
    .filter(x => x.m && x.m.score >= 55)
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, 3);

  matches.forEach(({ job, m }) => {
    const link = `job.html?id=${encodeURIComponent(job.id)}`;
    if (!existingLinks.has(link)) {
      addNotification(
        user.id,
        `${m.score}% Job Match: ${job.title}`,
        `${job.company} in ${job.city} (${m.reasons[0] || "Matches your profile"})`,
        link,
        "match"
      );
    }
  });
  saveDB();
}

function notifySeekersForNewJob(job) {
  const jCat = jobCat(job);
  D.users.filter(u => u.role === "seeker" && u.alerts?.enabled !== false).forEach(u => {
    const m = computeMatch(job, u);
    const alertCity = (u.alerts?.city || "").toLowerCase();
    const cityHit = alertCity && job.city.toLowerCase().includes(alertCity);
    const interestHit = Array.isArray(u.interests) && u.interests.map(Number).includes(jCat);
    if ((m && m.score >= 55) || cityHit || interestHit) {
      addNotification(
        u.id,
        `Smart Job Alert: ${job.title} (${m ? m.score : 75}% match)`,
        `${job.company} · ${job.city}, ${job.state} · ₹${job.min.toLocaleString("en-IN")}–₹${job.max.toLocaleString("en-IN")}/mo`,
        `job.html?id=${encodeURIComponent(job.id)}`,
        "match"
      );
    }
  });
}

function userNotifications(userId) {
  return (D.notifications || []).filter(n => n.u === userId);
}

function unreadNotifCount(userId) {
  return userNotifications(userId).filter(n => !n.read).length;
}

function markAllNotifsRead(userId) {
  (D.notifications || []).forEach(n => { if (n.u === userId) n.read = true; });
  saveDB();
}

function compressPhoto(file, maxSize = 240, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) return reject(new Error("Please select an image file (JPG, PNG, or WebP)."));
    if (file.size > 8 * 1024 * 1024) return reject(new Error("Image must be under 8 MB."));
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("Could not process this image."));
      img.src = ev.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

function safeFileUrl(url) {
  const s = String(url || "").trim();
  if (/^https?:\/\//i.test(s)) return s;
  if (/^data:(image\/(png|jpeg|jpg|webp|gif)|application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document));base64,[a-z0-9+/=]+$/i.test(s)) return s;
  return "";
}

function recordLoginEvent(user, method = "email") {
  if (!user || !D) return;
  const emailLow = userEmailLower(user);
  const role = getAdminTier(user) || user.role || "seeker";
  const nowIso = new Date().toISOString();
  D.loginLogs = D.loginLogs || [];
  const entry = {
    id: uid(),
    uid: user.id || user.authId || "",
    name: user.name || emailLow.split("@")[0] || "User",
    email: user.email || "",
    actorEmail: emailLow,
    role,
    actorRole: role,
    company: user.company || "",
    photo: user.photo || "",
    method,
    at: nowIso,
    ua: (typeof navigator !== "undefined" ? navigator.userAgent : "").slice(0, 140)
  };
  D.loginLogs.unshift(entry);
  if (D.loginLogs.length > 500) D.loginLogs.length = 500;
  const localU = D.users.find(u => u.id === user.id || (emailLow && userEmailLower(u) === emailLow));
  if (localU) {
    localU.lastLoginAt = nowIso;
    localU.loginCount = (localU.loginCount || 0) + 1;
    localU.role = role;
  }
  if (location.protocol !== "file:") {
    getFirebaseServices().then(({ db, doc, setDoc }) =>
      setDoc(doc(db, "loginLogs", entry.id), entry)
    ).catch(() => {});
  }
}

function logAdminAction(action, target, detail = "", targetEmail = "", targetRole = "") {
  const actor = currentUser();
  const actorEmail = userEmailLower(actor) || "admin";
  const actorRole = getAdminTier(actor) || actor?.role || "admin";
  D.adminLogs = D.adminLogs || [];
  const entry = {
    id: uid(),
    action,
    target: String(target || ""),
    detail: String(detail || ""),
    by: actor?.email || actor?.name || "admin",
    actorEmail,
    actorRole,
    targetEmail: String(targetEmail || "").toLowerCase(),
    targetRole: String(targetRole || ""),
    at: new Date().toISOString()
  };
  D.adminLogs.unshift(entry);
  if (D.adminLogs.length > 300) D.adminLogs.length = 300;
  if (location.protocol !== "file:") {
    getFirebaseServices().then(({ db, doc, setDoc }) =>
      setDoc(doc(db, "adminLogs", entry.id), entry)
    ).catch(() => {});
  }
}

function assignAdminRoleByEmail(email, role, displayName = "") {
  const actor = currentUser();
  const em = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return { ok: false, msg: "Enter a valid Gmail / email address." };
  if (em === DEVELOPER_ADMIN_EMAIL) return { ok: false, msg: "Developer Admin role is root-protected." };
  if (!canAssignRole(actor, role)) return { ok: false, msg: "You do not have permission to assign this role." };
  D.adminRoles = D.adminRoles || defaultAdminRoles();
  const entry = {
    email: em,
    name: String(displayName || em.split("@")[0]).trim(),
    role,
    assignedBy: userEmailLower(actor),
    assignedByRole: getAdminTier(actor),
    at: new Date().toISOString()
  };
  D.adminRoles[em] = entry;
  if (D.adminRolesRevoked) delete D.adminRolesRevoked[em];
  const existing = D.users.find(u => userEmailLower(u) === em);
  if (existing) existing.role = role;
  logAdminAction("Assigned Role", em, ADMIN_ROLE_LABELS[role] || role, em, role);
  saveDB();
  if (location.protocol !== "file:") {
    getFirebaseServices().then(({ db, doc, setDoc }) =>
      setDoc(doc(db, "adminRoles", em), entry)
    ).catch(() => {});
  }
  return { ok: true, entry };
}

function revokeAdminRoleByEmail(email) {
  const actor = currentUser();
  const em = String(email || "").trim().toLowerCase();
  if (em === DEVELOPER_ADMIN_EMAIL) return { ok: false, msg: "Developer Admin cannot be revoked." };
  const current = (D.adminRoles || {})[em];
  if (!current) return { ok: false, msg: "Role assignment not found." };
  if (!canAssignRole(actor, current.role)) return { ok: false, msg: "You do not have permission to revoke this role." };
  delete D.adminRoles[em];
  D.adminRolesRevoked = D.adminRolesRevoked || {};
  D.adminRolesRevoked[em] = true;
  const existing = D.users.find(u => userEmailLower(u) === em);
  if (existing) existing.role = existing.company ? "employer" : "seeker";
  logAdminAction("Revoked Role", em, `Removed ${ADMIN_ROLE_LABELS[current.role] || current.role}`, em, current.role);
  saveDB();
  if (location.protocol !== "file:") {
    getFirebaseServices().then(({ db, doc, deleteDoc }) =>
      deleteDoc(doc(db, "adminRoles", em))
    ).catch(() => {});
  }
  return { ok: true };
}

function deleteUserAccount(userId) {
  const actor = currentUser();
  const target = D.users.find(u => u.id === userId);
  if (!target || !canDeleteUser(actor, target)) return false;
  D.users = D.users.filter(u => u.id !== userId);
  D.apps = D.apps.filter(a => a.u !== userId);
  D.saved = D.saved.filter(s => s.u !== userId);
  D.notifications = (D.notifications || []).filter(n => n.u !== userId);
  if (!["seeker", ...ADMIN_ROLES].includes(target.role)) {
    const ownedIds = new Set(D.jobs.filter(j => j.owner === userId).map(j => j.id));
    D.jobs = D.jobs.filter(j => j.owner !== userId);
    D.apps = D.apps.filter(a => !ownedIds.has(a.j));
    syncDynamicSEOIndex();
    if (typeof JobQueryCache !== "undefined") JobQueryCache.invalidate();
  }
  logAdminAction("Deleted Profile", target.name || target.email, `${target.role}${target.company ? " · " + target.company : ""}`, userEmailLower(target), getAdminTier(target) || target.role);
  saveDB();
  return true;
}

function readResumeSmall(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    if (!/\.(pdf|docx|doc|jpg|jpeg|png|webp)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      return reject(new Error("File must be PDF, DOCX, or Image under 5 MB."));
    }
    if (file.type && file.type.startsWith("image/")) {
      compressPhoto(file, 960, 0.72)
        .then(data => resolve({ name: file.name, data }))
        .catch(reject);
      return;
    }
    if (file.size > 400 * 1024) return resolve({ name: file.name, data: "" });
    const r = new FileReader();
    r.onload = () => resolve({ name: file.name, data: String(r.result || "") });
    r.onerror = () => resolve({ name: file.name, data: "" });
    r.readAsDataURL(file);
  });
}

function compressUploadFile(file, maxSize = 960, quality = 0.72) {
  if (!file) return Promise.resolve(null);
  if (file.type && file.type.startsWith("image/")) {
    return compressPhoto(file, maxSize, quality).then(data => ({ name: file.name, data }));
  }
  return readResumeSmall(file);
}
