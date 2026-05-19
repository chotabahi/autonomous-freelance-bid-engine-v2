import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Briefcase, FileTerminal, LayoutDashboard, UserCircle, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Analyzer", href: "/submit", icon: FileTerminal },
    { name: "Outbox", href: "/outbox", icon: Briefcase },
    { name: "Audit Trail", href: "/logs", icon: Activity },
    { name: "Profile", href: "/profile", icon: UserCircle },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-background text-foreground md:flex-row font-sans selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-full md:w-64 flex flex-col border-r border-border/50 bg-sidebar/50 backdrop-blur">
        <div className="flex h-14 items-center border-b border-border/50 px-6">
          <div className="flex items-center gap-2 font-mono font-bold tracking-tight text-primary">
            <FileTerminal className="h-5 w-5" />
            <span>FBE_CTRL</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto py-4">
          <nav className="space-y-1 px-4">
            {navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.name} href={item.href}>
                  <div
                    data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                    className={cn(
                      "group flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2 text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    {item.name}
                    {isActive && (
                      <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="border-t border-border/50 p-4">
          <div className="flex items-center gap-3 rounded-sm bg-muted/50 p-3 text-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary/20 text-primary">
              MK
            </div>
            <div className="flex flex-col">
              <span className="font-semibold leading-none">System Active</span>
              <span className="text-xs text-muted-foreground font-mono">NODE_01_OK</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto p-6 md:p-10 max-w-6xl">
          {children}
        </div>
      </main>
    </div>
  );
}
