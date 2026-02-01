import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

import { useIsMobile } from "@/hooks/useMobile";
import { LayoutDashboard, LogOut, PanelLeft, FileText, Calendar, AlertTriangle, TrendingUp, Settings as SettingsIcon, Users, Lock, ChevronRight } from "lucide-react";
import { CSSProperties, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { DashboardLayoutSkeleton } from './DashboardLayoutSkeleton';
import { Button } from "./ui/button";

const menuItems = [
  { icon: LayoutDashboard, label: "Overview", path: "/", section: "Project Executive Overview" },
  { icon: FileText, label: "Daily Reports", path: "/reporting/daily", section: "Reporting" },
  { icon: FileText, label: "Bidaily Reports", path: "/reporting/bidaily", section: "Reporting" },
  { icon: FileText, label: "Weekly Reports", path: "/reporting/weekly", section: "Reporting" },
  { icon: FileText, label: "Monthly Reports", path: "/reporting/monthly", section: "Reporting" },
  { icon: Calendar, label: "Reporting Calendar", path: "/reporting/calendar", section: "Reporting" },
  { icon: Calendar, label: "Weekly HSE Meeting", path: "/meetings/hse", section: "Meetings" },
  { icon: Calendar, label: "Weekly Quality Meeting", path: "/meetings/quality", section: "Meetings" },
  { icon: Calendar, label: "Weekly Traffic Meeting", path: "/meetings/traffic", section: "Meetings" },
  { icon: Calendar, label: "Weekly Interface Meeting", path: "/meetings/interface", section: "Meetings" },
  { icon: Calendar, label: "Weekly Engineering Meeting", path: "/meetings/engineering", section: "Meetings" },
  { icon: Calendar, label: "Weekly Material Procurement Meeting", path: "/meetings/procurement", section: "Meetings" },
  { icon: Calendar, label: "Weekly Construction Meeting", path: "/meetings/construction", section: "Meetings" },
  { icon: Calendar, label: "Weekly Progress Meeting", path: "/meetings/progress", section: "Meetings" },
  { icon: Calendar, label: "Weekly Progress Recovery Meeting", path: "/meetings/recovery", section: "Meetings" },
  { icon: Calendar, label: "Meetings Timeline", path: "/meetings/timeline", section: "Meetings" },
  { icon: AlertTriangle, label: "Issues Log", path: "/issues/log", section: "Issues" },
  { icon: AlertTriangle, label: "Issues Kanban", path: "/issues/kanban", section: "Issues" },
  { icon: TrendingUp, label: "Milestones Progress", path: "/progress/milestones", section: "Progress" },
  { icon: TrendingUp, label: "Progress Metrics", path: "/progress/metrics", section: "Progress" },
  { icon: SettingsIcon, label: "Project Budget Tracker", path: "/trackers/budget", section: "Project Trackers" },
  { icon: SettingsIcon, label: "Permits Tracker", path: "/trackers/permits", section: "Project Trackers" },
  { icon: SettingsIcon, label: "Traffic Diversion Tracker", path: "/trackers/traffic", section: "Project Trackers" },
  { icon: SettingsIcon, label: "Clashes/Interface Tracker", path: "/trackers/clashes", section: "Project Trackers" },
  { icon: SettingsIcon, label: "Engineering Tracker", path: "/trackers/engineering", section: "Project Trackers" },
  { icon: SettingsIcon, label: "Procurement Tracker", path: "/trackers/procurement", section: "Project Trackers" },
  { icon: SettingsIcon, label: "Update Dashboard", path: "/update-dashboard", section: "Settings", adminOnly: true },
  { icon: Users, label: "Registration Requests", path: "/registration-requests", section: "Settings", adminOnly: true },
  { icon: Users, label: "User Management", path: "/users", section: "Settings", adminOnly: true },
  { icon: Lock, label: "Change Password", path: "/change-password", section: "Settings" },
];

const SIDEBAR_WIDTH_KEY = "sidebar-width";
const DEFAULT_WIDTH = 280;
const MIN_WIDTH = 200;
const MAX_WIDTH = 480;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_WIDTH_KEY);
    return saved ? parseInt(saved, 10) : DEFAULT_WIDTH;
  });
  const { loading, user } = useAuth();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, sidebarWidth.toString());
  }, [sidebarWidth]);

  if (loading) {
    return <DashboardLayoutSkeleton />
  }

  if (!user) {
    // Redirect to login page
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    return <DashboardLayoutSkeleton />;
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": `${sidebarWidth}px`,
        } as CSSProperties
      }
    >
      <DashboardLayoutContent setSidebarWidth={setSidebarWidth}>
        {children}
      </DashboardLayoutContent>
    </SidebarProvider>
  );
}

type DashboardLayoutContentProps = {
  children: React.ReactNode;
  setSidebarWidth: (width: number) => void;
};

