import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

/**
 * Konfigurasi Firebase HARUS datang dari environment.
 *
 * Tidak ada fallback ke project production yang di-hardcode: fallback seperti
 * itu membuat salah konfigurasi tidak terlihat (dev lokal diam-diam menulis ke
 * database production) dan menyebarkan identitas project ke source code.
 *
 * Pengecualian: unit test memakai placeholder supaya modul bisa di-import
 * tanpa kredensial nyata.
 */
const isTest = process.env.NODE_ENV === "test";

const envConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

if (!isTest) {
  const missing = Object.entries({
    NEXT_PUBLIC_FIREBASE_API_KEY: envConfig.apiKey,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: envConfig.authDomain,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: envConfig.projectId,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: envConfig.storageBucket,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: envConfig.messagingSenderId,
    NEXT_PUBLIC_FIREBASE_APP_ID: envConfig.appId,
  })
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `[Felys] Konfigurasi Firebase belum lengkap. Set environment variable berikut: ${missing.join(", ")}. ` +
        `Lihat .env.example untuk contoh.`
    );
  }
}

const firebaseConfig = isTest
  ? {
      apiKey: "test-api-key",
      authDomain: "test.firebaseapp.com",
      projectId: "test-project",
      storageBucket: "test-project.appspot.com",
      messagingSenderId: "000000000000",
      appId: "1:000000000000:web:test",
      measurementId: "",
    }
  : {
      apiKey: envConfig.apiKey as string,
      authDomain: envConfig.authDomain as string,
      projectId: envConfig.projectId as string,
      storageBucket: envConfig.storageBucket as string,
      messagingSenderId: envConfig.messagingSenderId as string,
      appId: envConfig.appId as string,
      measurementId: envConfig.measurementId || undefined,
    };

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

let firestoreDb;
try {
  firestoreDb = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
    // Cegah WebChannel stall di iOS Safari / PWA saat berpindah tab atau bangun dari sleep
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
export default app;
