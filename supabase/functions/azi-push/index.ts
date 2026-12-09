import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

type NotificationRecord = {
  id: string;
  user_id: string;
  title?: string | null;
  body?: string | null;
  notification_type?: string;
};

type DatabaseWebhook = {
  type: "INSERT";
  table: string;
  schema: string;
  record: NotificationRecord;
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const vapidPublicKey = Deno.env.get("AZI_VAPID_PUBLIC_KEY");
const vapidPrivateKey = Deno.env.get("AZI_VAPID_PRIVATE_KEY");

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  if (!serviceRoleKey || !vapidPublicKey || !vapidPrivateKey) {
    return Response.json({ error: "Push service secrets are not configured." }, { status: 503 });
  }

  let payload: DatabaseWebhook;
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  if (
    payload?.type !== "INSERT" ||
    payload?.schema !== "public" ||
    payload?.table !== "azi_notifications" ||
    !payload?.record?.id ||
    !payload?.record?.user_id
  ) {
    return Response.json({ ignored: true });
  }

  try {
    webpush.setVapidDetails(
      "https://azizullahezati27-bot.github.io/Azi/",
      vapidPublicKey,
      vapidPrivateKey,
    );
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: subscriptions, error } = await supabase
      .from("azi_push_subscriptions")
      .select("id,endpoint,p256dh,auth")
      .eq("user_id", payload.record.user_id);
    if (error) throw error;
    if (!subscriptions?.length) return Response.json({ sent: 0, reason: "No registered devices." });

    const title = String(payload.record.title || "AZi").slice(0, 80);
    const body = String(payload.record.body || "You have a new notification in AZi.").slice(0, 180);
    const message = JSON.stringify({
      title,
      body,
      url: "/Azi/",
      tag: "azi-" + payload.record.id,
    });

    const outcomes = await Promise.all(subscriptions.map(async (item) => {
      try {
        await webpush.sendNotification({
          endpoint: item.endpoint,
          keys: { p256dh: item.p256dh, auth: item.auth },
        }, message, { TTL: 86400 });
        return { ok: true };
      } catch (error) {
        const statusCode = (error as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("azi_push_subscriptions").delete().eq("id", item.id);
        }
        return { ok: false, statusCode: statusCode || 0 };
      }
    }));
    return Response.json({
      sent: outcomes.filter((item) => item.ok).length,
      failed: outcomes.filter((item) => !item.ok).length,
    });
  } catch (error) {
    console.error("AZi push delivery failed:", error);
    return Response.json({ error: "Push delivery failed." }, { status: 500 });
  }
});