function DashboardLayoutContent({
  children,
  setSidebarWidth,
}: DashboardLayoutContentProps) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const activeMenuItem = menuItems.find(item => item.path === location);
  const isMobile = useIsMobile();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    // Auto-open the section containing the current page
    const currentSection = menuItems.find(item => item.path === location)?.section;
    return currentSection ? { [currentSection]: true } : {};
  });

  // Auto-open section when navigating to a page
  useEffect(() => {
    const currentSection = menuItems.find(item => item.path === location)?.section;
    if (currentSection) {
      setOpenSections(prev => ({ ...prev, [currentSection]: true }));
    }
  }, [location]);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const sectionIcons: Record<string, any> = {
    "Project Executive Overview": LayoutDashboard,
    "Reporting": FileText,
    "Meetings": Calendar,
    "Issues": AlertTriangle,
    "Progress": TrendingUp,
    "Project Trackers": SettingsIcon,
    "Settings": SettingsIcon,
  };

  useEffect(() => {
    if (isCollapsed) {
      setIsResizing(false);
    }
  }, [isCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;

      const sidebarLeft = sidebarRef.current?.getBoundingClientRect().left ?? 0;
      const newWidth = e.clientX - sidebarLeft;
      if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, setSidebarWidth]);

  return (
    <>
      <div className="relative" ref={sidebarRef}>
        <Sidebar
          collapsible="icon"
          className="border-r-0"
          disableTransition={isResizing}
        >
          <SidebarHeader className="h-16 justify-center">
            <div className="flex items-center gap-3 px-2 transition-all w-full">
              <button
                onClick={toggleSidebar}
                className="h-8 w-8 flex items-center justify-center hover:bg-accent rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                aria-label="Toggle navigation"
              >
                <PanelLeft className="h-4 w-4 text-muted-foreground" />
              </button>
              {!isCollapsed ? (
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold tracking-tight truncate">
                    Navigation
                  </span>
                </div>
              ) : null}
            </div>
          </SidebarHeader>

          <SidebarContent className="gap-0">
            <SidebarMenu className="px-2 py-1">
              {(() => {
                const sections = Array.from(new Set(menuItems.map(item => item.section)));
                return sections.map(section => {
                  const sectionItems = menuItems
                    .filter(item => item.section === section)
                    .filter(item => !(item as any).adminOnly || user?.role === "admin");
                  
                  if (sectionItems.length === 0) return null;
                  
                  const SectionIcon = sectionIcons[section] || LayoutDashboard;
                  const isOpen = openSections[section];
                  const hasActiveItem = sectionItems.some(item => item.path === location);
                  
                  return (
                    <Collapsible
                      key={section}
                      open={isOpen}
                      onOpenChange={() => toggleSection(section)}
                      className="mb-1"
                    >
                      <CollapsibleTrigger asChild>
                        <button
                          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-accent transition-colors text-sm font-medium ${
                            hasActiveItem ? "bg-accent text-accent-foreground" : "text-muted-foreground"
                          }`}
                        >
                          <SectionIcon className="h-4 w-4 shrink-0" />
                          {!isCollapsed && (
                            <>
                              <span className="flex-1 text-left truncate">{section}</span>
                              <ChevronRight
                                className={`h-4 w-4 shrink-0 transition-transform ${
                                  isOpen ? "rotate-90" : ""
                                }`}
                              />
                            </>
                          )}
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="mt-1">
                        {sectionItems.map(item => {
                          const isActive = location === item.path;
                          return (
                            <SidebarMenuItem key={item.path}>
                              <SidebarMenuButton
                                isActive={isActive}
                                onClick={() => setLocation(item.path)}
                                tooltip={item.label}
                                className={`h-9 transition-all font-normal text-sm ml-6`}
                              >
                                <item.icon
                                  className={`h-4 w-4 ${isActive ? "text-primary" : ""}`}
                                />
                                <span>{item.label}</span>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          );
                        })}
                      </CollapsibleContent>
                    </Collapsible>
                  );
                });
              })()}
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter className="p-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-accent/50 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Avatar className="h-9 w-9 border shrink-0">
                    <AvatarFallback className="text-xs font-medium">
                      {user?.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-sm font-medium truncate leading-none">
                      {user?.name || "-"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1.5">
                      {user?.email || "-"}
                    </p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={logout}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/20 transition-colors ${isCollapsed ? "hidden" : ""}`}
          onMouseDown={() => {
            if (isCollapsed) return;
            setIsResizing(true);
          }}
          style={{ zIndex: 50 }}
        />
      </div>

      <SidebarInset>
        {isMobile && (
          <div className="flex border-b h-14 items-center justify-between bg-background/95 px-2 backdrop-blur supports-[backdrop-filter]:backdrop-blur sticky top-0 z-40">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="h-9 w-9 rounded-lg bg-background" />
              <div className="flex items-center gap-3">
                <div className="flex flex-col gap-1">
                  <span className="tracking-tight text-foreground">
                    {activeMenuItem?.label ?? "Menu"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
        <main className="flex-1 p-4">{children}</main>
      </SidebarInset>
    </>
  );
}
