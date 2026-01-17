import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, Search, Filter, Activity, Users, Clock, Brain, FileText, Loader2, CheckCircle, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface FlaggedCase {
  id: string;
  caseCode: string;
  symptomSummary: string;
  urgencyLevel: "critical" | "high" | "medium" | "low";
  flaggedDate: string;
  ageGroup: string;
  region: string;
  status: "pending" | "reviewed" | "referred";
}

interface AIExplanation {
  decision_summary: string;
  symptoms_detected: string[];
  reasoning_steps: string[];
  urgency_recommendation: string;
  confidence_score: number;
}

interface AuditLog {
  id: string;
  case_code: string;
  decision_summary: string;
  symptoms_detected: string[];
  reasoning_steps: string[];
  urgency_recommendation: string;
  confidence_score: number;
  created_at: string;
}

const mockCases: FlaggedCase[] = [
  {
    id: "1",
    caseCode: "CHW-2024-001",
    symptomSummary: "Persistent fever, difficulty breathing, chest pain",
    urgencyLevel: "critical",
    flaggedDate: "2024-01-15",
    ageGroup: "Adult (18-64)",
    region: "Zone A",
    status: "pending",
  },
  {
    id: "2",
    caseCode: "CHW-2024-002",
    symptomSummary: "Severe dehydration, vomiting, diarrhea for 3 days",
    urgencyLevel: "high",
    flaggedDate: "2024-01-15",
    ageGroup: "Child (0-5)",
    region: "Zone B",
    status: "pending",
  },
  {
    id: "3",
    caseCode: "CHW-2024-003",
    symptomSummary: "Persistent cough, night sweats, weight loss",
    urgencyLevel: "high",
    flaggedDate: "2024-01-14",
    ageGroup: "Adult (18-64)",
    region: "Zone A",
    status: "reviewed",
  },
  {
    id: "4",
    caseCode: "CHW-2024-004",
    symptomSummary: "Skin rash, mild fever, fatigue",
    urgencyLevel: "medium",
    flaggedDate: "2024-01-14",
    ageGroup: "Child (6-17)",
    region: "Zone C",
    status: "referred",
  },
  {
    id: "5",
    caseCode: "CHW-2024-005",
    symptomSummary: "Headache, joint pain, mild nausea",
    urgencyLevel: "low",
    flaggedDate: "2024-01-13",
    ageGroup: "Senior (65+)",
    region: "Zone B",
    status: "reviewed",
  },
  {
    id: "6",
    caseCode: "CHW-2024-006",
    symptomSummary: "High blood pressure, dizziness, blurred vision",
    urgencyLevel: "critical",
    flaggedDate: "2024-01-13",
    ageGroup: "Senior (65+)",
    region: "Zone A",
    status: "referred",
  },
  {
    id: "7",
    caseCode: "CHW-2024-007",
    symptomSummary: "Abdominal pain, loss of appetite, jaundice",
    urgencyLevel: "high",
    flaggedDate: "2024-01-12",
    ageGroup: "Adult (18-64)",
    region: "Zone C",
    status: "pending",
  },
  {
    id: "8",
    caseCode: "CHW-2024-008",
    symptomSummary: "Minor cuts, bruising, mild pain",
    urgencyLevel: "low",
    flaggedDate: "2024-01-12",
    ageGroup: "Child (6-17)",
    region: "Zone B",
    status: "reviewed",
  },
];

const getUrgencyBadge = (level: FlaggedCase["urgencyLevel"]) => {
  const variants = {
    critical: "bg-red-500/10 text-red-600 border-red-200",
    high: "bg-orange-500/10 text-orange-600 border-orange-200",
    medium: "bg-yellow-500/10 text-yellow-600 border-yellow-200",
    low: "bg-green-500/10 text-green-600 border-green-200",
  };
  
  return (
    <Badge variant="outline" className={variants[level]}>
      {level.charAt(0).toUpperCase() + level.slice(1)}
    </Badge>
  );
};

