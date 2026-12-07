import * as admin from "firebase-admin";

function normalizeEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1);
  }
  return val;
}

if (!admin.apps.length) {
  try {
    const projectId = normalizeEnvValue(process.env.FIREBASE_PROJECT_ID);
    const clientEmail = normalizeEnvValue(process.env.FIREBASE_CLIENT_EMAIL);
    const privateKey = normalizeEnvValue(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, "\n");

    if (projectId && clientEmail && privateKey) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    } else {
      admin.initializeApp({
        projectId: normalizeEnvValue(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) || "felys-app",
      });
    }
  } catch (error) {
    console.warn("Firebase admin initialization warning:", error);
  }
}

export const adminAuth = admin.apps.length ? admin.auth() : null;
export const adminDb = admin.apps.length ? admin.firestore() : null;
export default admin;
