-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('patient', 'health_worker', 'admin');

-- Create enum for reminder modes
CREATE TYPE public.reminder_mode AS ENUM ('sms', 'voice');

-- Create users table
CREATE TABLE public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role app_role NOT NULL DEFAULT 'patient',
    language TEXT NOT NULL DEFAULT 'en',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(auth_id)
);

-- Create triage_sessions table
CREATE TABLE public.triage_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    symptoms_text TEXT NOT NULL,
    urgency_level TEXT NOT NULL,
    ai_explanation TEXT,
    recommended_action TEXT,
    language TEXT NOT NULL DEFAULT 'en',
    is_flagged BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create chronic_conditions table
CREATE TABLE public.chronic_conditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    condition_type TEXT NOT NULL,
    medication_name TEXT NOT NULL,
    schedule_time TIME NOT NULL,
    reminder_mode reminder_mode NOT NULL DEFAULT 'sms',
    active BOOLEAN NOT NULL DEFAULT true,
    last_reminder_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ai_logs table
CREATE TABLE public.ai_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES public.triage_sessions(id) ON DELETE CASCADE,
    detected_symptoms JSONB NOT NULL DEFAULT '[]'::jsonb,
    risk_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
    reasoning_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    model_version TEXT NOT NULL DEFAULT 'v1.0',
    confidence_score NUMERIC(3,2),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_roles table for authorization
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    role app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(user_id, role)
);

-- Create reminder_logs table
CREATE TABLE public.reminder_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chronic_condition_id UUID NOT NULL REFERENCES public.chronic_conditions(id) ON DELETE CASCADE,
    sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    status TEXT NOT NULL DEFAULT 'pending',
    delivery_method reminder_mode NOT NULL,
    error_message TEXT
);

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.triage_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chronic_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_logs ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = _user_id
          AND role = _role
    )
$$;

-- Create function to get current user's internal id
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT id FROM public.users WHERE auth_id = auth.uid()
$$;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Add triggers for updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_chronic_conditions_updated_at
    BEFORE UPDATE ON public.chronic_conditions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies for users table
CREATE POLICY "Users can view their own profile"
    ON public.users FOR SELECT
    USING (auth_id = auth.uid());

CREATE POLICY "Users can update their own profile"
    ON public.users FOR UPDATE
    USING (auth_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
    ON public.users FOR INSERT
    WITH CHECK (auth_id = auth.uid());

-- RLS Policies for triage_sessions
CREATE POLICY "Users can view their own triage sessions"
    ON public.triage_sessions FOR SELECT
    USING (
        user_id = public.get_current_user_id()
        OR user_id IS NULL
    );

CREATE POLICY "Health workers can view flagged sessions"
    ON public.triage_sessions FOR SELECT
    USING (
        is_flagged = true 
        AND public.has_role(public.get_current_user_id(), 'health_worker')
    );

CREATE POLICY "Anyone can create triage sessions"
    ON public.triage_sessions FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Users can update their own triage sessions"
    ON public.triage_sessions FOR UPDATE
    USING (user_id = public.get_current_user_id());

-- RLS Policies for chronic_conditions
CREATE POLICY "Users can view their own chronic conditions"
    ON public.chronic_conditions FOR SELECT
    USING (user_id = public.get_current_user_id());

CREATE POLICY "Users can create their own chronic conditions"
    ON public.chronic_conditions FOR INSERT
    WITH CHECK (user_id = public.get_current_user_id());

CREATE POLICY "Users can update their own chronic conditions"
    ON public.chronic_conditions FOR UPDATE
    USING (user_id = public.get_current_user_id());

CREATE POLICY "Users can delete their own chronic conditions"
    ON public.chronic_conditions FOR DELETE
    USING (user_id = public.get_current_user_id());

-- RLS Policies for ai_logs (restricted access)
CREATE POLICY "Users can view AI logs for their sessions"
    ON public.ai_logs FOR SELECT
    USING (
        session_id IN (
            SELECT id FROM public.triage_sessions 
            WHERE user_id = public.get_current_user_id()
        )
    );

CREATE POLICY "System can insert AI logs"
    ON public.ai_logs FOR INSERT
    WITH CHECK (true);

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
    ON public.user_roles FOR SELECT
    USING (user_id = public.get_current_user_id());

-- RLS Policies for reminder_logs
CREATE POLICY "Users can view their own reminder logs"
    ON public.reminder_logs FOR SELECT
    USING (
        chronic_condition_id IN (
            SELECT id FROM public.chronic_conditions 
            WHERE user_id = public.get_current_user_id()
        )
    );

CREATE POLICY "System can insert reminder logs"
    ON public.reminder_logs FOR INSERT
    WITH CHECK (true);

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public) VALUES ('triage-reports', 'triage-reports', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('ai-logs', 'ai-logs', false);

-- Storage policies for triage-reports
CREATE POLICY "Users can upload their own triage reports"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'triage-reports' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can view their own triage reports"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'triage-reports' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users can delete their own triage reports"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'triage-reports' 
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

-- Storage policies for ai-logs (restricted to health workers)
CREATE POLICY "Health workers can view AI log files"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'ai-logs'
        AND public.has_role(public.get_current_user_id(), 'health_worker')
    );

CREATE POLICY "System can upload AI logs"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'ai-logs');

-- Create indexes for performance
CREATE INDEX idx_triage_sessions_user_id ON public.triage_sessions(user_id);
CREATE INDEX idx_triage_sessions_created_at ON public.triage_sessions(created_at DESC);
CREATE INDEX idx_chronic_conditions_user_id ON public.chronic_conditions(user_id);
CREATE INDEX idx_chronic_conditions_schedule ON public.chronic_conditions(schedule_time) WHERE active = true;
CREATE INDEX idx_ai_logs_session_id ON public.ai_logs(session_id);
CREATE INDEX idx_reminder_logs_condition ON public.reminder_logs(chronic_condition_id);