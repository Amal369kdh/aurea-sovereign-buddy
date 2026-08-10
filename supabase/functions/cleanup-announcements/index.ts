import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const timingSafeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Only the scheduler (shared secret) or the service role may trigger cleanup
    const cronSecret = Deno.env.get("CRON_SECRET");
    const callerSecret = req.headers.get("x-cron-secret") ?? "";
    const authHeader = req.headers.get("Authorization") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const isService = authHeader === `Bearer ${serviceKey}`;
    const isCron = !!cronSecret && timingSafeEqual(callerSecret, cronSecret);

    if (!isService && !isCron) {
      return new Response(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      serviceKey
    );

    // Delete non-pinned announcements older than 14 days or past expires_at
    const { data, error } = await supabase
      .from("announcements")
      .delete()
      .eq("is_pinned", false)
      .lt("created_at", new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    // Also delete expired ones
    const { error: error2 } = await supabase
      .from("announcements")
      .delete()
      .eq("is_pinned", false)
      .not("expires_at", "is", null)
      .lt("expires_at", new Date().toISOString());

    if (error2) throw error2;

    return new Response(
      JSON.stringify({ success: true, deleted: data?.length ?? 0 }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error('[cleanup-announcements] error:', err);
    return new Response(
      JSON.stringify({ error: 'Une erreur est survenue.' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
