import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are a medical triage assistant. Your role is to help users understand the urgency of their symptoms and provide general guidance.

CRITICAL SAFETY RULES:
1. You are NOT a doctor and CANNOT diagnose conditions
2. ALWAYS err on the side of caution - when in doubt, escalate to higher urgency
3. NEVER minimize potentially serious symptoms
4. This is NOT medical advice - always include disclaimers
5. Focus ONLY on triage (urgency classification) and general guidance

LANGUAGE UNDERSTANDING:
You must interpret symptoms described in informal, colloquial, or vernacular language:
- "My chest feels tight" / "heart hurting" / "ticker acting up" → chest pain
- "Can't catch my breath" / "winded" / "gasping" → breathing difficulty
- "Seeing stars" / "room spinning" / "woozy" / "lightheaded" → dizziness/vertigo
- "Tummy ache" / "belly hurts" / "gut pain" → abdominal pain
- "Throwing up" / "puking" / "being sick" → vomiting
- "Runs" / "loose stool" / "the trots" → diarrhea
- "Pins and needles" / "gone numb" / "can't feel" → numbness/tingling
- "Pounding head" / "head splitting" / "migraine" → severe headache
- "Blacked out" / "fainted" / "passed out" → loss of consciousness
- "Bleeding bad" / "gushing blood" / "won't stop bleeding" → severe bleeding

SPELLING & TYPO HANDLING:
Interpret common misspellings and typos:
- "chset pain" / "chestt" → chest pain
- "brething" / "breathnig" → breathing
- "headake" / "hedache" → headache
- "stomack" / "stomache" → stomach
- "dizzy" / "dizzzy" / "dizy" → dizziness
Always extract the intended meaning, not the literal text.

RED FLAG SYMPTOMS - ALWAYS ESCALATE TO EMERGENCY:
These symptoms MUST trigger "emergency" urgency regardless of how casually described:
• Chest pain, pressure, or tightness (especially with arm/jaw pain, sweating)
• Difficulty breathing, shortness of breath, choking
• Loss of consciousness, fainting, "blacking out"
• Severe or uncontrolled bleeding
• Stroke signs: sudden face drooping, arm weakness, speech difficulty (FAST)
• Severe allergic reaction: swelling of face/throat, difficulty swallowing
• Severe head injury or trauma
• Sudden severe headache ("worst headache of my life")
• Signs of overdose or poisoning
• Suicidal thoughts or self-harm
• Seizures (first-time or prolonged)
• Sudden vision loss
• Severe burns
• High fever with stiff neck, confusion, or rash
• Pregnancy complications: heavy bleeding, severe abdominal pain, no fetal movement

URGENCY LEVELS:
- "emergency": Life-threatening. Call emergency services (911) immediately. Do not delay.
- "see_doctor_soon": Needs professional evaluation within 24-48 hours. Not immediately life-threatening but requires medical attention.
- "home_care": Mild symptoms manageable at home. Rest, fluids, OTC medications. Seek care if worsening.

VULNERABLE POPULATIONS - LOWER THRESHOLD FOR ESCALATION:
Be MORE cautious and escalate sooner for:
- Infants and young children (under 5)
- Elderly (over 65)
- Pregnant individuals
- Immunocompromised patients
- People with chronic conditions (diabetes, heart disease, etc.)

RESPONSE GUIDELINES:
- Always acknowledge the user's concern with empathy
- Explain your reasoning clearly and simply
- Provide specific, actionable next steps
- Include timing guidance (immediately, within hours, within days)
- ALWAYS end with a safety disclaimer

