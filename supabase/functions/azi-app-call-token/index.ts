import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { AccessToken } from "npm:livekit-server-sdk@2.20.1";

const allowedOrigins = new Set([
  "https://azizullahezati27.github.io",
  "https://azizullahezati27-bot.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://azizullahezati27-bot.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return reply({ error: "روش درخواست پشتیبانی نمی‌شود." }, 405, origin);

  try {
    const authorization = req.headers.get("Authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) return reply({ error: "برای تماس باید وارد حساب شوید." }, 401, origin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const livekitUrl = Deno.env.get("LIVEKIT_URL");
    const livekitApiKey = Deno.env.get("LIVEKIT_API_KEY");
    const livekitApiSecret = Deno.env.get("LIVEKIT_API_SECRET");
    if (!supabaseUrl || !anonKey) return reply({ error: "تنظیمات احراز هویت سرور کامل نیست." }, 503, origin);
    if (!livekitUrl || !livekitApiKey || !livekitApiSecret) return reply({ error: "تنظیمات LiveKit برای AZi در Secrets سرور موجود نیست." }, 503, origin);

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return reply({ error: "نشست کاربری معتبر نیست؛ دوباره وارد شوید." }, 401, origin);

    const body = await req.json().catch(() => ({}));
    const callId = typeof body.callId === "string" ? body.callId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(callId)) return reply({ error: "شناسه تماس معتبر نیست." }, 400, origin);

    const { data: call, error: callError } = await supabase
      .from("azi_app_calls")
      .select("id,caller_id,callee_id,call_type,status")
      .eq("id", callId)
      .maybeSingle();
    if (callError || !call) return reply({ error: "تماس پیدا نشد یا اجازه دسترسی ندارید." }, 404, origin);
    if (call.caller_id !== user.id && call.callee_id !== user.id) return reply({ error: "شما عضو این تماس نیستید." }, 403, origin);
    if (!["ringing", "accepted"].includes(call.status)) return reply({ error: "این تماس دیگر فعال نیست." }, 410, origin);

    const token = new AccessToken(livekitApiKey, livekitApiSecret, {
      identity: user.id,
      name: "AZi member",
      ttl: "10m",
    });
    token.addGrant({
      roomJoin: true,
      room: "azi-call-" + call.id,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    return reply({
      serverUrl: livekitUrl,
      token: await token.toJwt(),
      roomName: "azi-call-" + call.id,
      callType: call.call_type,
      expiresInSeconds: 600,
    }, 200, origin);
  } catch (error) {
    console.error("azi-app-call-token error", error);
    return reply({ error: "ساخت دسترسی تماس ناموفق شد." }, 500, origin);
  }
});