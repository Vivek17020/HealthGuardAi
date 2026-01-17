import { useState } from "react";
import { Link } from "react-router-dom";
import { 
  MedicalDisclaimer, 
  EmergencyEscalation, 
  BiasAwareNotice, 
  AILimitationsNotice,
  ConsentBanner 
} from "@/components/responsible-ai";
import { useResponsibleAIConsent } from "@/hooks/useResponsibleAIConsent";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, Info, Globe, Bot, Users, HeartPulse, Bell, Stethoscope, Loader2, CheckCircle, LogIn, LogOut, User } from "lucide-react";
import { SymptomInput } from "@/components/SymptomInput";
import { triageService, TriageResult } from "@/services/triageService";
import { useLanguage } from "@/hooks/useLanguage";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const { hasConsented, grantConsent } = useResponsibleAIConsent();
  const { isAuthenticated, user, signOut, isLoading: authLoading } = useAuth();
  const { currentLanguage, currentLanguageOption } = useLanguage();
  const { toast } = useToast();
  const [isTriaging, setIsTriaging] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [showTriage, setShowTriage] = useState(false);

  const handleSymptomSubmit = async (symptoms: string) => {
    setIsTriaging(true);
    setTriageResult(null);

    try {
      const result = await triageService.assessSymptoms({
        symptoms,
        language: currentLanguage,
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to assess symptoms");
      }

      setTriageResult(result.data!);
      
      // Also save to history
      await triageService.saveSession({
        symptoms_text: symptoms,
        urgency_level: result.data!.urgency_level,
        ai_explanation: result.data!.explanation,
        recommended_action: result.data!.recommended_action,
        language: currentLanguage,
        is_flagged: result.data!.urgency_level === 'critical' || result.data!.urgency_level === 'high',
      });

      toast({
        title: "Assessment Complete",
        description: "Your symptoms have been analyzed.",
      });
    } catch (error) {
      console.error("Triage error:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to assess symptoms",
        variant: "destructive",
      });
    } finally {
      setIsTriaging(false);
    }
  };

  const getUrgencyColor = (level: string) => {
    switch (level) {
      case "critical":
        return "bg-red-500 text-white";
      case "high":
        return "bg-orange-500 text-white";
      case "medium":
        return "bg-yellow-500 text-black";
      case "low":
        return "bg-green-500 text-white";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  if (!hasConsented) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <ConsentBanner onAccept={grantConsent} className="max-w-lg w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Emergency Banner - Always visible */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b p-4">
        <div className="container max-w-4xl mx-auto">
          <EmergencyEscalation variant="banner" />
        </div>
      </div>

      <div className="container max-w-4xl mx-auto py-8 px-4 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">HealthGuard AI</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            AI-powered health triage and chronic care management for underserved communities.
          </p>
          {/* Auth buttons */}
          <div className="flex items-center justify-center gap-3 pt-2">
            {authLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground flex items-center gap-1">
                  <User className="h-4 w-4" />
                  {user?.email}
                </span>
                <Button variant="outline" size="sm" onClick={() => signOut()}>
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link to="/auth">
                  <LogIn className="h-4 w-4 mr-2" />
                  Sign In
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Symptom Triage Section */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-primary" />
              Symptom Assessment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!showTriage ? (
              <div className="text-center py-6">
                <p className="text-muted-foreground mb-4">
                  Describe your symptoms using voice or text to get AI-powered health guidance.
                </p>
                <Button variant="default" size="lg" onClick={() => setShowTriage(true)}>
                  <Stethoscope className="h-5 w-5 mr-2" />
                  Start Symptom Check
                </Button>
              </div>
            ) : isTriaging ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Analyzing your symptoms...</p>
              </div>
            ) : triageResult ? (
              <div className="space-y-6">
                {/* Urgency Badge */}
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Assessment Result</h3>
                  <Badge className={getUrgencyColor(triageResult.urgency_level)}>
                    {triageResult.urgency_level.toUpperCase()} URGENCY
                  </Badge>
                </div>

                {/* Explanation */}
                <div className="bg-muted p-4 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Explanation
                  </h4>
                  <p className="text-sm text-muted-foreground">{triageResult.explanation}</p>
                </div>

                {/* Recommended Action */}
                <div className="bg-primary/10 p-4 rounded-lg border border-primary/20">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-primary" />
                    Recommended Action
                  </h4>
                  <p className="text-sm">{triageResult.recommended_action}</p>
                </div>

                {/* Start New Assessment */}
                <div className="flex gap-3 pt-4">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setTriageResult(null);
                      setShowTriage(false);
                    }}
                    className="flex-1"
                  >
                    Done
                  </Button>
                  <Button 
                    onClick={() => setTriageResult(null)}
                    className="flex-1"
                  >
                    New Assessment
                  </Button>
                </div>
              </div>
            ) : (
              <SymptomInput language={currentLanguageOption as any} onSubmit={handleSymptomSubmit} />
            )}
          </CardContent>
        </Card>

        {/* Quick Navigation */}
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Quick Access</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Button asChild variant="outline" className="h-auto py-4 flex-col gap-2">
                <Link to="/chw-dashboard">
                  <Users className="h-5 w-5 text-primary" />
                  <span>CHW Dashboard</span>
                  <span className="text-xs text-muted-foreground">Health Worker Portal</span>
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-auto py-4 flex-col gap-2">
                <Link to="/chronic-care">
                  <HeartPulse className="h-5 w-5 text-primary" />
                  <span>Chronic Care</span>
                  <span className="text-xs text-muted-foreground">Manage Conditions</span>
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-auto py-4 flex-col gap-2">
                <Link to="/reminders">
                  <Bell className="h-5 w-5 text-primary" />
                  <span>Reminders</span>
                  <span className="text-xs text-muted-foreground">Medication Schedule</span>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Prominent Disclaimer */}
        <MedicalDisclaimer variant="prominent" />

        {/* Component Showcase */}
        <Tabs defaultValue="disclaimers" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="disclaimers" className="flex items-center gap-1">
              <Info className="h-4 w-4" />
              <span className="hidden sm:inline">Disclaimers</span>
            </TabsTrigger>
            <TabsTrigger value="emergency" className="flex items-center gap-1">
              <AlertTriangle className="h-4 w-4" />
              <span className="hidden sm:inline">Emergency</span>
            </TabsTrigger>
            <TabsTrigger value="bias" className="flex items-center gap-1">
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline">Bias-Aware</span>
            </TabsTrigger>
            <TabsTrigger value="limitations" className="flex items-center gap-1">
              <Bot className="h-4 w-4" />
              <span className="hidden sm:inline">AI Limits</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="disclaimers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Medical Disclaimers</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Compact</p>
                  <MedicalDisclaimer variant="compact" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Default</p>
                  <MedicalDisclaimer variant="default" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Prominent</p>
                  <MedicalDisclaimer variant="prominent" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emergency" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Emergency Escalation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Inline</p>
                  <EmergencyEscalation variant="inline" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Banner</p>
                  <EmergencyEscalation variant="banner" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Card</p>
                  <EmergencyEscalation variant="card" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bias" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Bias-Aware Language Handling</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Default</p>
                  <BiasAwareNotice variant="default" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Expanded</p>
                  <BiasAwareNotice variant="expanded" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="limitations" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>AI Limitations Notice</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Minimal</p>
                  <AILimitationsNotice variant="minimal" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Collapsed (Accordion)</p>
                  <AILimitationsNotice variant="collapsed" />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">Expanded</p>
                  <AILimitationsNotice variant="expanded" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Footer Notice */}
        <div className="border-t pt-6 space-y-4">
          <BiasAwareNotice />
          <AILimitationsNotice variant="minimal" className="text-center" />
        </div>
      </div>
    </div>
  );
};

export default Index;
