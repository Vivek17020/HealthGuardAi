import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CaseData {
  caseCode: string;
  symptomSummary: string;
  urgencyLevel: string;
  ageGroup: string;
  region: string;
  sessionId?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { caseData } = await req.json() as { caseData: CaseData };
    
    if (!caseData) {
      return new Response(
        JSON.stringify({ error: "Case data is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`[explain-case] Processing case: ${caseData.caseCode}`);

    // Call AI to analyze the case and provide explanation
    const systemPrompt = `You are a medical triage AI assistant helping Community Health Workers understand case assessments. 
Your role is to explain WHY a case was flagged and what symptoms led to the urgency classification.

IMPORTANT: 
- Never reveal personal identifiers
- Focus on medical reasoning
- Be clear and educational
- Explain the clinical significance of symptoms

Provide your response in the following JSON structure:
{
  "decision_summary": "Brief explanation of why this case was flagged (2-3 sentences)",
  "symptoms_detected": ["array of key symptoms identified"],
  "reasoning_steps": ["step 1: what was observed", "step 2: clinical significance", "step 3: urgency determination"],
  "risk_flags": ["array of risk factors identified"],
  "urgency_recommendation": "Recommended action level",
  "confidence_score": 0.0 to 1.0
}`;

    const userPrompt = `Analyze this flagged case and explain the triage decision:

Case Code: ${caseData.caseCode}
Symptom Summary: ${caseData.symptomSummary}
Current Urgency Level: ${caseData.urgencyLevel}
Age Group: ${caseData.ageGroup}
Region: ${caseData.region}

Explain why this case was flagged at this urgency level and what symptoms led to this classification.`;

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await aiResponse.text();
      console.error("[explain-case] AI gateway error:", aiResponse.status, errorText);
      throw new Error("AI gateway error");
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No response from AI");
    }

    console.log(`[explain-case] AI response received for case: ${caseData.caseCode}`);

    // Parse the AI response
    let explanation;
    try {
      explanation = JSON.parse(content);
    } catch {
      console.error("[explain-case] Failed to parse AI response as JSON:", content);
      explanation = {
        decision_summary: content,
        symptoms_detected: [],
        reasoning_steps: [],
        risk_flags: [],
        urgency_recommendation: caseData.urgencyLevel,
        confidence_score: 0.7
      };
    }

    // Log to database for audit using the new ai_logs table
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Only log if we have a session ID
    if (caseData.sessionId) {
      const { error: logError } = await supabase.from("ai_logs").insert({
        session_id: caseData.sessionId,
        detected_symptoms: explanation.symptoms_detected || [],
        risk_flags: explanation.risk_flags || [],
        reasoning_steps: explanation.reasoning_steps || [],
        model_version: "gemini-3-flash-preview",
        confidence_score: explanation.confidence_score || 0.7,
      });

      if (logError) {
        console.error("[explain-case] Error logging to database:", logError);
      } else {
        console.log(`[explain-case] AI log saved for session: ${caseData.sessionId}`);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        explanation,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("[explain-case] Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});