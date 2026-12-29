import Anthropic from "npm:@anthropic-ai/sdk@0.27.3";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

const client = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

// Daily caps (UTC day). The app-wide one is what bounds the bill.
const FREE_PER_DAY = Number(Deno.env.get("AI_FREE_PER_DAY") ?? 20);
const PAID_PER_DAY = Number(Deno.env.get("AI_PAID_PER_DAY") ?? 100);
const ALL_PER_DAY = Number(Deno.env.get("AI_ALL_PER_DAY") ?? 1000);

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256(value: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Who is asking, and how many calls a day they get.
async function caller(req: Request): Promise<{ bucket: string; limit: number }> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const { data } = token ? await admin.auth.getUser(token) : { data: { user: null } };
  if (!data.user) {
    const ip = req.headers.get("cf-connecting-ip") ??
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    return { bucket: `ip:${await sha256(ip)}`, limit: FREE_PER_DAY };
  }
  const { data: sub } = await admin.from("subscribers")
    .select("status, expires_at").eq("user_id", data.user.id).maybeSingle();
  const paid = sub?.status === "active" &&
    (!sub.expires_at || new Date(sub.expires_at) > new Date());
  return { bucket: `u:${data.user.id}`, limit: paid ? PAID_PER_DAY : FREE_PER_DAY };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  let question: string, correctAnswer: string, chosenAnswer: string | undefined;
  try {
    ({ question, correctAnswer, chosenAnswer } = await req.json());
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid JSON body" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (!question || !correctAnswer) {
    return new Response(
      JSON.stringify({ error: "question and correctAnswer are required" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // A cap on input size, so one call can't cost many times the usual.
  const tooLong = (v: unknown, max: number) => v != null && (typeof v !== "string" || v.length > max);
  if (tooLong(question, 600) || tooLong(correctAnswer, 300) || tooLong(chosenAnswer, 300)) {
    return reply(400, { error: "Question or answer is too long" });
  }

  // No counter, no AI call: a missing or failing limit must never mean no limit.
  const who = await caller(req);
  const { data: allowed, error: limitError } = await admin.rpc("k53_ai_take", {
    p_bucket: who.bucket,
    p_limit: who.limit,
    p_all_limit: ALL_PER_DAY,
  });
  if (limitError) {
    console.error("[ai-explain] limit check failed", limitError.message);
    return reply(503, { error: "The AI tutor is unavailable right now" });
  }
  if (!allowed) return reply(429, { error: "Daily AI limit reached. Try again tomorrow." });

  try {
    const message = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 130,
      system:
        "You are a South African K53 driving instructor. Explain in 2-3 short sentences why the correct answer is right. Reference the specific rule or section from the National Road Traffic Act (NRTA) or K53 manual where relevant. Use SA context (km/h, rand, SA place names). Be encouraging — the learner is studying hard. Plain English only, no bullet points.",
      messages: [
        {
          role: "user",
          content: `Question: ${question}\nCorrect answer: ${correctAnswer}\nLearner chose: ${chosenAnswer ?? "not provided"}`,
        },
      ],
    });

    const text =
      message.content[0]?.type === "text"
        ? message.content[0].text.trim()
        : null;

    if (!text) throw new Error("Empty response from Claude");

    return new Response(JSON.stringify({ explanation: text }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[ai-explain]", err);
    return new Response(
      JSON.stringify({ error: "Could not generate explanation" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
