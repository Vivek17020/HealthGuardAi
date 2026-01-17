import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mock health tips data
const healthTipsData = [
  {
    id: '1',
    category: 'hydration',
    title: 'Stay Hydrated',
    content: 'Drink at least 8 glasses of water daily. Proper hydration helps maintain energy levels and supports overall health.',
    icon: '💧',
    priority: 'high'
  },
  {
    id: '2',
    category: 'sleep',
    title: 'Quality Sleep Matters',
    content: 'Aim for 7-9 hours of sleep each night. Good sleep improves immune function and mental clarity.',
    icon: '😴',
    priority: 'high'
  },
  {
    id: '3',
    category: 'exercise',
    title: 'Move Your Body',
    content: 'Get at least 30 minutes of moderate exercise daily. Regular physical activity reduces stress and boosts mood.',
    icon: '🏃',
    priority: 'medium'
  },
  {
    id: '4',
    category: 'nutrition',
    title: 'Eat the Rainbow',
    content: 'Include colorful fruits and vegetables in your diet. They provide essential vitamins and antioxidants.',
    icon: '🥗',
    priority: 'medium'
  },
  {
    id: '5',
    category: 'mental_health',
    title: 'Take Mindful Breaks',
    content: 'Practice 5 minutes of deep breathing or meditation daily. Mental wellness is just as important as physical health.',
    icon: '🧘',
    priority: 'medium'
  },
  {
    id: '6',
    category: 'prevention',
    title: 'Wash Hands Regularly',
    content: 'Proper hand hygiene prevents the spread of infections. Wash with soap for at least 20 seconds.',
    icon: '🧼',
    priority: 'high'
  }
];

// Mock health tips service
const healthTipsService = {
  getAllTips: (category?: string, limit?: number) => {
    console.log('[HealthTipsService] Fetching tips:', { category, limit });
    
    let tips = [...healthTipsData];
    
    // Filter by category if provided
    if (category) {
      tips = tips.filter(tip => tip.category === category);
    }
    
    // Limit results if provided
    if (limit && limit > 0) {
      tips = tips.slice(0, limit);
    }
    
    return tips;
  },

  getCategories: () => {
    const categories = [...new Set(healthTipsData.map(tip => tip.category))];
    return categories;
  }
};

// Request handler (controller)
const handleHealthTipsRequest = (req: Request): Response => {
  try {
    const url = new URL(req.url);
    const category = url.searchParams.get('category') || undefined;
    const limitParam = url.searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : undefined;

    console.log('[HealthTipsController] Received request:', { category, limit });

    // Validate limit if provided
    if (limitParam && (isNaN(limit!) || limit! < 1)) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Limit must be a positive number' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call service layer
    const tips = healthTipsService.getAllTips(category, limit);
    const categories = healthTipsService.getCategories();

    console.log('[HealthTipsController] Returning', tips.length, 'tips');

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          tips,
          meta: {
            total: tips.length,
            availableCategories: categories,
            fetchedAt: new Date().toISOString()
          }
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[HealthTipsController] Error processing request:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Failed to fetch health tips',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
};

serve(async (req) => {
  console.log('[HealthTips] Incoming request:', req.method);

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Only allow GET
  if (req.method !== 'GET') {
    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  return handleHealthTipsRequest(req);
});
