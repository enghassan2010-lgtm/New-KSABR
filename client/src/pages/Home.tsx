import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "@/components/ui/calendar";
import { trpc } from "@/lib/trpc";
import { Calendar, FileText, Settings, CalendarIcon as CalendarIconLucide } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import NProgress from "@/lib/nprogress-config";
import "../nprogress-custom.css";
import "../print.css";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { GaugeChart } from "@/components/GaugeChart";

// Helper function to calculate days between two dates
// For duration calculation: includes both start and end dates (adds +1)
// For elapsed/remaining: does not include end date (no +1)
function daysBetween(date1: Date, date2: Date, includeBothDays: boolean = false): number {
  const oneDay = 24 * 60 * 60 * 1000;
  const diff = Math.round(Math.abs((date2.getTime() - date1.getTime()) / oneDay));
  return includeBothDays ? diff + 1 : diff;
}

// Helper function to calculate metrics from dates
function calculateMetrics(
  startDate: Date, 
  originalFinish: Date, 
  dataDate: Date, 
  actualProgress: number, 
  plannedProgress: number,
  forecastedFinish?: Date | null
) {
  // Always use original finish for duration calculation (contract duration)
  const totalDuration = daysBetween(startDate, originalFinish, true); // Include both start and end dates
  
  // Always use original finish for time remaining calculation (contract time remaining)
  const timeElapsed = daysBetween(startDate, dataDate);
  const timeRemaining = daysBetween(dataDate, originalFinish) + 1; // Add 1 because first day counts as working day
  const timePercent = totalDuration > 0 ? (timeElapsed / totalDuration) * 100 : 0;
  
  // Calculate delay based on forecasted finish vs original finish
  let delayDays = 0;
  let delayPercent = 0;
  if (forecastedFinish) {
    delayDays = daysBetween(originalFinish, forecastedFinish);
    // If forecasted is after original, it's a delay (negative - red)
    if (forecastedFinish > originalFinish) {
      delayDays = -delayDays;
      delayPercent = totalDuration > 0 ? (delayDays / totalDuration) * 100 : 0;
    } else {
      // If forecasted is before original, it's ahead (positive - green)
      delayPercent = totalDuration > 0 ? (delayDays / totalDuration) * 100 : 0;
    }
  }
  
  const variance = actualProgress - plannedProgress;
  
  return {
    totalDuration,
    timeElapsed,
    timeRemaining,
    timePercent,
    delayDays,
    delayPercent,
    variance,
  };
}

