import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import DailyReports from "./pages/reports/DailyReports";
import BidailyReports from "./pages/reports/BidailyReports";
import WeeklyReports from "./pages/reports/WeeklyReports";
import MonthlyReports from "./pages/reports/MonthlyReports";
import ReportingCalendar from "./pages/reports/ReportingCalendar";
import MeetingType from "./pages/meetings/MeetingType";
import MeetingsTimeline from "./pages/meetings/MeetingsTimeline";
import IssuesLog from "./pages/issues/IssuesLog";
import IssuesKanban from "./pages/issues/IssuesKanban";
import MilestonesProgress from "./pages/progress/MilestonesProgress";
import ProgressMetrics from "./pages/progress/ProgressMetrics";
import TrackerType from "./pages/trackers/TrackerType";
import Login from "./pages/Login";
import RequestAccess from "./pages/RequestAccess";
import RegistrationRequests from "./pages/RegistrationRequests";
import UserManagement from "./pages/UserManagement";
import ChangePassword from "./pages/ChangePassword";
import UpdateDashboard from "./pages/UpdateDashboard";

function Router() {
  return (
    <Switch>
      {/* Login Route (no layout) */}
      <Route path={"/login"} component={Login} />
      
      {/* Request Access Route (no layout) */}
      <Route path={"/request-access"} component={RequestAccess} />

      {/* Registration Requests Route */}
      <Route path={"/registration-requests"}>
        <DashboardLayout>
          <RegistrationRequests />
        </DashboardLayout>
      </Route>

      {/* User Management Route */}
      <Route path={"/users"}>
        <DashboardLayout>
          <UserManagement />
        </DashboardLayout>
      </Route>

      {/* Change Password Route */}
      <Route path={"/change-password"}>
        <DashboardLayout>
          <ChangePassword />
        </DashboardLayout>
      </Route>

      {/* Update Dashboard Route */}
      <Route path={"/update-dashboard"}>
        <DashboardLayout>
          <UpdateDashboard />
        </DashboardLayout>
      </Route>

      <Route path={"/"}>
        <DashboardLayout>
          <Home />
        </DashboardLayout>
      </Route>

      {/* Reporting Routes */}
      <Route path={"/reporting/daily"}>
        <DashboardLayout>
          <DailyReports />
        </DashboardLayout>
      </Route>
      <Route path={"/reporting/bidaily"}>
        <DashboardLayout>
          <BidailyReports />
        </DashboardLayout>
      </Route>
      <Route path={"/reporting/weekly"}>
        <DashboardLayout>
          <WeeklyReports />
        </DashboardLayout>
      </Route>
      <Route path={"/reporting/monthly"}>
        <DashboardLayout>
          <MonthlyReports />
        </DashboardLayout>
      </Route>
      <Route path={"/reporting/calendar"}>
        <DashboardLayout>
          <ReportingCalendar />
        </DashboardLayout>
      </Route>

      {/* Meetings Routes */}
      <Route path={"/meetings/:type"}>
        {(params) => (
          <DashboardLayout>
            <MeetingType meetingType={params.type} />
          </DashboardLayout>
        )}
      </Route>
      <Route path={"/meetings/timeline"}>
        <DashboardLayout>
          <MeetingsTimeline />
        </DashboardLayout>
      </Route>

      {/* Issues Routes */}
      <Route path={"/issues/log"}>
        <DashboardLayout>
          <IssuesLog />
        </DashboardLayout>
      </Route>
      <Route path={"/issues/kanban"}>
        <DashboardLayout>
          <IssuesKanban />
        </DashboardLayout>
      </Route>

      {/* Progress Routes */}
      <Route path={"/progress/milestones"}>
        <DashboardLayout>
          <MilestonesProgress />
        </DashboardLayout>
      </Route>
      <Route path={"/progress/metrics"}>
        <DashboardLayout>
          <ProgressMetrics />
        </DashboardLayout>
      </Route>

      {/* Project Trackers Routes */}
      <Route path={"/trackers/:type"}>
        {(params) => (
          <DashboardLayout>
            <TrackerType trackerType={params.type} />
          </DashboardLayout>
        )}
      </Route>

      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
