import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { chronicCareService, ChronicCondition, ReminderLog } from "@/services/chronicCareService";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  Square, 
  RefreshCw, 
  Bell, 
  Volume2,
  Clock,
  CheckCircle,
  XCircle,
  Loader2
} from "lucide-react";

// Using ChronicCondition and ReminderLog from chronicCareService

const ReminderDashboard = () => {
  const [carePlans, setCarePlans] = useState<ChronicCondition[]>([]);
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [conditionsResult, logsResult] = await Promise.all([
        chronicCareService.getConditions(),
        chronicCareService.getReminderLogs(undefined, 50)
      ]);
      
      if (!conditionsResult.success) throw new Error(conditionsResult.error);
      if (!logsResult.success) throw new Error(logsResult.error);
      
      setCarePlans(conditionsResult.data || []);
      setReminderLogs(logsResult.data || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const callReminderFunction = async (action: string, conditionId?: string, reminderLogId?: string) => {
    try {
      const response = await supabase.functions.invoke('process-reminders', {
        body: { action, conditionId, reminderLogId },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      return response.data;
    } catch (error) {
      console.error("Error calling reminder function:", error);
      throw error;
    }
  };

  const handleScheduleReminder = async (carePlanId: string) => {
    setProcessingId(carePlanId);
    try {
      const result = await callReminderFunction("schedule", carePlanId);
      toast({
        title: result.success ? "Reminder Scheduled" : "Error",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
      await fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to schedule reminder",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSendReminder = async (reminderLogId: string) => {
    setProcessingId(reminderLogId);
    try {
      const result = await callReminderFunction("send", undefined, reminderLogId);
      toast({
        title: result.success ? "Reminder Sent" : "Delivery Failed",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
      await fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send reminder",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handlePauseResume = async (carePlanId: string, isPaused: boolean) => {
    setProcessingId(carePlanId);
    try {
      const action = isPaused ? "resume" : "pause";
      const result = await callReminderFunction(action, carePlanId);
      toast({
        title: result.success ? (isPaused ? "Reminders Resumed" : "Reminders Paused") : "Error",
        description: result.message,
      });
      await fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update reminder status",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleStopReminders = async (carePlanId: string) => {
    setProcessingId(carePlanId);
    try {
      const result = await callReminderFunction("stop", carePlanId);
      toast({
        title: "Reminders Stopped",
        description: result.message,
      });
      await fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to stop reminders",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSpeakReminder = async (message: string, logId: string) => {
    setSpeakingId(logId);
    try {
      const response = await supabase.functions.invoke('generate-voice-reminder', {
        body: { text: message },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const result = response.data;

      if (result.success && result.spokenText) {
        // Use browser's speech synthesis for demo
        const utterance = new SpeechSynthesisUtterance(result.spokenText);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.onend = () => setSpeakingId(null);
        speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error("Error generating voice:", error);
      setSpeakingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return <Badge className="bg-green-500"><CheckCircle className="h-3 w-3 mr-1" />Sent</Badge>;
      case "pending":
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case "retrying":
        return <Badge className="bg-yellow-500"><RefreshCw className="h-3 w-3 mr-1" />Retrying</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Reminder Dashboard</h1>
            <p className="text-muted-foreground">Manage medication reminders</p>
          </div>
          <Button variant="outline" size="icon" className="ml-auto" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Care Plans Section */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Care Plans</h2>
          {carePlans.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No care plans yet.</p>
                <Button className="mt-4" onClick={() => navigate("/chronic-care")}>
                  Create Care Plan
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {carePlans.map((plan) => (
                <Card key={plan.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base capitalize">
                        {plan.condition_type.replace("_", " ")} - {plan.medication_name}
                      </CardTitle>
                      <Badge variant={!plan.active ? "secondary" : "default"}>
                        {!plan.active ? "Paused" : "Active"}
                      </Badge>
                    </div>
                    <CardDescription>{plan.schedule_time}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleScheduleReminder(plan.id)}
                        disabled={processingId === plan.id || !plan.active}
                      >
                        {processingId === plan.id ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <Bell className="h-4 w-4 mr-1" />
                        )}
                        Schedule Reminder
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePauseResume(plan.id, !plan.active)}
                        disabled={processingId === plan.id}
                      >
                        {!plan.active ? (
                          <>
                            <Play className="h-4 w-4 mr-1" />
                            Resume
                          </>
                        ) : (
                          <>
                            <Pause className="h-4 w-4 mr-1" />
                            Pause
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleStopReminders(plan.id)}
                        disabled={processingId === plan.id}
                      >
                        <Square className="h-4 w-4 mr-1" />
                        Stop All
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Reminder Logs Section */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Reminder History</h2>
          {reminderLogs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-muted-foreground">No reminders yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {reminderLogs.map((log) => (
                <Card key={log.id}>
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusBadge(log.status)}
                          <Badge variant="outline" className="capitalize">
                            {log.delivery_method}
                          </Badge>
                        </div>
                        <p className="text-sm text-foreground line-clamp-2">
                          Reminder for condition: {log.chronic_condition_id.slice(0, 8)}...
                        </p>
                        {log.error_message && (
                          <p className="text-xs text-destructive mt-1">{log.error_message}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          Sent: {new Date(log.sent_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {(log.status === "pending" || log.status === "retrying") && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSendReminder(log.id)}
                            disabled={processingId === log.id}
                          >
                            {processingId === log.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Play className="h-4 w-4" />
                            )}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSpeakReminder(`Medication reminder for your condition`, log.id)}
                          disabled={speakingId === log.id}
                        >
                          {speakingId === log.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ReminderDashboard;
