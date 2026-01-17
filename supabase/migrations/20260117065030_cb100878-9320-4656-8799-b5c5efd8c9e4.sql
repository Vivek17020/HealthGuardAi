-- Create table for AI decision audit logs
CREATE TABLE public.ai_decision_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  case_code TEXT NOT NULL,
  decision_summary TEXT NOT NULL,
  symptoms_detected JSONB NOT NULL DEFAULT '[]'::jsonb,
  reasoning_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  urgency_recommendation TEXT,
  confidence_score NUMERIC(3,2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.ai_decision_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for read-only access (CHW workers can view logs for audit)
CREATE POLICY "AI decision logs are viewable by authenticated users"
ON public.ai_decision_logs
FOR SELECT
USING (true);

-- Create index for faster lookups by case code
CREATE INDEX idx_ai_decision_logs_case_code ON public.ai_decision_logs(case_code);

-- Create index for date-based queries
CREATE INDEX idx_ai_decision_logs_created_at ON public.ai_decision_logs(created_at DESC);