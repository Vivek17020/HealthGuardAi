import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Friendly reminder messages by condition
const reminderMessages: Record<string, string[]> = {
  diabetes: [
    "Time for your diabetes medication! Taking it regularly helps keep your blood sugar stable. You're doing great! 💪",
    "Hey there! It's medication time. Remember, managing diabetes is a journey, and you're on the right track! 🌟",
    "Friendly reminder to take your diabetes medicine. Your health matters, and so do you! 💚",
  ],
  blood_pressure: [
    "Time for your blood pressure medication! Keeping your heart healthy is important. You've got this! ❤️",
    "Hello! It's time for your blood pressure medicine. Every dose helps keep you healthy! 🩺",
    "Reminder: Your blood pressure medication is due. Taking care of your heart is the best gift to yourself! 💝",
  ],
  asthma: [
    "Time for your asthma medication! Breathe easy knowing you're taking great care of yourself. 🌬️",
    "Hey! It's medication time. Managing your asthma means more energy for the things you love! 🌈",
    "Friendly reminder for your asthma medicine. Clear airways, clear mind! You're doing amazing! ✨",
  ],
};

function getRandomMessage(condition: string, medicationName: string): string {
  const messages = reminderMessages[condition] || reminderMessages.diabetes;
  const randomMessage = messages[Math.floor(Math.random() * messages.length)];
  return `${randomMessage}\n\nMedication: ${medicationName}`;
}

// Simulate delivery with random success/failure for testing retry logic
function simulateDelivery(): { success: boolean; error?: string } {
  const random = Math.random();
  if (random > 0.15) { // 85% success rate
    return { success: true };
  }
  const errors = [
    "Network timeout",
    "Service temporarily unavailable",
    "Connection refused",
  ];
  return { success: false, error: errors[Math.floor(Math.random() * errors.length)] };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, conditionId, reminderLogId } = await req.json();
    console.log(`[process-reminders] Processing action: ${action}`);

    if (action === 'trigger' || action === 'schedule') {
      // Create a new reminder for a chronic condition
      const { data: condition, error: fetchError } = await supabaseClient
        .from('chronic_conditions')
        .select('*')
        .eq('id', conditionId)
        .maybeSingle();

      if (fetchError || !condition) {
        throw new Error('Chronic condition not found');
      }

      if (!condition.active) {
        return new Response(
          JSON.stringify({ success: false, message: 'Reminders are disabled for this condition' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Create reminder log entry
      const { data: reminderLog, error: insertError } = await supabaseClient
        .from('reminder_logs')
        .insert({
          chronic_condition_id: conditionId,
          delivery_method: condition.reminder_mode,
          status: 'pending',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      console.log(`[process-reminders] Created reminder log ${reminderLog.id} for condition ${conditionId}`);

      // Simulate immediate delivery
      const delivery = simulateDelivery();
      const message = getRandomMessage(condition.condition_type, condition.medication_name);

      if (delivery.success) {
        await supabaseClient
          .from('reminder_logs')
          .update({ 
            status: 'sent',
            error_message: null 
          })
          .eq('id', reminderLog.id);

        // Update last reminder time
        await supabaseClient
          .from('chronic_conditions')
          .update({ last_reminder_at: new Date().toISOString() })
          .eq('id', conditionId);

        console.log(`[process-reminders] Reminder ${reminderLog.id} sent successfully`);

        return new Response(
          JSON.stringify({ 
            success: true, 
            reminder: reminderLog,
            message: `Reminder sent via ${condition.reminder_mode}`,
            content: message
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } else {
        await supabaseClient
          .from('reminder_logs')
          .update({ 
            status: 'failed',
            error_message: delivery.error
          })
          .eq('id', reminderLog.id);

        return new Response(
          JSON.stringify({ 
            success: false, 
            message: delivery.error
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (action === 'send') {
      // Retry sending a specific reminder
      const { data: reminderLog, error: fetchError } = await supabaseClient
        .from('reminder_logs')
        .select('*, chronic_conditions(*)')
        .eq('id', reminderLogId)
        .maybeSingle();

      if (fetchError || !reminderLog) {
        throw new Error('Reminder log not found');
      }

      const condition = reminderLog.chronic_conditions;

      // Check if condition is active
      if (!condition.active) {
        await supabaseClient
          .from('reminder_logs')
          .update({ status: 'failed', error_message: 'Condition is not active' })
          .eq('id', reminderLogId);

        return new Response(
          JSON.stringify({ success: false, message: 'Reminder skipped - condition is not active' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Simulate delivery
      const delivery = simulateDelivery();

      if (delivery.success) {
        await supabaseClient
          .from('reminder_logs')
          .update({ 
            status: 'sent',
            error_message: null 
          })
          .eq('id', reminderLogId);

        // Update last reminder time
        await supabaseClient
          .from('chronic_conditions')
          .update({ last_reminder_at: new Date().toISOString() })
          .eq('id', condition.id);

        console.log(`[process-reminders] Reminder ${reminderLogId} sent successfully`);

        return new Response(
          JSON.stringify({ 
            success: true, 
            message: `Reminder delivered via ${reminderLog.delivery_method}`
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      } else {
        await supabaseClient
          .from('reminder_logs')
          .update({ 
            status: 'failed',
            error_message: delivery.error
          })
          .eq('id', reminderLogId);

        return new Response(
          JSON.stringify({ 
            success: false, 
            message: delivery.error
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (action === 'toggle') {
      // Toggle active status of a condition
      const { data: condition, error: fetchError } = await supabaseClient
        .from('chronic_conditions')
        .select('active')
        .eq('id', conditionId)
        .maybeSingle();

      if (fetchError || !condition) {
        throw new Error('Condition not found');
      }

      const { error } = await supabaseClient
        .from('chronic_conditions')
        .update({ active: !condition.active })
        .eq('id', conditionId);

      if (error) throw error;

      console.log(`[process-reminders] Toggled condition ${conditionId} to ${!condition.active}`);

      return new Response(
        JSON.stringify({ success: true, message: `Reminders ${!condition.active ? 'enabled' : 'disabled'}` }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'check-due') {
      // Check for due reminders based on schedule_time
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM format

      const { data: dueConditions, error } = await supabaseClient
        .from('chronic_conditions')
        .select('*')
        .eq('active', true)
        .lte('schedule_time', currentTime);

      if (error) throw error;

      console.log(`[process-reminders] Found ${dueConditions?.length || 0} due conditions`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          dueConditions: dueConditions || [],
          checkedAt: now.toISOString()
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action. Valid actions: trigger, schedule, send, toggle, check-due' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[process-reminders] Error:', error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});