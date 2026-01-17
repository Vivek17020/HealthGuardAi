-- Add reminder scheduling columns to care_plans
ALTER TABLE public.care_plans 
ADD COLUMN is_paused BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN next_reminder_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN reminder_times TEXT[] DEFAULT '{}';

-- Create reminder logs table for tracking deliveries and retries
CREATE TABLE public.reminder_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  care_plan_id UUID NOT NULL REFERENCES public.care_plans(id) ON DELETE CASCADE,
  reminder_type TEXT NOT NULL CHECK (reminder_type IN ('sms', 'voice_call')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed', 'retrying')),
  message TEXT NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  max_retries INTEGER NOT NULL DEFAULT 3,
  error_message TEXT,
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on reminder_logs
ALTER TABLE public.reminder_logs ENABLE ROW LEVEL SECURITY;

-- Policies for reminder_logs
CREATE POLICY "Anyone can view reminder logs" 
ON public.reminder_logs 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can insert reminder logs" 
ON public.reminder_logs 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update reminder logs" 
ON public.reminder_logs 
FOR UPDATE 
USING (true);

-- Add update policy for care_plans
CREATE POLICY "Anyone can update care plans" 
ON public.care_plans 
FOR UPDATE 
USING (true);