import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Communication provider interface for modularity
interface CommunicationProvider {
  sendSMS(phoneNumber: string, messageText: string): Promise<ProviderResponse>;
}

interface ProviderResponse {
  success: boolean;
  providerResponse?: Record<string, unknown>;
  errorMessage?: string;
  shouldRetry?: boolean;
}

// Exotel implementation
class ExotelProvider implements CommunicationProvider {
  private sid: string;
  private apiKey: string;
  private apiToken: string;
  private virtualNumber: string;
  private subdomain: string;

  constructor() {
    this.sid = Deno.env.get("EXOTEL_SID") || "";
    this.apiKey = Deno.env.get("EXOTEL_API_KEY") || "";
    this.apiToken = Deno.env.get("EXOTEL_API_TOKEN") || "";
    this.virtualNumber = Deno.env.get("EXOTEL_VIRTUAL_NUMBER") || "";
    this.subdomain = Deno.env.get("EXOTEL_SUBDOMAIN") || "api.exotel.com";

    if (!this.sid || !this.apiKey || !this.apiToken || !this.virtualNumber) {
      throw new Error("Missing Exotel configuration");
    }
  }

  private getAuthHeader(): string {
    const credentials = btoa(`${this.apiKey}:${this.apiToken}`);
    return `Basic ${credentials}`;
  }

  private isRetryableError(status: number): boolean {
    return status === 429 || status >= 500;
  }

  async sendSMS(phoneNumber: string, messageText: string): Promise<ProviderResponse> {
    const url = `https://${this.subdomain}/v1/Accounts/${this.sid}/Sms/send.json`;
    
    const formData = new URLSearchParams();
    formData.append("From", this.virtualNumber);
    formData.append("To", phoneNumber);
    formData.append("Body", messageText);
    formData.append("EncodingType", "unicode");
    formData.append("Priority", "high");

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": this.getAuthHeader(),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData.toString(),
      });

      const responseData = await response.json();

      if (!response.ok) {
        console.error("[Exotel] SMS failed with status:", response.status);
        return {
          success: false,
          providerResponse: responseData,
          errorMessage: responseData?.RestException?.Message || `HTTP ${response.status}`,
          shouldRetry: this.isRetryableError(response.status),
        };
      }

      console.log("[Exotel] SMS sent successfully");
      return {
        success: true,
        providerResponse: responseData,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("[Exotel] SMS request failed:", errorMessage);
      return {
        success: false,
        errorMessage,
        shouldRetry: true,
      };
    }
  }
}

// Logging service
async function logCommunication(
  supabase: SupabaseClient,
  data: {
    phoneNumber: string;
    messageText: string;
    status: "pending" | "success" | "failed";
    provider: string;
    providerResponse?: Record<string, unknown>;
    errorMessage?: string;
    retryCount: number;
  }
): Promise<string | null> {
  try {
    const { data: log, error } = await supabase
      .from("communication_logs")
      .insert({
        phone_number: data.phoneNumber,
        message_text: data.messageText,
        communication_type: "sms",
        status: data.status,
        provider: data.provider,
        provider_response: data.providerResponse || null,
        error_message: data.errorMessage || null,
        retry_count: data.retryCount,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[Logging] Failed to create log:", error.message);
      return null;
    }
    return log?.id || null;
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("[Logging] Exception during logging:", errorMessage);
    return null;
  }
}

async function updateLogStatus(
  supabase: SupabaseClient,
  logId: string,
  status: string,
  providerResponse?: Record<string, unknown>,
  errorMessage?: string
): Promise<void> {
  try {
    await supabase
      .from("communication_logs")
      .update({
        status,
        provider_response: providerResponse || null,
        error_message: errorMessage || null,
      })
      .eq("id", logId);
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("[Logging] Failed to update log:", errMsg);
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phone_number, message_text } = await req.json();

    // Validate input
    if (!phone_number || typeof phone_number !== "string") {
      return new Response(
        JSON.stringify({ success: false, error: "phone_number is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!message_text || typeof message_text !== "string") {
      return new Response(
        JSON.stringify({ success: false, error: "message_text is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Initialize provider
    let provider: CommunicationProvider;
    try {
      provider = new ExotelProvider();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("[SendSMS] Provider initialization failed:", errorMessage);
      return new Response(
        JSON.stringify({ success: false, error: "Communication service unavailable" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create initial log
    const logId = await logCommunication(supabase, {
      phoneNumber: phone_number,
      messageText: message_text,
      status: "pending",
      provider: "exotel",
      retryCount: 0,
    });

    // Attempt SMS with retry
    let result = await provider.sendSMS(phone_number, message_text);
    let retryCount = 0;

    if (!result.success && result.shouldRetry) {
      console.log("[SendSMS] Retrying SMS...");
      retryCount = 1;
      await new Promise((resolve) => setTimeout(resolve, 1000)); // 1s delay before retry
      result = await provider.sendSMS(phone_number, message_text);
    }

    if (logId) {
      await supabase
        .from("communication_logs")
        .update({ retry_count: retryCount })
        .eq("id", logId);
    }

    if (result.success) {
      if (logId) {
        await updateLogStatus(supabase, logId, "success", result.providerResponse);
      }
      return new Response(
        JSON.stringify({
          success: true,
          message: "SMS sent successfully",
          sms_id: logId,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // SMS failed after retry
    if (logId) {
      await updateLogStatus(supabase, logId, "failed", result.providerResponse, result.errorMessage);
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: "SMS delivery failed after all attempts",
        sms_id: logId,
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("[SendSMS] Unexpected error:", errorMessage);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