export default function Home() {
  const { user } = useAuth();
  
  // Get latest data date from database
  const { data: latestDataDate } = trpc.dashboard.getLatestDataDate.useQuery();
  
  // State for selected data date (defaults to latest available date)
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  
  // Read date from URL parameter on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get('date');
    if (dateParam) {
      const parsedDate = new Date(dateParam + 'T00:00:00');
      if (!isNaN(parsedDate.getTime())) {
        setSelectedDate(parsedDate);
        return;
      }
    }
    
    // Check if we should open the update dialog
    const openUpdate = params.get('openUpdate');
    if (openUpdate === 'true' && user?.role === 'admin') {
      // Wait for metrics to load before opening dialog
      const timer = setInterval(() => {
        if (metrics) {
          openUpdateDialog();
          clearInterval(timer);
          // Clear URL parameter after opening
          window.history.replaceState({}, '', '/');
        }
      }, 100);
      
      // Cleanup after 5 seconds
      setTimeout(() => clearInterval(timer), 5000);
    }
  }, [user]);
  
  // Update selected date when latest date is loaded (only if no date in URL)
  useEffect(() => {
    if (latestDataDate && !selectedDate) {
      setSelectedDate(new Date(latestDataDate));
    }
  }, [latestDataDate, selectedDate]);
  
  // Fetch daily metrics for selected date
  const { data: dailyMetrics, isLoading, refetch } = trpc.dashboard.getDailyByDate.useQuery(
    { date: selectedDate ? selectedDate.toISOString().split('T')[0] : '' },
    { 
      enabled: !!selectedDate,
      refetchOnMount: true,
      refetchOnWindowFocus: false,
      staleTime: 0, // Always refetch when date changes
    }
  );
  
  // Get static project info from old metrics table
  const { data: staticMetrics } = trpc.dashboard.getLatest.useQuery();
  
  // Debug logging
  useEffect(() => {
    console.log('[Dashboard] Selected Date:', selectedDate?.toISOString().split('T')[0]);
    console.log('[Dashboard] Daily Metrics:', dailyMetrics);
    console.log('[Dashboard] Static Metrics:', staticMetrics);
  }, [selectedDate, dailyMetrics, staticMetrics]);
  
  // Merge daily metrics with static metrics
  // Static metrics: contract info, dates, people
  // Daily metrics: all dynamic data (progress, KPIs, HSE, etc.)
  const metrics = {
    // Static data from dashboard_metrics (or defaults)
    ...staticMetrics,
    // Dynamic data from daily_metrics (overrides static if available)
    ...(dailyMetrics && {
      plannedProgress: dailyMetrics.plannedProgress,
      actualProgress: dailyMetrics.actualProgress,
      executedWorksValue: dailyMetrics.executedWorksValue,
      pqi: dailyMetrics.pqi,
      hsepi: dailyMetrics.hsepi,
      safeManHours: dailyMetrics.safeManHours,
      averageManpower: dailyMetrics.averageManpower,
      forecastedFinish: dailyMetrics.forecastedFinish,
    }),
  };

  // Show loading bar when data is loading
  useEffect(() => {
    if (isLoading) {
      NProgress.start();
    } else {
      NProgress.done();
    }
  }, [isLoading]);
  const updateMetrics = trpc.dashboard.update.useMutation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    dataDate: "",
    contractNo: "",
    startDate: "",
    originalFinish: "",
    forecastedFinish: "",
    plannedProgress: "",
    actualProgress: "",
    contractor: "",
    pmcm: "",
    projectDescription: "",
    projectControlLead: "",
    reportTime: "",
    executedWorksValue: "",
    pqi: "",
    hsepi: "",
    safeManHours: "",
    averageManpower: "",
  });

  const updateDailyMetrics = trpc.dashboard.updateDaily.useMutation();
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    NProgress.start();
    try {
      // Save daily metrics
      await updateDailyMetrics.mutateAsync({
        dataDate: formData.dataDate,
        forecastedFinish: formData.forecastedFinish || undefined,
        plannedProgress: formData.plannedProgress,
        actualProgress: formData.actualProgress,
        executedWorksValue: formData.executedWorksValue,
        pqi: formData.pqi,
        hsepi: formData.hsepi,
        safeManHours: formData.safeManHours,
        averageManpower: formData.averageManpower,
      });
      
      // Update static metrics if needed
      if (staticMetrics) {
        await updateMetrics.mutateAsync({
          id: staticMetrics.id,
          contractNo: formData.contractNo,
          startDate: formData.startDate,
          originalFinish: formData.originalFinish,
          forecastedFinish: formData.forecastedFinish || undefined,
          plannedProgress: formData.plannedProgress,
          actualProgress: formData.actualProgress,
          contractor: formData.contractor,
          pmcm: formData.pmcm,
          projectDescription: formData.projectDescription,
          projectControlLead: formData.projectControlLead,
          reportTime: formData.reportTime,
        });
      }
      
      toast.success("تم الحفظ بنجاح");
      setIsDialogOpen(false);
      refetch();
    } catch (error) {
      console.error('Update error:', error);
      toast.error("فشل في حفظ البيانات");
    } finally {
      NProgress.done();
    }
  };

  const openUpdateDialog = () => {
    if (metrics) {
      setFormData({
        dataDate: selectedDate ? selectedDate.toISOString().split("T")[0] : "",
        contractNo: metrics.contractNo,
        startDate: metrics.startDate instanceof Date ? metrics.startDate.toISOString().split("T")[0] : "",
        originalFinish: metrics.originalFinish instanceof Date ? metrics.originalFinish.toISOString().split("T")[0] : "",
        forecastedFinish: metrics.forecastedFinish instanceof Date ? metrics.forecastedFinish.toISOString().split("T")[0] : (metrics.forecastedFinish && !isNaN(new Date(metrics.forecastedFinish).getTime()) ? new Date(metrics.forecastedFinish).toISOString().split("T")[0] : ""),
        plannedProgress: String(metrics.plannedProgress),
        actualProgress: String(metrics.actualProgress),
        contractor: metrics.contractor,
        pmcm: metrics.pmcm,
        projectDescription: metrics.projectDescription || "",
        projectControlLead: metrics.projectControlLead || "",
        reportTime: metrics.reportTime || "",
        executedWorksValue: String(metrics.executedWorksValue || ""),
        pqi: String(metrics.pqi || ""),
        hsepi: String(metrics.hsepi || ""),
        safeManHours: String(metrics.safeManHours || ""),
        averageManpower: String(metrics.averageManpower || ""),
      });
    }
    setIsDialogOpen(true);
  };
  
  // Load data when dataDate changes in form
  const handleDateChange = (date: string) => {
    setFormData({ ...formData, dataDate: date });
    // Trigger refetch for the selected date to load existing data
    setSelectedDate(new Date(date));
  };
  
  // Update form data when dailyMetrics changes (after date selection)
  useEffect(() => {
    if (metrics) {
      // If dailyMetrics exists, use it; otherwise use latest data (for new dates)
      setFormData({
        dataDate: selectedDate ? selectedDate.toISOString().split("T")[0] : "",
        contractNo: metrics.contractNo,
        startDate: metrics.startDate instanceof Date ? metrics.startDate.toISOString().split("T")[0] : "",
        originalFinish: metrics.originalFinish instanceof Date ? metrics.originalFinish.toISOString().split("T")[0] : "",
        forecastedFinish: metrics.forecastedFinish instanceof Date ? metrics.forecastedFinish.toISOString().split("T")[0] : (metrics.forecastedFinish && !isNaN(new Date(metrics.forecastedFinish).getTime()) ? new Date(metrics.forecastedFinish).toISOString().split("T")[0] : ""),
        plannedProgress: String(metrics.plannedProgress || ""),
        actualProgress: String(metrics.actualProgress || ""),
        contractor: metrics.contractor,
        pmcm: metrics.pmcm,
        projectDescription: metrics.projectDescription || "",
        projectControlLead: metrics.projectControlLead || "",
        reportTime: metrics.reportTime || "",
        executedWorksValue: String(metrics.executedWorksValue || ""),
        pqi: String(metrics.pqi || ""),
        hsepi: String(metrics.hsepi || ""),
        safeManHours: String(metrics.safeManHours || ""),
        averageManpower: String(metrics.averageManpower || ""),
      });
    }
  }, [dailyMetrics, selectedDate, metrics]);

  // Export dashboard to PDF using browser print
  const exportToPDF = () => {
    try {
      console.log('[PDF Export] Opening print dialog...');
      toast.info("Opening print dialog...");
      
      // Trigger browser print dialog
      window.print();
      
      console.log('[PDF Export] Print dialog opened');
    } catch (error) {
      console.error('[PDF Export] Error:', error);
      toast.error("Failed to open print dialog");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground">Loading dashboard...</div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="container mx-auto py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Initialize Dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-6">
              No dashboard data found. Please initialize the dashboard with your project information.
            </p>
            {user?.role === "admin" && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>Initialize Dashboard</Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Initialize Dashboard Metrics</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Data Date Field */}
                    <div className="mb-4 p-4 bg-accent/50 rounded-lg border border-border">
                      <Label htmlFor="dataDate" className="text-base font-semibold">Data Date *</Label>
                      <Input
                        id="dataDate"
                        type="date"
                        value={formData.dataDate || ''}
                        onChange={(e) => handleDateChange(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        required
                      />
                      <p className="text-xs text-muted-foreground mt-1">Select any date to view/edit its data. Latest update: {latestDataDate ? new Date(latestDataDate).toLocaleDateString() : 'N/A'}.</p>
                    </div>

                    <div className="mb-4">
                      <Label htmlFor="forecastedFinish">Forecasted Finish Date</Label>
                      <Input
                        id="forecastedFinish"
                        type="date"
                        value={formData.forecastedFinish}
                        onChange={(e) => setFormData({ ...formData, forecastedFinish: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Enter the expected project completion date. Delay will be calculated automatically.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="plannedProgress">Planned Progress (%)</Label>
                        <Input
                          id="plannedProgress"
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={formData.plannedProgress}
                          onChange={(e) => setFormData({ ...formData, plannedProgress: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="actualProgress">Actual Progress (%)</Label>
                        <Input
                          id="actualProgress"
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={formData.actualProgress}
                          onChange={(e) => setFormData({ ...formData, actualProgress: e.target.value })}
                          required
                        />
                      </div>
                    </div>



                    {/* Financial & KPI Fields */}
                    <div className="border-t border-border/50 pt-4 mt-4">
                      <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Financial & Performance Metrics</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="executedWorksValue">Executed Work Value (SAR)</Label>
                          <Input
                            id="executedWorksValue"
                            type="number"
                            step="0.01"
                            min="0"
                            value={formData.executedWorksValue}
                            onChange={(e) => setFormData({ ...formData, executedWorksValue: e.target.value })}
                            placeholder="e.g., 24244027"
                          />
                        </div>
                        <div>
                          <Label htmlFor="pqi">PQI - Project Quality Index (%)</Label>
                          <Input
                            id="pqi"
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={formData.pqi}
                            onChange={(e) => setFormData({ ...formData, pqi: e.target.value })}
                            placeholder="e.g., 96.7"
                          />
                        </div>
                      </div>
                    </div>

                    {/* HSE Fields */}
                    <div className="border-t border-border/50 pt-4 mt-4">
                      <h3 className="text-sm font-semibold mb-3 text-muted-foreground">HSE Metrics</h3>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label htmlFor="hsepi">HSEPI - HSE Performance Index (%)</Label>
                          <Input
                            id="hsepi"
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={formData.hsepi}
                            onChange={(e) => setFormData({ ...formData, hsepi: e.target.value })}
                            placeholder="e.g., 97.5"
                          />
                        </div>
                        <div>
                          <Label htmlFor="safeManHours">Safe Man Hours (ITD)</Label>
                          <Input
                            id="safeManHours"
                            type="number"
                            step="1"
                            min="0"
                            value={formData.safeManHours}
                            onChange={(e) => setFormData({ ...formData, safeManHours: e.target.value })}
                            placeholder="e.g., 268880"
                          />
                        </div>
                        <div>
                          <Label htmlFor="averageManpower">Average Manpower</Label>
                          <Input
                            id="averageManpower"
                            type="number"
                            step="1"
                            min="0"
                            value={formData.averageManpower}
                            onChange={(e) => setFormData({ ...formData, averageManpower: e.target.value })}
                            placeholder="e.g., 179"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={updateMetrics.isPending}>
                        {updateMetrics.isPending ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Helper function to safely parse dates
  const safeParseDate = (value: any): Date | null => {
    if (!value) return null;
    if (value instanceof Date) return value;
    // Add 'T00:00:00' for date-only strings to avoid timezone issues
    const dateStr = typeof value === 'string' && !value.includes('T') ? value + 'T00:00:00' : value;
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
  };
  
  // Calculate metrics based on current data date
  const startDate = safeParseDate(metrics.startDate) || new Date();
  const originalFinish = safeParseDate(metrics.originalFinish) || new Date();
  
  const forecastedFinish = safeParseDate(metrics.forecastedFinish);
  const finishDate = forecastedFinish || originalFinish;
  
  const calculated = calculateMetrics(
    startDate,
    originalFinish,
    selectedDate || new Date(),
    Number(metrics.actualProgress),
    Number(metrics.plannedProgress),
    forecastedFinish
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900">
      <div className="container mx-auto py-1 px-4" id="dashboard-content">
        {/* Header */}
        <div className="mb-2">
          <div className="grid grid-cols-[1fr_auto] gap-4 items-start">
            {/* Left: Title and Subtitle */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-4">
                <div className="bg-primary/10 px-4 py-2 rounded-lg border border-primary/20">
                  <span className="text-primary font-semibold text-sm">KSABR</span>
                </div>
                <h1 className="text-xl font-bold text-white">Executive Dashboard</h1>
              </div>
              {/* Subtitle aligned with DATA DATE row */}
              <p className="text-muted-foreground text-sm">
                High-level KPIs (Contract • Schedule • Progress) — based on latest Data Date.
              </p>
            </div>
            
            {/* Right: Grid for CONTRACT NO, TODAY, DATA DATE, Update */}
            <div className="grid grid-cols-[auto_auto_auto] gap-4 items-start">
              {/* Column 1: CONTRACT NO. (top) and Date Navigation (bottom) */}
              <div className="flex flex-col gap-2">
                {/* Contract No */}
                <div className="flex items-center gap-1.5 bg-card/50 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border/50">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">CONTRACT NO.</span>
                  <span className="font-semibold text-white text-sm">{metrics.contractNo}</span>
                </div>

                {/* Date Navigation Controls */}
                <div className="flex items-center justify-center gap-3 bg-card/50 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border/50 h-[34px]">
                  {/* Previous Day (Left Arrow pointing outward) */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-accent/50"
                    onClick={() => {
                      if (selectedDate && metrics?.startDate) {
                        const prevDay = new Date(selectedDate);
                        prevDay.setDate(prevDay.getDate() - 1);
                        const minDate = new Date(metrics.startDate);
                        minDate.setHours(0, 0, 0, 0);
                        if (prevDay >= minDate) {
                          setSelectedDate(prevDay);
                        }
                      }
                    }}
                    disabled={!selectedDate || !metrics?.startDate || (() => {
                      if (!selectedDate || !metrics?.startDate) return true;
                      const prevDay = new Date(selectedDate);
                      prevDay.setDate(prevDay.getDate() - 1);
                      const minDate = new Date(metrics.startDate);
                      minDate.setHours(0, 0, 0, 0);
                      return prevDay < minDate;
                    })()}
                  >
                    <span className="text-base">←</span>
                  </Button>

                  {/* Latest Date (Circle) */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-accent/50 rounded-full"
                    onClick={() => {
                      if (latestDataDate) {
                        setSelectedDate(new Date(latestDataDate));
                      }
                    }}
                    disabled={!latestDataDate}
                  >
                    <span className="text-base">●</span>
                  </Button>

                  {/* Next Day (Right Arrow pointing outward) */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 hover:bg-accent/50"
                    onClick={() => {
                      if (selectedDate && latestDataDate) {
                        const nextDay = new Date(selectedDate);
                        nextDay.setDate(nextDay.getDate() + 1);
                        const maxDate = new Date(latestDataDate);
                        maxDate.setHours(23, 59, 59, 999);
                        if (nextDay <= maxDate) {
                          setSelectedDate(nextDay);
                        }
                      }
                    }}
                    disabled={!selectedDate || !latestDataDate || (() => {
                      if (!selectedDate || !latestDataDate) return true;
                      const nextDay = new Date(selectedDate);
                      nextDay.setDate(nextDay.getDate() + 1);
                      const maxDate = new Date(latestDataDate);
                      maxDate.setHours(23, 59, 59, 999);
                      return nextDay > maxDate;
                    })()}
                  >
                    <span className="text-base">→</span>
                  </Button>
                </div>
              </div>

              {/* Column 2: TODAY (top) and DATA DATE (bottom) */}
              <div className="flex flex-col gap-2">
                {/* Today's Date */}
                <div className="flex items-center gap-2 bg-card/50 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border/50">
                  <CalendarIconLucide className="h-4 w-4 text-green-400" />
                  <span className="text-sm text-muted-foreground">TODAY</span>
                  <span className="font-semibold text-green-400">
                    {format(new Date(), "dd-MMM-yyyy")}
                  </span>
                </div>
                
                {/* Data Date Picker with PDF Export */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 bg-card/50 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border/50">
                  <CalendarIconLucide className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">DATA DATE</span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        className={cn(
                          "font-semibold text-white hover:bg-accent/50 h-auto p-0",
                          !selectedDate && "text-muted-foreground"
                        )}
                      >
                        {selectedDate ? format(selectedDate, "dd-MMM-yyyy") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <CalendarIcon
                        mode="single"
                        selected={selectedDate || undefined}
                        onSelect={(date) => date && setSelectedDate(date)}
                        disabled={(date) => {
                          // Disable dates before project start date
                          if (metrics?.startDate) {
                            const minDate = new Date(metrics.startDate);
                            minDate.setHours(0, 0, 0, 0);
                            if (date < minDate) return true;
                          }
                          
                          // Disable dates after latest available data
                          if (latestDataDate) {
                            const maxDate = new Date(latestDataDate);
                            maxDate.setHours(23, 59, 59, 999);
                            return date > maxDate;
                          }
                          return false;
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                {/* PDF Export Button */}
                <button
                  onClick={exportToPDF}
                  className="h-[34px] w-[34px] flex items-center justify-center bg-card/50 backdrop-blur-sm rounded-lg border border-border/50 hover:bg-accent/50 transition-colors"
                  title="Export to PDF"
                >
                  <FileText className="h-4 w-4 text-red-500" />
                </button>
              </div>
              </div>

              {/* Update Dialog (opened via sidebar or programmatically) */}
              {user?.role === "admin" && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Update Dashboard Metrics</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Data Date Field */}
                    <div className="mb-4 p-4 bg-accent/50 rounded-lg border border-border">
                      <Label htmlFor="dataDate" className="text-base font-semibold">Data Date *</Label>
                      <Input
                        id="dataDate"
                        type="date"
                        value={formData.dataDate || ''}
                        onChange={(e) => handleDateChange(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        required
                      />
                      <p className="text-xs text-muted-foreground mt-1">Select any date to view/edit its data. Latest update: {latestDataDate ? new Date(latestDataDate).toLocaleDateString() : 'N/A'}.</p>
                    </div>

                    <div className="mb-4">
                      <Label htmlFor="forecastedFinish">Forecasted Finish Date</Label>
                      <Input
                        id="forecastedFinish"
                        type="date"
                        value={formData.forecastedFinish}
                        onChange={(e) => setFormData({ ...formData, forecastedFinish: e.target.value })}
                      />
                      <p className="text-xs text-muted-foreground mt-1">Enter the expected project completion date. Delay will be calculated automatically.</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="plannedProgress">Planned Progress (%)</Label>
                        <Input
                          id="plannedProgress"
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={formData.plannedProgress}
                          onChange={(e) => setFormData({ ...formData, plannedProgress: e.target.value })}
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="actualProgress">Actual Progress (%)</Label>
                        <Input
                          id="actualProgress"
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={formData.actualProgress}
                          onChange={(e) => setFormData({ ...formData, actualProgress: e.target.value })}
                          required
                        />
                      </div>
                    </div>



                    {/* Financial & KPI Fields */}
                    <div className="border-t border-border/50 pt-4 mt-4">
                      <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Financial & Performance Metrics</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="executedWorksValue">Executed Work Value (SAR)</Label>
                          <Input
                            id="executedWorksValue"
                            type="number"
                            step="0.01"
                            min="0"
                            value={formData.executedWorksValue}
                            onChange={(e) => setFormData({ ...formData, executedWorksValue: e.target.value })}
                            placeholder="e.g., 24244027"
                          />
                        </div>
                        <div>
                          <Label htmlFor="pqi">PQI - Project Quality Index (%)</Label>
                          <Input
                            id="pqi"
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={formData.pqi}
                            onChange={(e) => setFormData({ ...formData, pqi: e.target.value })}
                            placeholder="e.g., 96.7"
                          />
                        </div>
                      </div>
                    </div>

                    {/* HSE Fields */}
                    <div className="border-t border-border/50 pt-4 mt-4">
                      <h3 className="text-sm font-semibold mb-3 text-muted-foreground">HSE Metrics</h3>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label htmlFor="hsepi">HSEPI - HSE Performance Index (%)</Label>
                          <Input
                            id="hsepi"
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={formData.hsepi}
                            onChange={(e) => setFormData({ ...formData, hsepi: e.target.value })}
                            placeholder="e.g., 97.5"
                          />
                        </div>
                        <div>
                          <Label htmlFor="safeManHours">Safe Man Hours (ITD)</Label>
                          <Input
                            id="safeManHours"
                            type="number"
                            step="1"
                            min="0"
                            value={formData.safeManHours}
                            onChange={(e) => setFormData({ ...formData, safeManHours: e.target.value })}
                            placeholder="e.g., 268880"
                          />
                        </div>
                        <div>
                          <Label htmlFor="averageManpower">Average Manpower</Label>
                          <Input
                            id="averageManpower"
                            type="number"
                            step="1"
                            min="0"
                            value={formData.averageManpower}
                            onChange={(e) => setFormData({ ...formData, averageManpower: e.target.value })}
                            placeholder="e.g., 179"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={updateMetrics.isPending}>
                        {updateMetrics.isPending ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
            </div>
          </div>
        </div>

        {/* KPI Cards - Row 1: Duration, Time Analysis, Delay */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr_0.9fr] gap-2 mb-2">
          {/* Project Duration */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 gap-0 py-0">
            <CardHeader className="pb-1 pt-0 px-3">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                <CardTitle className="text-base">Project Duration</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-2">
              <div className="flex items-baseline gap-3 mb-2">
                <div className="text-xl font-bold text-white">{calculated.totalDuration}</div>
                <div className="text-lg font-semibold text-muted-foreground">/ 18</div>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>calendar days</span>
                <span className="text-muted-foreground/50">•</span>
                <span>months</span>
              </div>
              <div className="mt-4 space-y-1 text-xs text-muted-foreground">
                <div>Start: {format(startDate, "dd-MMM-yyyy")} • Original Finish: {format(originalFinish, "dd-MMM-yyyy")}</div>
              </div>
            </CardContent>
          </Card>

          {/* Merged Time Analysis Card */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 gap-0 py-0">
            <CardHeader className="pb-1 pt-0 px-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Time Analysis</CardTitle>
                <span className="text-xs text-primary bg-primary/10 px-2 py-1 rounded">Schedule</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-2">
              <div className="flex items-center gap-6">
                {/* Time Gauge (Circular) */}
                <div className="flex-shrink-0">
                  <div className="relative w-24 h-24">
                    <svg className="w-full h-full -rotate-90">
                      {/* Background circle - blue for remaining time */}
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="10"
                        className="text-blue-500"
                      />
                      {/* Progress circle - green for elapsed time */}
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="10"
                        strokeDasharray={`${(calculated.timePercent / 100) * 251.2} 251.2`}
                        className="text-green-500 transition-all"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="text-lg font-bold text-white">{calculated.timePercent.toFixed(1)}%</div>
                      <div className="text-[10px] text-muted-foreground">Elapsed</div>
                    </div>
                  </div>
                </div>

                {/* Time Metrics */}
                <div className="flex-1 space-y-4">
                  {/* Time Elapsed */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-green-500"></div>
                        <span className="text-xs text-muted-foreground">Time Elapsed</span>
                      </div>
                      <span className="text-base font-bold text-white">{calculated.timeElapsed} <span className="text-xs text-muted-foreground">days</span></span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-green-500 transition-all" 
                        style={{ width: `${Math.min(calculated.timePercent, 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Time Remaining */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-blue-400"></div>
                        <span className="text-xs text-muted-foreground">Time Remaining</span>
                      </div>
                      <span className="text-base font-bold text-white">{calculated.timeRemaining} <span className="text-xs text-muted-foreground">days</span></span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-400 transition-all" 
                        style={{ width: `${Math.min((calculated.timeRemaining / calculated.totalDuration) * 100, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Delay */}
          <Card className={`bg-gradient-to-br backdrop-blur-sm gap-0 py-0 ${
            calculated.delayDays < 0 
              ? 'from-red-950/50 to-red-900/30 border-red-800/50' 
              : calculated.delayDays === 0
              ? 'from-yellow-950/50 to-yellow-900/30 border-yellow-800/50'
              : 'from-green-950/50 to-green-900/30 border-green-800/50'
          }`}>
            <CardHeader className="pb-1 pt-0 px-3">
              <div className="flex items-center gap-2">
                <div className={`h-2 w-2 rounded-full ${
                  calculated.delayDays < 0 ? 'bg-red-500' : calculated.delayDays === 0 ? 'bg-yellow-500' : 'bg-green-500'
                }`}></div>
                <CardTitle className="text-base">{calculated.delayDays < 0 ? 'Delay' : calculated.delayDays === 0 ? 'On Schedule' : 'Ahead'}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-2">
              <div className="flex items-baseline gap-3 mb-1">
                <div className={`text-xl font-bold ${
                  calculated.delayDays < 0 ? 'text-red-400' : calculated.delayDays === 0 ? 'text-yellow-400' : 'text-green-400'
                }`}>{calculated.delayDays}</div>
                <div className={`text-lg font-semibold ${
                  calculated.delayDays < 0 ? 'text-red-400/70' : calculated.delayDays === 0 ? 'text-yellow-400/70' : 'text-green-400/70'
                }`}>/ {(calculated.delayDays / 30).toFixed(2)}</div>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                <span>calendar days</span>
                <span className="text-muted-foreground/50">•</span>
                <span>months</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">{calculated.delayDays < 0 ? 'Delay %:' : calculated.delayDays === 0 ? 'Schedule:' : 'Ahead %:'}</span>
                  <span className={`font-semibold text-sm ${
                    calculated.delayDays < 0 ? 'text-red-400' : calculated.delayDays === 0 ? 'text-yellow-400' : 'text-green-400'
                  }`}>{calculated.delayDays === 0 ? 'On Track' : `${calculated.delayPercent.toFixed(2)}%`}</span>
                </div>
                {forecastedFinish && (
                  <div className={`flex justify-between items-center pt-2 border-t ${
                    calculated.delayDays < 0 ? 'border-red-800/30' : calculated.delayDays === 0 ? 'border-yellow-800/30' : 'border-green-800/30'
                  }`}>
                    <span className="text-muted-foreground">Forecasted Finish:</span>
                    <span className="text-amber-400 font-medium">{format(forecastedFinish, "dd-MMM-yyyy")}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2: Financial (left) + Progress (center) + HSE (right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_0.8fr_0.8fr] gap-2 mb-2">
          {/* Financial Summary */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 h-full flex flex-col gap-0 py-0">
            <CardHeader className="pb-0 pt-0 px-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Financial Summary</CardTitle>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">SAR</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-0 pt-0">
              <div className="grid grid-cols-3 gap-2 mb-2">
                {/* Contract Value */}
                <div className="bg-gradient-to-br from-blue-950/50 to-blue-900/30 p-1 rounded-lg border border-blue-800/30">
                  <div className="text-[10px] text-muted-foreground mb-0.5">ORIGINAL CONTRACT VALUE</div>
                  <div className="text-sm font-bold text-white mb-0.5">
                    {Number(metrics.contractValue || 192504483).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-blue-400">SAR</div>
                </div>

                {/* Advance Payment (10%) */}
                <div className="bg-gradient-to-br from-cyan-950/50 to-cyan-900/30 p-1 rounded-lg border border-cyan-800/30">
                  <div className="text-[10px] text-muted-foreground mb-0.5">ADVANCE PAYMENT (10%)</div>
                  <div className="text-sm font-bold text-white mb-0.5">
                    {(Number(metrics.contractValue || 192504483) * 0.1).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-cyan-400">SAR</div>
                </div>

                {/* Approved Works Value */}
                <div className="bg-gradient-to-br from-green-950/50 to-green-900/30 p-1 rounded-lg border border-green-800/30">
                  <div className="text-[10px] text-muted-foreground mb-0.5">APPROVED WORKS VALUE</div>
                  <div className="text-sm font-bold text-white mb-0.5">
                    {Number(metrics.executedWorksValue || 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-green-400">SAR</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {/* Total Paid Amount */}
                <div className="bg-gradient-to-br from-indigo-950/50 to-indigo-900/30 p-1 rounded-lg border border-indigo-800/30">
                  <div className="text-[10px] text-muted-foreground mb-0.5">TOTAL PAID AMOUNT</div>
                  <div className="text-sm font-bold text-white mb-0.5">
                    {((Number(metrics.contractValue || 192504483) * 0.1) + Number(metrics.executedWorksValue || 0)).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-orange-400">Advance + Approved</div>
                </div>

                {/* Completion Percentage */}
                <div className="bg-gradient-to-br from-yellow-950/50 to-yellow-900/30 p-1 rounded-lg border border-yellow-800/30">
                  <div className="text-[10px] text-muted-foreground mb-0.5">COMPLETION PERCENTAGE</div>
                  <div className="text-sm font-bold text-white mb-0.5">
                    {((Number(metrics.executedWorksValue || 0) / Number(metrics.contractValue || 192504483)) * 100).toFixed(2)}%
                  </div>
                  <div className="text-[10px] text-yellow-400">Financial Progress</div>
                </div>

                {/* Remaining Value */}
                <div className="bg-gradient-to-br from-purple-950/50 to-purple-900/30 p-1 rounded-lg border border-purple-800/30">
                  <div className="text-[10px] text-muted-foreground mb-0.5">REMAINING VALUE</div>
                  <div className="text-sm font-bold text-white mb-0.5">
                    {(Number(metrics.contractValue || 192504483) - Number(metrics.executedWorksValue || 0)).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-purple-400">SAR</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cumulative Progress */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 h-full flex flex-col gap-0 py-0">
            <CardHeader className="pb-0 pt-0 px-3">
              <CardTitle className="text-base">Cumulative Progress</CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-0 pt-0 flex flex-col justify-end">
              <div className="flex items-end justify-center gap-3 py-1">
                {/* Planned */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-14 bg-muted rounded-t-lg relative overflow-hidden" style={{ height: '80px' }}>
                    <div 
                      className="absolute bottom-0 w-full bg-gradient-to-t from-blue-600 to-blue-400 transition-all"
                      style={{ height: `${Number(metrics.plannedProgress)}%` }}
                    ></div>
                  </div>
                  <div className="text-center">
                    <div className="text-base font-bold text-white">{Number(metrics.plannedProgress).toFixed(2)}%</div>
                    <div className="text-xs text-muted-foreground">Planned</div>
                  </div>
                </div>

                {/* Actual */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-14 bg-muted rounded-t-lg relative overflow-hidden" style={{ height: '80px' }}>
                    <div 
                      className="absolute bottom-0 w-full bg-gradient-to-t from-green-600 to-green-400 transition-all"
                      style={{ height: `${Number(metrics.actualProgress)}%` }}
                    ></div>
                  </div>
                  <div className="text-center">
                    <div className="text-base font-bold text-white">{Number(metrics.actualProgress).toFixed(2)}%</div>
                    <div className="text-xs text-muted-foreground">Actual</div>
                  </div>
                </div>

                {/* Variance */}
                <div className="flex flex-col items-center gap-2">
                  <div className="w-14 bg-muted rounded-t-lg relative overflow-hidden" style={{ height: '80px' }}>
                    <div 
                      className={`absolute bottom-0 w-full transition-all ${
                        calculated.variance >= 0 
                          ? 'bg-gradient-to-t from-green-600 to-green-400' 
                          : 'bg-gradient-to-t from-red-600 to-red-400'
                      }`}
                      style={{ height: `${Math.abs(calculated.variance)}%` }}
                    ></div>
                  </div>
                  <div className="text-center">
                    <div className={`text-lg font-bold ${calculated.variance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {calculated.variance >= 0 ? '+' : ''}{calculated.variance.toFixed(2)}%
                    </div>
                    <div className="text-xs text-muted-foreground">Variance</div>
                  </div>
                </div>
              </div>

            </CardContent>
          </Card>

          {/* HSE Metrics */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 h-full flex flex-col gap-0 py-0">
            <CardHeader className="pb-0 pt-0 px-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">HSE Metrics</CardTitle>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">ITD</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-0 pt-0 flex flex-col justify-end">
              <div className="grid grid-cols-2 gap-2">
                {/* Safe Man Hours */}
                <div className="bg-gradient-to-br from-emerald-950/50 to-emerald-900/30 p-2 rounded-lg border border-emerald-800/30">
                  <div className="flex flex-col items-center text-center gap-2">
                    <div className="bg-emerald-500/20 p-2 rounded-lg">
                      <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-white mb-1">
                        {Number(metrics.safeManHours || 0).toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">SAFE MAN HOURS</div>
                    </div>
                  </div>
                </div>

                {/* Average Manpower */}
                <div className="bg-gradient-to-br from-amber-950/50 to-amber-900/30 p-2 rounded-lg border border-amber-800/30">                <div className="flex flex-col items-center text-center gap-2">
                    <div className="bg-blue-500/20 p-2 rounded-lg">
                      <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-white mb-1">
                        {Number(metrics.averageManpower || 0).toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">AVERAGE MANPOWER</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance Indicators (KPIs) */}
        <div className="mb-1">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50 gap-0 py-0">
            <CardHeader className="pb-1 pt-0 px-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Performance Indicators</CardTitle>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">KPIs</span>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-2">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* SPI */}
                <GaugeChart
                  value={Number(metrics.actualProgress) / Number(metrics.plannedProgress)}
                  title="Schedule Performance Index"
                  subtitle="SPI = EV / PV"
                  ranges={[
                    { min: 0, max: 0.85, color: '#dc2626', label: 'Severely Delayed (<0.85)' },
                    { min: 0.85, max: 1.0, color: '#eab308', label: 'Delayed (0.85 to 0.99)' },
                    { min: 1.0, max: 1.5, color: '#22c55e', label: 'Ahead/On-time (>= 1.0)' }
                  ]}
                  showArrow={false}
                />

                {/* CPI - Only show when Actual Cost (Executed Works Value) > 0 */}
                {Number(metrics.executedWorksValue || 0) > 0 ? (
                  <GaugeChart
                    value={((Number(metrics.contractValue || 192504483) * Number(metrics.actualProgress) / 100) / Number(metrics.executedWorksValue))}
                    title="Cost Performance Index"
                    subtitle="CPI = EV / AC"
                    ranges={[
                      { min: 0, max: 0.85, color: '#dc2626', label: 'Over Budget (<0.85)' },
                      { min: 0.85, max: 1.0, color: '#eab308', label: 'At Risk (0.85 to 0.99)' },
                      { min: 1.0, max: 1.5, color: '#22c55e', label: 'Under Budget (>= 1.0)' }
                    ]}
                    showArrow={true}
                  />
                ) : (
                  <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium text-slate-400 flex items-center justify-between">
                        <span>Cost Performance Index</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8">
                        <p className="text-slate-500 text-sm">CPI = EV / AC</p>
                        <p className="text-slate-400 mt-2">N/A</p>
                        <p className="text-xs text-slate-500 mt-1">No certified amounts yet</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* PQI */}
                <GaugeChart
                  value={Number(metrics.pqi || 0) / 100}
                  title="Quality Index"
                  subtitle="Overall Score"
                  ranges={[
                    { min: 0, max: 0.6, color: '#dc2626', label: 'Poor: Less than 60%' },
                    { min: 0.6, max: 0.75, color: '#eab308', label: 'Average: 60% to 75%' },
                    { min: 0.75, max: 0.9, color: '#84cc16', label: 'Good: 75% to 90%' },
                    { min: 0.9, max: 1.0, color: '#22c55e', label: 'Excellent: 90% to 100%' }
                  ]}
                  showArrow={true}
                />

                {/* HSEPI */}
                <GaugeChart
                  value={Number(metrics.hsepi || 0) / 100}
                  title="HSE Index"
                  subtitle="Overall Score"
                  ranges={[
                    { min: 0, max: 0.6, color: '#dc2626', label: 'Poor: Less than 60%' },
                    { min: 0.6, max: 0.75, color: '#eab308', label: 'Average: 60% to 75%' },
                    { min: 0.75, max: 0.9, color: '#84cc16', label: 'Good: 75% to 90%' },
                    { min: 0.9, max: 1.0, color: '#22c55e', label: 'Excellent: 90% to 100%' }
                  ]}
                  showArrow={true}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer Info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground bg-card/30 backdrop-blur-sm px-3 py-1 rounded-lg border border-border/30">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <span className="text-amber-500">📋</span>
              <span className="font-medium">PMCM:</span>
              <span>{metrics.pmcm || 'IDS - Group (3) - Team (1)'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">👔</span>
              <span className="font-medium">PM:</span>
              <span>{metrics.pm || 'Mr. Claudiu Birta'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-500">👤</span>
              <span className="font-medium">Project Control Lead:</span>
              <span>{metrics.projectControlLead || 'Hassan Mohamed'}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-emerald-500">🏢</span>
            <span className="font-medium">Contractor:</span>
            <span>{metrics.contractor || 'SHADE CORPORATION Ltd'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
