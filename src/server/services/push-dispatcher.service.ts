import webpush from "web-push";
import { requireAdminDb } from "@/lib/firebase/auth-helpers";

/**
 * VAPID credentials MUST come from environment variables.
 * Tidak ada fallback hardcoded: key privat yang bocor ke source code berarti
 * siapa pun bisa mengirim push notification atas nama aplikasi.
 */
let vapidConfigured = false;

function ensureVapidConfigured(): void {
  if (vapidConfigured) return;

  const publicKey =
    process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY || "";
  const subject = process.env.VAPID_SUBJECT || "mailto:developer@felys.app";

  if (!publicKey || !privateKey) {
    throw new Error(
      "VAPID keys belum dikonfigurasi. Set VAPID_PUBLIC_KEY (atau NEXT_PUBLIC_VAPID_PUBLIC_KEY) dan VAPID_PRIVATE_KEY di environment."
    );
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  icon?: string;
  tag?: string;
  data?: Record<string, any>;
}

export interface PushDispatchResult {
  sent: number;
  failed: number;
  error?: string;
}

export class PushDispatcherService {
  /**
   * Dispatch Web Push notification to all active devices registered to a specific user
   */
  public static async sendPushToUser(
    userId: string,
    payload: PushPayload
  ): Promise<PushDispatchResult> {
    try {
      ensureVapidConfigured();

      const db = requireAdminDb();
      const subsSnap = await db
        .collection("users")
        .doc(userId)
        .collection("push_subscriptions")
        .get();

      if (subsSnap.empty) {
        return { sent: 0, failed: 0 };
      }

      let sent = 0;
      let failed = 0;

      const notificationString = JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: payload.icon || "/icon-192.png",
        url: payload.url || "/",
        tag: payload.tag || "felys-notification",
        data: payload.data || {},
      });

      const promises = subsSnap.docs.map(async (docSnap) => {
        const subData = docSnap.data();
        if (!subData.endpoint || !subData.keys) return;

        const pushSubscription = {
          endpoint: subData.endpoint,
          keys: {
            p256dh: subData.keys.p256dh,
            auth: subData.keys.auth,
          },
        };

        try {
          await webpush.sendNotification(pushSubscription, notificationString);
          sent++;
        } catch (err: any) {
          failed++;
          console.warn(`Web push dispatch failed for sub ${docSnap.id}:`, err?.statusCode || err?.message);

          // If subscription is expired or unsubscribed (404/410), clean it up from Firestore
          if (err?.statusCode === 404 || err?.statusCode === 410) {
            await docSnap.ref.delete().catch(() => {});
          }
        }
      });

      await Promise.allSettled(promises);
      return { sent, failed };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal mengirim push notification.";
      console.error("Failed to send push to user:", message);
      return { sent: 0, failed: 0, error: message };
    }
  }
}
