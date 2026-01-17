import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Communication provider interface for modularity
interface CommunicationProvider {
  makeCall(phoneNumber: string, messageText: string): Promise<ProviderResponse>;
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

  async makeCall(phoneNumber: string, messageText: string): Promise<ProviderResponse> {
    const url = `https://${this.subdomain}/v1/Accounts/${this.sid}/Calls/connect.json`;
    
    const formData = new URLSearchParams();
    formData.append("From", phoneNumber);
    formData.append("CallerId", this.virtualNumber);
    // Using Exotel's TTS-based flow - the message is passed via CustomField
    formData.append("CustomField", messageText);
    // Exotel Landing Flow URL (configure in Exotel dashboard)
    formData.append("Url", `http://my.exotel.com/${this.sid}/exoml/start_voice/${this.sid}`);
    formData.append("CallType", "trans");
    formData.append("TimeLimit", "120");
    formData.append("TimeOut", "30");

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
        console.error("[Exotel] Call failed with status:", response.status);
        return {
          success: false,
          providerResponse: responseData,
          errorMessage: responseData?.RestException?.Message || `HTTP ${response.status}`,
          shouldRetry: this.isRetryableError(response.status),
        };
      }

      console.log("[Exotel] Call initiated successfully");
      return {
        success: true,
        providerResponse: responseData,
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("[Exotel] Call request failed:", errorMessage);
      return {
        success: false,
        errorMessage,
        shouldRetry: true,
      };
    }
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
    communicationType: "call" | "sms";
    status: "pending" | "success" | "failed" | "fallback_triggered";
    provider: string;
    providerResponse?: Record<string, unknown>;
    errorMessage?: string;
    retryCount: number;
    parentLogId?: string;
  }
): Promise<string | null> {
  try {
    const { data: log, error } = await supabase
      .from("communication_logs")
      .insert({
        phone_number: data.phoneNumber,
        message_text: data.messageText,
        communication_type: data.communicationType,
        status: data.status,
        provider: data.provider,
        provider_response: data.providerResponse || null,
        error_message: data.errorMessage || null,
        retry_count: data.retryCount,
        parent_log_id: data.parentLogId || null,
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
      console.error("[CallUser] Provider initialization failed:", errorMessage);
      return new Response(
        JSON.stringify({ success: false, error: "Communication service unavailable" }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create initial log
    const logId = await logCommunication(supabase, {
      phoneNumber: phone_number,
      messageText: message_text,
      communicationType: "call",
      status: "pending",
      provider: "exotel",
      retryCount: 0,
    });

    // Attempt call with retry
    let callResult = await provider.makeCall(phone_number, message_text);
    let retryCount = 0;

    if (!callResult.success && callResult.shouldRetry) {
      console.log("[CallUser] Retrying call...");
      retryCount = 1;
      await new Promise((resolve) => setTimeout(resolve, 1000)); // 1s delay before retry
      callResult = await provider.makeCall(phone_number, message_text);
    }

    if (callResult.success) {
      if (logId) {
        await updateLogStatus(supabase, logId, "success", callResult.providerResponse);
      }
      return new Response(
        JSON.stringify({
          success: true,
          message: "Call initiated successfully",
          call_id: logId,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Call failed - trigger SMS fallback
    console.log("[CallUser] Call failed, triggering SMS fallback");
    
    if (logId) {
      await updateLogStatus(supabase, logId, "fallback_triggered", callResult.providerResponse, callResult.errorMessage);
    }

    // Create SMS log linked to original call
    const smsLogId = await logCommunication(supabase, {
      phoneNumber: phone_number,
      messageText: message_text,
      communicationType: "sms",
      status: "pending",
      provider: "exotel",
      retryCount: 0,
      parentLogId: logId || undefined,
    });

    // Attempt SMS with retry
    let smsResult = await provider.sendSMS(phone_number, message_text);
    let smsRetryCount = 0;

    if (!smsResult.success && smsResult.shouldRetry) {
      console.log("[CallUser] Retrying SMS...");
      smsRetryCount = 1;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      smsResult = await provider.sendSMS(phone_number, message_text);
    }

    if (smsLogId) {
      await supabase
        .from("communication_logs")
        .update({ retry_count: smsRetryCount })
        .eq("id", smsLogId);
    }

    if (smsResult.success) {
      if (smsLogId) {
        await updateLogStatus(supabase, smsLogId, "success", smsResult.providerResponse);
      }
      return new Response(
        JSON.stringify({
          success: true,
          message: "Call failed but SMS sent successfully",
          call_id: logId,
          sms_id: smsLogId,
          fallback_used: true,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Both call and SMS failed
    if (smsLogId) {
      await updateLogStatus(supabase, smsLogId, "failed", smsResult.providerResponse, smsResult.errorMessage);
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: "Communication failed after all attempts",
        call_id: logId,
        sms_id: smsLogId,
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("[CallUser] Unexpected error:", errorMessage);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
