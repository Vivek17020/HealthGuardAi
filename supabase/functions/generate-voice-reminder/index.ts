import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, language = 'en' } = await req.json();

    if (!text) {
      throw new Error('Text is required');
    }

    console.log(`Generating voice reminder: "${text.substring(0, 50)}..."`);

    // Use Lovable AI Gateway for text-to-speech simulation
    // Since we don't have a real TTS integration yet, we'll return a simulated response
    // In production, this would integrate with ElevenLabs or similar
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (LOVABLE_API_KEY) {
      // Generate a friendly spoken version of the message using AI
      const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'system',
              content: 'You are a friendly healthcare assistant. Convert the following medication reminder into a warm, conversational spoken message suitable for voice delivery. Keep it brief and encouraging. Remove any emojis and format it for speech.'
            },
            {
              role: 'user',
              content: text
            }
          ],
          max_tokens: 200,
        }),
      });

      if (aiResponse.ok) {
        const aiData = await aiResponse.json();
        const spokenText = aiData.choices?.[0]?.message?.content || text;

        console.log(`Generated spoken text: "${spokenText.substring(0, 50)}..."`);

        return new Response(
          JSON.stringify({ 
            success: true,
            spokenText,
            originalText: text,
            // In production, this would be actual audio data
            audioSimulated: true,
            message: 'Voice reminder text generated successfully'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Fallback: Return the original text formatted for speech
    const spokenText = text
      .replace(/💪|🌟|💚|❤️|🩺|💝|🌬️|🌈|✨/g, '')
      .replace(/\n/g, '. ')
      .trim();

    return new Response(
      JSON.stringify({ 
        success: true,
        spokenText,
        originalText: text,
        audioSimulated: true,
        message: 'Voice reminder text prepared (simulated)'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error generating voice reminder:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
