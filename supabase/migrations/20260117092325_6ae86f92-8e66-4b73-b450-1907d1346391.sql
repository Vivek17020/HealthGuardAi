-- Create communication_logs table for tracking calls and SMS
CREATE TABLE public.communication_logs (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    phone_number TEXT NOT NULL,
    message_text TEXT NOT NULL,
    communication_type TEXT NOT NULL CHECK (communication_type IN ('call', 'sms')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'fallback_triggered')),
    provider TEXT NOT NULL DEFAULT 'exotel',
    provider_response JSONB,
    error_message TEXT,
    retry_count INTEGER NOT NULL DEFAULT 0,
    parent_log_id UUID REFERENCES public.communication_logs(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.communication_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for service role access (edge functions use service role)
CREATE POLICY "Service role can manage communication logs"
ON public.communication_logs
FOR ALL
USING (true)
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_communication_logs_phone ON public.communication_logs(phone_number);
CREATE INDEX idx_communication_logs_status ON public.communication_logs(status);
CREATE INDEX idx_communication_logs_created_at ON public.communication_logs(created_at DESC);

-- Add trigger for updated_at
CREATE TRIGGER update_communication_logs_updated_at
BEFORE UPDATE ON public.communication_logs
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();