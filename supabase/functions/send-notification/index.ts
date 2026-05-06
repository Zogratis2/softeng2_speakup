import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });

  try {
    const payload = await req.json();
    const { record } = payload;

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SERVICE_ROLE_KEY") ?? "",
    );

    // 1. Fetch User & Report details
    const [userRes, reportRes] = await Promise.all([
      supabaseClient.auth.admin.getUserById(record.user_id),
      supabaseClient
        .from("reports")
        .select("subject, id")
        .eq("id", record.report_id)
        .single(),
    ]);

    if (userRes.error || !userRes.data.user?.email)
      throw new Error("User not found");
    const userEmail = userRes.data.user.email;
    const reportSubject = reportRes.data?.subject || "Update";

    // 2. Your SpeakUp HTML Template
    const htmlBody = `
        <div style="font-family: sans-serif; background-color: #eee;">
          <div style="padding: 0 20px;">
              <div style="display: flex; flex-direction: row; gap: 0px; align-items: center; justify-content: center; border-bottom: 2px rgba(0, 0, 0, 0.2) solid;">
                  <img src="https://fpvtnayecjqpozjtbwui.supabase.co/storage/v1/object/public/public-assets/icon-128x128.png" width="96px" height="96px">
                  <h1 style="font-size: 2.5rem;">SpeakUp</h1>
              </div>
              <div style="padding-bottom: 2rem; border-bottom: 2px rgba(0, 0, 0, 0.2) solid;">
                  <h3>You have a new notification!</h3>
                  <div style="width: calc(100% - 40px); background-color: #dcdcdc; padding: 20px; border-radius: 10px; display: flex; flex-direction: row; gap: 10px;">
                      <div style="display: flex; width: 64px; height: 64px; border-radius: 32px; background-color: #cccccc; align-items: center; justify-content: center;">
                          <img src="https://fpvtnayecjqpozjtbwui.supabase.co/storage/v1/object/public/public-assets/bell-icon.png" width="48px" height="48px">
                      </div>
                      <div style="display: flex; gap: 4px; flex-direction: column; justify-content: center; flex: 1;">
                          <h2 style="margin: 0">${record.title}</h2>
                          <p style="margin: 0; font-weight: 500;">${record.message}</p>
                          
                      </div>
                      <div style="display: flex; justify-content: end; align-items: center;">
                          <a href="${appUrl}/report/${record.report_id}" target="_blank" style="text-decoration-line: none;">
                              <div
                                  style="display: flex; padding: 10px 16px; border-radius: 8px; align-items: center; justify-content: center; font-size: 16px; background-color: #3071B3; color: #ffffff; box-shadow: 0 0 3px 1px rgba(0, 0, 0, 0.25); max-width: fit-content; max-height: fit-content;">
                                  <p style="margin: 0; font-weight: 500;">View Report Details</p>
                              </div>
                          </a>
                      </div>
                  </div>
              </div>
              <div style="padding: 10px 0; text-align: center;">
                  <p style="margin: 0; color: rgba(0, 0, 0, 0.7); font-size: 0.9rem;">
                      This is an automated notification regarding your report: <b>${reportSubject}</b>. Do not reply to this email.
                      <br>
                      <br>
                      If you did not create this report, either you have been added as a collaborator to this report or someone may have used your Google account to access SpeakUp without your knowledge.
                      <br>
                      <br>
                      Made with <3 by The SpeakUp Team.
                  </p>
              </div>
          </div>
      </div>
    `;

    // 3. Send via Resend API
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      },
      body: JSON.stringify({
        from: "SpeakUp <onboarding@resend.dev>", // Change this once you verify a domain
        to: [userEmail],
        subject: `${record.title}: ${reportSubject}`,
        html: htmlBody,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(JSON.stringify(data));

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
