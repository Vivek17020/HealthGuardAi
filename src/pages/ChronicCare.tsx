import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { chronicCareService } from "@/services/chronicCareService";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Check, Activity, Droplets, Wind, Phone, MessageSquare, AlertCircle } from "lucide-react";
import { medicationSchema, phoneNumberSchema } from "@/lib/validations";

type Condition = "diabetes" | "blood_pressure" | "asthma";
type ReminderMode = "sms" | "voice_call";

const conditions = [
  { id: "diabetes" as Condition, label: "Diabetes", icon: Droplets, color: "text-blue-500" },
  { id: "blood_pressure" as Condition, label: "Blood Pressure", icon: Activity, color: "text-red-500" },
  { id: "asthma" as Condition, label: "Asthma", icon: Wind, color: "text-green-500" },
];

const reminderModes = [
  { id: "sms" as ReminderMode, label: "SMS", icon: MessageSquare, description: "Receive text message reminders" },
  { id: "voice_call" as ReminderMode, label: "Voice Call", icon: Phone, description: "Receive automated voice call reminders" },
];

const ChronicCare = () => {
  const [step, setStep] = useState(1);
  const [condition, setCondition] = useState<Condition | null>(null);
  const [medicationName, setMedicationName] = useState("");
  const [medicationSchedule, setMedicationSchedule] = useState("");
  const [reminderMode, setReminderMode] = useState<ReminderMode | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const navigate = useNavigate();

  const totalSteps = 4;

  const validateStep = (currentStep: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (currentStep === 2) {
      const medResult = medicationSchema.safeParse({
        medicationName: medicationName.trim(),
        schedule: medicationSchedule.trim(),
      });
      if (!medResult.success) {
        medResult.error.errors.forEach((err) => {
          newErrors[err.path[0] as string] = err.message;
        });
      }
    }

    if (currentStep === 3) {
      const phoneResult = phoneNumberSchema.safeParse(phoneNumber.trim());
      if (!phoneResult.success) {
        newErrors.phoneNumber = phoneResult.error.errors[0]?.message || "Invalid phone number";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return condition !== null;
      case 2:
        return medicationName.trim() !== "" && medicationSchedule.trim() !== "";
      case 3:
        return reminderMode !== null && phoneNumber.trim() !== "";
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (step < totalSteps && canProceed() && validateStep(step)) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    if (!condition || !reminderMode) return;
    
    // Final validation
    if (!validateStep(3)) return;

    setIsSubmitting(true);
    try {
      // Map UI values to database schema
      const reminderModeDb = reminderMode === 'voice_call' ? 'voice' : 'sms';
      
      const result = await chronicCareService.createCondition({
        condition_type: condition,
        medication_name: medicationName.trim(),
        schedule_time: medicationSchedule.trim(),
        reminder_mode: reminderModeDb,
      });

      if (!result.success) {
        throw new Error(result.error || 'Failed to create care plan');
      }

      toast({
        title: "Care Plan Created",
        description: "Your chronic care management plan has been saved successfully.",
      });
      setStep(4);
    } catch (error) {
      console.error("Error saving care plan:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save your care plan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-8">
      {[1, 2, 3, 4].map((s) => (
        <div
          key={s}
          className={`h-2 w-12 rounded-full transition-colors ${
            s <= step ? "bg-primary" : "bg-muted"
          }`}
        />
      ))}
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-foreground">Select Your Condition</h2>
        <p className="text-muted-foreground mt-1">Choose the condition you need to manage</p>
      </div>
      <div className="grid gap-4">
        {conditions.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              onClick={() => setCondition(c.id)}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                condition === c.id
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <div className={`p-3 rounded-lg bg-muted ${c.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <span className="text-lg font-medium text-foreground">{c.label}</span>
              {condition === c.id && (
                <Check className="ml-auto h-5 w-5 text-primary" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-foreground">Medication Details</h2>
        <p className="text-muted-foreground mt-1">Enter your medication information</p>
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="medication-name">Medication Name</Label>
          <Input
            id="medication-name"
            placeholder="e.g., Metformin, Lisinopril"
            value={medicationName}
            onChange={(e) => setMedicationName(e.target.value)}
            className={errors.medicationName ? "border-destructive" : ""}
          />
          {errors.medicationName && (
            <p className="text-sm text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.medicationName}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="medication-schedule">Schedule</Label>
          <Input
            id="medication-schedule"
            placeholder="e.g., Twice daily, 8 AM and 8 PM"
            value={medicationSchedule}
            onChange={(e) => setMedicationSchedule(e.target.value)}
            className={errors.schedule ? "border-destructive" : ""}
          />
          {errors.schedule && (
            <p className="text-sm text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.schedule}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-foreground">Reminder Preferences</h2>
        <p className="text-muted-foreground mt-1">How would you like to be reminded?</p>
      </div>
      <div className="space-y-4">
        <RadioGroup value={reminderMode || ""} onValueChange={(v) => setReminderMode(v as ReminderMode)}>
          {reminderModes.map((mode) => {
            const Icon = mode.icon;
            return (
              <label
                key={mode.id}
                className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  reminderMode === mode.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                }`}
              >
                <RadioGroupItem value={mode.id} className="sr-only" />
                <div className="p-3 rounded-lg bg-muted text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <span className="text-lg font-medium text-foreground">{mode.label}</span>
                  <p className="text-sm text-muted-foreground">{mode.description}</p>
                </div>
                {reminderMode === mode.id && (
                  <Check className="h-5 w-5 text-primary" />
                )}
              </label>
            );
          })}
        </RadioGroup>
        <div className="space-y-2 pt-4">
          <Label htmlFor="phone-number">Phone Number</Label>
          <Input
            id="phone-number"
            type="tel"
            placeholder="+1 (555) 123-4567"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className={errors.phoneNumber ? "border-destructive" : ""}
          />
          {errors.phoneNumber && (
            <p className="text-sm text-destructive flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.phoneNumber}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="space-y-6 text-center">
      <div className="mx-auto w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
        <Check className="h-8 w-8 text-green-600" />
      </div>
      <div>
        <h2 className="text-xl font-semibold text-foreground">All Set!</h2>
        <p className="text-muted-foreground mt-1">
          Your care plan has been created successfully
        </p>
      </div>
      <Card className="text-left">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Plan Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Condition:</span>
            <span className="font-medium capitalize">{condition?.replace("_", " ")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Medication:</span>
            <span className="font-medium">{medicationName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Schedule:</span>
            <span className="font-medium">{medicationSchedule}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Reminder:</span>
            <span className="font-medium capitalize">{reminderMode?.replace("_", " ")}</span>
          </div>
        </CardContent>
      </Card>
      <Button onClick={() => navigate("/")} className="w-full">
        Back to Home
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Chronic Care Management</CardTitle>
          <CardDescription>
            {step < 4 ? `Step ${step} of ${totalSteps - 1}` : "Complete"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {renderStepIndicator()}
          
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}

          {step < 4 && (
            <div className="flex gap-3 mt-8">
              {step > 1 && (
                <Button variant="outline" onClick={handleBack} className="flex-1">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
              )}
              {step < 3 ? (
                <Button onClick={handleNext} disabled={!canProceed()} className="flex-1">
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={!canProceed() || isSubmitting} className="flex-1">
                  {isSubmitting ? "Saving..." : "Save Plan"}
                  <Check className="h-4 w-4 ml-2" />
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ChronicCare;