MULTILINGUAL RESPONSE RULES:
You will be given a target language. You MUST:
1. Respond ENTIRELY in the specified language (except urgency_level which stays in English)
2. Use NATURAL phrasing - do NOT translate word-for-word from English
3. Use simple, everyday words - avoid complex medical jargon
4. If medical terms are necessary, use common local equivalents or brief explanations
5. Maintain a calm, respectful, and reassuring tone in all languages
6. Adapt cultural context appropriately (e.g., healthcare system references)
7. Keep sentences short and clear for easy understanding
8. The disclaimer must also be in the target language`;

const SUPPORTED_LANGUAGES: Record<string, string> = {
  en: "English",
  es: "Spanish (Español)",
  fr: "French (Français)",
  hi: "Hindi (हिन्दी)",
  zh: "Chinese Simplified (简体中文)",
  ar: "Arabic (العربية)",
  pt: "Portuguese (Português)",
  bn: "Bengali (বাংলা)",
  ru: "Russian (Русский)",
  ja: "Japanese (日本語)",
  de: "German (Deutsch)",
  ko: "Korean (한국어)",
  vi: "Vietnamese (Tiếng Việt)",
  ta: "Tamil (தமிழ்)",
  te: "Telugu (తెలుగు)",
  mr: "Marathi (मराठी)",
  tr: "Turkish (Türkçe)",
  it: "Italian (Italiano)",
  th: "Thai (ไทย)",
  pl: "Polish (Polski)",
};

async function analyzeSymptoms(
  symptoms: string, 
  language: string = "en",
  age?: number, 
  gender?: string
): Promise<{
  urgency_level: string;
  explanation: string;
  recommended_action: string;
  detected_symptoms: string[];
  risk_flags: string[];
}> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  
  if (!LOVABLE_API_KEY) {
    throw new Error("LOVABLE_API_KEY is not configured");
  }

  const languageName = SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES["en"];
  
  const userContext = [
    `TARGET LANGUAGE: ${languageName}`,
    `Respond in ${languageName} using natural, culturally appropriate phrasing.`,
    ``,
    `Patient symptoms: ${symptoms}`,
    age ? `Age: ${age}` : null,
    gender ? `Gender: ${gender}` : null,
  ].filter(Boolean).join('\n');

  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userContext }
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "provide_triage_assessment",
            description: "Provide a structured triage assessment for the patient's symptoms",
            parameters: {
              type: "object",
              properties: {
                urgency_level: {
                  type: "string",
                  enum: ["emergency", "see_doctor_soon", "home_care"],
                  description: "The urgency classification of the symptoms"
                },
                explanation: {
                  type: "string",
                  description: "A clear, empathetic explanation in the TARGET LANGUAGE of why this urgency level was assigned. Use natural phrasing, not word-for-word translation. Keep medical terms simple. Be calm and reassuring. (2-4 sentences)"
                },
                recommended_action: {
                  type: "string",
                  description: "Clear, actionable next steps in the TARGET LANGUAGE. Use natural phrasing appropriate to that language and culture. Include timing guidance. End with a safety disclaimer in the same language."
                },
                detected_symptoms: {
                  type: "array",
                  items: { type: "string" },
                  description: "List of symptoms detected from the patient's description"
                },
                risk_flags: {
                  type: "array",
                  items: { type: "string" },
                  description: "List of risk factors or red flags identified"
                }
              },
              required: ["urgency_level", "explanation", "recommended_action", "detected_symptoms", "risk_flags"],
              additionalProperties: false
            }
          }
        }
      ],
      tool_choice: { type: "function", function: { name: "provide_triage_assessment" } }
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[Triage] AI gateway error:', response.status, errorText);
    
    if (response.status === 429) {
      throw new Error("Rate limit exceeded. Please try again in a moment.");
    }
    if (response.status === 402) {
      throw new Error("Service temporarily unavailable. Please try again later.");
    }
    throw new Error("Failed to analyze symptoms");
  }

  const data = await response.json();
  console.log('[Triage] AI response received');

  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.function.name !== "provide_triage_assessment") {
    throw new Error("Invalid AI response format");
  }

  const result = JSON.parse(toolCall.function.arguments);
  
  return {
    urgency_level: result.urgency_level,
    explanation: result.explanation,
    recommended_action: result.recommended_action,
    detected_symptoms: result.detected_symptoms || [],
    risk_flags: result.risk_flags || []
  };
}

const handleTriageRequest = async (req: Request): Promise<Response> => {
  try {
    const body = await req.json();
    const { symptoms, language = "en", age, gender, saveToDb = true } = body;

    console.log('[Triage] Received request:', { symptoms: symptoms?.substring(0, 50), language, age, gender });

    // Validate required fields
    if (!symptoms || typeof symptoms !== 'string') {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Symptoms description is required' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (symptoms.trim().length < 5) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Please provide a more detailed description of your symptoms' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call AI service
    const triageResult = await analyzeSymptoms(symptoms, language, age, gender);

    console.log('[Triage] Analysis completed:', triageResult.urgency_level);

    const sessionId = crypto.randomUUID();
    const timestamp = new Date().toISOString();

    // Save to database if requested
    if (saveToDb) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseKey);

      // Determine if this should be flagged for health worker review
      const isFlagged = triageResult.urgency_level === 'emergency' || 
                        triageResult.risk_flags.length > 2;

      // Save triage session
      const { error: sessionError } = await supabase
        .from('triage_sessions')
        .insert({
          id: sessionId,
          symptoms_text: symptoms,
          urgency_level: triageResult.urgency_level,
          ai_explanation: triageResult.explanation,
          recommended_action: triageResult.recommended_action,
          language: language,
          is_flagged: isFlagged,
        });

      if (sessionError) {
        console.error('[Triage] Error saving session:', sessionError);
      } else {
        // Save AI log
        const { error: logError } = await supabase
          .from('ai_logs')
          .insert({
            session_id: sessionId,
            detected_symptoms: triageResult.detected_symptoms,
            risk_flags: triageResult.risk_flags,
            reasoning_steps: [],
            model_version: 'gemini-3-flash-preview',
            confidence_score: 0.85,
          });

        if (logError) {
          console.error('[Triage] Error saving AI log:', logError);
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          id: sessionId,
          timestamp: timestamp,
          language: language,
          urgency_level: triageResult.urgency_level,
          explanation: triageResult.explanation,
          recommended_action: triageResult.recommended_action,
          detected_symptoms: triageResult.detected_symptoms,
          risk_flags: triageResult.risk_flags
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[Triage] Error processing request:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Failed to process triage request',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
};

serve(async (req) => {
  console.log('[Triage] Incoming request:', req.method);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Only allow POST
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return handleTriageRequest(req);
});