const getStatusBadge = (status: FlaggedCase["status"]) => {
  const variants = {
    pending: "bg-blue-500/10 text-blue-600 border-blue-200",
    reviewed: "bg-purple-500/10 text-purple-600 border-purple-200",
    referred: "bg-teal-500/10 text-teal-600 border-teal-200",
  };
  
  return (
    <Badge variant="outline" className={variants[status]}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

const CHWDashboard = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [selectedCase, setSelectedCase] = useState<FlaggedCase | null>(null);
  const [explanation, setExplanation] = useState<AIExplanation | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [activeTab, setActiveTab] = useState("cases");
  const { toast } = useToast();

  const filteredCases = mockCases.filter((c) => {
    const matchesSearch = 
      c.caseCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.symptomSummary.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesUrgency = urgencyFilter === "all" || c.urgencyLevel === urgencyFilter;
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const matchesRegion = regionFilter === "all" || c.region === regionFilter;
    
    return matchesSearch && matchesUrgency && matchesStatus && matchesRegion;
  });

  const stats = {
    total: mockCases.length,
    critical: mockCases.filter((c) => c.urgencyLevel === "critical").length,
    pending: mockCases.filter((c) => c.status === "pending").length,
  };

  const fetchAuditLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from("ai_logs")
        .select("*, triage_sessions(*)")
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      
      // Transform to match expected format
      const transformedLogs = (data || []).map((log: any) => ({
        id: log.id,
        case_code: log.triage_sessions?.id?.slice(0, 8) || 'N/A',
        decision_summary: log.triage_sessions?.ai_explanation || 'No summary',
        symptoms_detected: log.detected_symptoms || [],
        reasoning_steps: log.reasoning_steps || [],
        urgency_recommendation: log.triage_sessions?.urgency_level || 'unknown',
        confidence_score: log.confidence_score || 0,
        created_at: log.created_at,
      }));
      
      setAuditLogs(transformedLogs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      toast({
        title: "Error",
        description: "Failed to load audit logs",
        variant: "destructive",
      });
    } finally {
      setIsLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (activeTab === "audit") {
      fetchAuditLogs();
    }
  }, [activeTab]);

  const handleExplainCase = async (caseItem: FlaggedCase) => {
    setSelectedCase(caseItem);
    setExplanation(null);
    setIsExplaining(true);

    try {
      const response = await supabase.functions.invoke('explain-case', {
        body: {
          caseData: {
            caseCode: caseItem.caseCode,
            symptomSummary: caseItem.symptomSummary,
            urgencyLevel: caseItem.urgencyLevel,
            ageGroup: caseItem.ageGroup,
            region: caseItem.region,
          },
        },
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const data = response.data;
      if (data.success && data.explanation) {
        setExplanation(data.explanation);
      } else {
        throw new Error(data.error || "Unknown error");
      }
    } catch (error) {
      console.error("Error explaining case:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to explain case",
        variant: "destructive",
      });
    } finally {
      setIsExplaining(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Community Health Worker Dashboard
          </h1>
          <p className="text-muted-foreground">
            View and monitor flagged high-risk cases. Read-only interface — no personal identifiers displayed.
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList>
            <TabsTrigger value="cases" className="gap-2">
              <Activity className="h-4 w-4" />
              Cases
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-2">
              <FileText className="h-4 w-4" />
              Audit Logs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cases" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Cases</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <p className="text-xs text-muted-foreground">Flagged cases in system</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Critical Cases</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{stats.critical}</div>
                  <p className="text-xs text-muted-foreground">Require immediate attention</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.pending}</div>
                  <p className="text-xs text-muted-foreground">Awaiting assessment</p>
                </CardContent>
              </Card>
            </div>

            {/* Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filters
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search cases..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Urgency Level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Urgency Levels</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                      <SelectItem value="referred">Referred</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={regionFilter} onValueChange={setRegionFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Region" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Regions</SelectItem>
                      <SelectItem value="Zone A">Zone A</SelectItem>
                      <SelectItem value="Zone B">Zone B</SelectItem>
                      <SelectItem value="Zone C">Zone C</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Cases Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Flagged Cases
                </CardTitle>
                <CardDescription>
                  Showing {filteredCases.length} of {mockCases.length} cases. Click "Explain" to see AI reasoning.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case Code</TableHead>
                      <TableHead>Symptom Summary</TableHead>
                      <TableHead>Urgency</TableHead>
                      <TableHead>Age Group</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Flagged Date</TableHead>
                      <TableHead>AI Explain</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCases.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No cases found matching your filters.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredCases.map((caseItem) => (
                        <TableRow key={caseItem.id}>
                          <TableCell className="font-mono text-sm">{caseItem.caseCode}</TableCell>
                          <TableCell className="max-w-xs truncate" title={caseItem.symptomSummary}>
                            {caseItem.symptomSummary}
                          </TableCell>
                          <TableCell>{getUrgencyBadge(caseItem.urgencyLevel)}</TableCell>
                          <TableCell>{caseItem.ageGroup}</TableCell>
                          <TableCell>{caseItem.region}</TableCell>
                          <TableCell>{getStatusBadge(caseItem.status)}</TableCell>
                          <TableCell className="text-muted-foreground">{caseItem.flaggedDate}</TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleExplainCase(caseItem)}
                              className="gap-1"
                            >
                              <Brain className="h-3 w-3" />
                              Explain
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audit" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  AI Decision Audit Logs
                </CardTitle>
                <CardDescription>
                  Historical record of AI explanations for compliance and review
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingLogs ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : auditLogs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No audit logs yet. Explain a case to generate logs.</p>
                  </div>
                ) : (
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-4">
                      {auditLogs.map((log) => (
                        <Card key={log.id} className="border-l-4 border-l-primary">
                          <CardContent className="pt-4">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <span className="font-mono text-sm font-medium">{log.case_code}</span>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(log.created_at).toLocaleString()}
                                </p>
                              </div>
                              <Badge variant="outline">
                                {Math.round((log.confidence_score || 0) * 100)}% confidence
                              </Badge>
                            </div>
                            <p className="text-sm text-foreground mb-3">{log.decision_summary}</p>
                            <div className="grid grid-cols-2 gap-4 text-xs">
                              <div>
                                <span className="font-medium text-muted-foreground">Symptoms Detected:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {(log.symptoms_detected || []).map((s, i) => (
                                    <Badge key={i} variant="secondary" className="text-xs">
                                      {s}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <span className="font-medium text-muted-foreground">Recommendation:</span>
                                <p className="mt-1">{log.urgency_recommendation}</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Footer Note */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          This dashboard displays anonymized case data only. No personal identifiers are shown to protect patient privacy.
        </p>
      </div>

      {/* AI Explanation Dialog */}
      <Dialog open={!!selectedCase} onOpenChange={() => setSelectedCase(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              AI Case Explanation
            </DialogTitle>
            <DialogDescription>
              Why this case was flagged: {selectedCase?.caseCode}
            </DialogDescription>
          </DialogHeader>

          {isExplaining ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Analyzing case and generating explanation...</p>
            </div>
          ) : explanation ? (
            <div className="space-y-6">
              {/* Decision Summary */}
              <div>
                <h4 className="font-medium text-foreground mb-2 flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Why This Advice Was Given
                </h4>
                <p className="text-sm text-muted-foreground bg-muted p-4 rounded-lg">
                  {explanation.decision_summary}
                </p>
              </div>

              {/* Symptoms Detected */}
              <div>
                <h4 className="font-medium text-foreground mb-2">Key Symptoms Detected</h4>
                <div className="flex flex-wrap gap-2">
                  {explanation.symptoms_detected.map((symptom, index) => (
                    <Badge key={index} variant="secondary" className="text-sm">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      {symptom}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Reasoning Steps */}
              <div>
                <h4 className="font-medium text-foreground mb-2">Decision Steps</h4>
                <ol className="space-y-2">
                  {explanation.reasoning_steps.map((step, index) => (
                    <li key={index} className="flex items-start gap-3 text-sm">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium">
                        {index + 1}
                      </span>
                      <span className="text-muted-foreground">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Confidence & Recommendation */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div>
                  <span className="text-sm text-muted-foreground">Recommendation: </span>
                  <Badge>{explanation.urgency_recommendation}</Badge>
                </div>
                <div className="text-right">
                  <span className="text-sm text-muted-foreground">Confidence: </span>
                  <span className="font-medium">{Math.round(explanation.confidence_score * 100)}%</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>Failed to load explanation. Please try again.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CHWDashboard;
