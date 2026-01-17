/**
 * Communication Service
 * 
 * Provides a clean interface for making calls and sending SMS
 * through the Exotel-powered edge functions.
 * No API keys are exposed to the frontend.
 */

import { supabase } from "@/integrations/supabase/client";

export interface CommunicationResult {
  success: boolean;
  message?: string;
  error?: string;
  callId?: string;
  smsId?: string;
  fallbackUsed?: boolean;
}

/**
 * Initiates an outbound call to the specified phone number.
 * If the call fails, automatically falls back to SMS.
 */
export async function callUser(
  phoneNumber: string,
  messageText: string
): Promise<CommunicationResult> {
  try {
    const { data, error } = await supabase.functions.invoke("call-user", {
      body: { phone_number: phoneNumber, message_text: messageText },
    });

    if (error) {
      console.error("[CommunicationService] Call failed:", error.message);
      return {
        success: false,
        error: error.message || "Failed to initiate call",
      };
    }

    return {
      success: data.success,
      message: data.message,
      error: data.error,
      callId: data.call_id,
      smsId: data.sms_id,
      fallbackUsed: data.fallback_used,
    };
  } catch (err) {
    console.error("[CommunicationService] Unexpected error:", err);
    return {
      success: false,
      error: "An unexpected error occurred",
    };
  }
}

/**
 * Sends an SMS to the specified phone number.
 */
export async function sendSMS(
  phoneNumber: string,
  messageText: string
): Promise<CommunicationResult> {
  try {
    const { data, error } = await supabase.functions.invoke("send-sms", {
      body: { phone_number: phoneNumber, message_text: messageText },
    });

    if (error) {
      console.error("[CommunicationService] SMS failed:", error.message);
      return {
        success: false,
        error: error.message || "Failed to send SMS",
      };
    }

    return {
      success: data.success,
      message: data.message,
      error: data.error,
      smsId: data.sms_id,
    };
  } catch (err) {
    console.error("[CommunicationService] Unexpected error:", err);
    return {
      success: false,
      error: "An unexpected error occurred",
    };
  }
}
