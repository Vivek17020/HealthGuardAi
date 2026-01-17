import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mock reminder service
const reminderService = {
  createReminder: (data: { title: string; time: string; type: string; notes?: string }) => {
    console.log('[ReminderService] Creating reminder:', data);
    
    // Mock response - simulates storing a reminder
    return {
      id: crypto.randomUUID(),
      title: data.title,
      scheduledTime: data.time,
      type: data.type,
      notes: data.notes || null,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
      notificationSent: false
    };
  }
};

// Request handler (controller)
const handleReminderRequest = async (req: Request): Promise<Response> => {
  try {
    const body = await req.json();
    const { title, time, type, notes } = body;

    console.log('[ReminderController] Received reminder request:', { title, time, type });

    // Validate required fields
    if (!title || typeof title !== 'string') {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Reminder title is required' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!time) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Reminder time is required' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!type || !['medication', 'appointment', 'checkup', 'custom'].includes(type)) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Valid reminder type is required (medication, appointment, checkup, custom)' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call service layer
    const reminder = reminderService.createReminder({ title, time, type, notes });

    console.log('[ReminderController] Reminder created successfully:', reminder.id);

    return new Response(
      JSON.stringify({
        success: true,
        data: reminder,
        message: 'Reminder scheduled successfully'
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[ReminderController] Error processing request:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Failed to create reminder',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
};

serve(async (req) => {
  console.log('[Reminder] Incoming request:', req.method);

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

  return handleReminderRequest(req);
});
