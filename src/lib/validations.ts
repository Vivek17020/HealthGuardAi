import { z } from "zod";

// ============= Auth Validation Schemas =============

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Please enter a valid email address")
  .max(255, "Email must be less than 255 characters");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be less than 72 characters")
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    "Password must contain at least one uppercase letter, one lowercase letter, and one number"
  );

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export type SignUpFormData = z.infer<typeof signUpSchema>;
export type SignInFormData = z.infer<typeof signInSchema>;

// ============= Symptom Input Validation =============

export const symptomInputSchema = z.object({
  symptoms: z
    .string()
    .trim()
    .min(10, "Please describe your symptoms in more detail (at least 10 characters)")
    .max(2000, "Symptom description must be less than 2000 characters")
    .refine(
      (val) => !/[<>{}]/.test(val),
      "Invalid characters detected"
    ),
});

export type SymptomInputData = z.infer<typeof symptomInputSchema>;

// ============= Chronic Care Validation Schemas =============

export const conditionSchema = z.enum(["diabetes", "blood_pressure", "asthma"], {
  required_error: "Please select a condition",
});

export const reminderModeSchema = z.enum(["sms", "voice_call"], {
  required_error: "Please select a reminder mode",
});

export const medicationSchema = z.object({
  medicationName: z
    .string()
    .trim()
    .min(2, "Medication name must be at least 2 characters")
    .max(100, "Medication name must be less than 100 characters")
    .refine(
      (val) => /^[a-zA-Z0-9\s\-\.]+$/.test(val),
      "Medication name contains invalid characters"
    ),
  schedule: z
    .string()
    .trim()
    .min(3, "Please provide a schedule (e.g., 'Twice daily')")
    .max(200, "Schedule must be less than 200 characters"),
});

export const phoneNumberSchema = z
  .string()
  .trim()
  .min(10, "Phone number must be at least 10 digits")
  .max(20, "Phone number must be less than 20 digits")
  .regex(
    /^[\+]?[(]?[0-9]{1,3}[)]?[-\s\.]?[(]?[0-9]{1,3}[)]?[-\s\.]?[0-9]{3,4}[-\s\.]?[0-9]{4}$/,
    "Please enter a valid phone number"
  );

export const chronicCareSchema = z.object({
  condition: conditionSchema,
  medicationName: medicationSchema.shape.medicationName,
  schedule: medicationSchema.shape.schedule,
  reminderMode: reminderModeSchema,
  phoneNumber: phoneNumberSchema,
});

export type ChronicCareFormData = z.infer<typeof chronicCareSchema>;

// ============= Validation Helper Functions =============

export function validateSymptomInput(input: string): { success: boolean; error?: string } {
  const result = symptomInputSchema.safeParse({ symptoms: input });
  if (!result.success) {
    return { success: false, error: result.error.errors[0]?.message };
  }
  return { success: true };
}

export function validateEmail(email: string): { success: boolean; error?: string } {
  const result = emailSchema.safeParse(email);
  if (!result.success) {
    return { success: false, error: result.error.errors[0]?.message };
  }
  return { success: true };
}

export function validatePassword(password: string): { success: boolean; error?: string } {
  const result = passwordSchema.safeParse(password);
  if (!result.success) {
    return { success: false, error: result.error.errors[0]?.message };
  }
  return { success: true };
}
