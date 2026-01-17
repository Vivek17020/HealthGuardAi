-- Create chronic care management table
CREATE TABLE public.care_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  condition TEXT NOT NULL CHECK (condition IN ('diabetes', 'blood_pressure', 'asthma')),
  medication_name TEXT NOT NULL,
  medication_schedule TEXT NOT NULL,
  reminder_mode TEXT NOT NULL CHECK (reminder_mode IN ('sms', 'voice_call')),
  phone_number TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.care_plans ENABLE ROW LEVEL SECURITY;

-- Create policy for public insert (no auth required for now)
CREATE POLICY "Anyone can create care plans" 
ON public.care_plans 
FOR INSERT 
WITH CHECK (true);

-- Create policy for reading own plans by phone
CREATE POLICY "Anyone can read care plans" 
ON public.care_plans 
FOR SELECT 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_care_plans_updated_at
BEFORE UPDATE ON public.care_plans
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();