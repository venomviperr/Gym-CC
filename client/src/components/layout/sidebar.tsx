import { Link, useLocation } from "wouter";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [activeBot, setActiveBot] = useState("venoxgym");

  const isActive = (path: string) => location === path;

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-64 bg-card shadow-lg border-r border-border">
        <div className="p-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <i className="fas fa-robot text-primary-foreground text-xl"></i>
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">VenoxBots</h1>
              <p className="text-sm text-muted-foreground">Dashboard</p>
            </div>
          </div>
        </div>
        
        {/* Bot Selector */}
        <div className="px-6 pb-6">
          <div className="bg-muted rounded-lg p-3">
            <label className="text-sm font-medium text-muted-foreground block mb-2">Active Bot</label>
            <select 
              className="w-full bg-card border border-border rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-ring focus:border-transparent"
              value={activeBot}
              onChange={(e) => setActiveBot(e.target.value)}
              data-testid="bot-selector"
            >
              <option value="venoxgym">VENOXGYM BOT</option>
              <option value="venoxcp">VENOXCP BOT</option>
            </select>
          </div>
        </div>

        {/* Navigation */}
        <nav className="px-4 space-y-1">
          <div className="pb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3">VENOXGYM BOT</p>
          </div>
          
          <Link href="/challenges" data-testid="nav-challenges">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/challenges") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-dumbbell text-emerald-500 mr-3"></i>
              Challenges
            </a>
          </Link>
          
          <Link href="/stats" data-testid="nav-stats">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/stats") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-chart-line text-emerald-500 mr-3"></i>
              Stats & Progress
            </a>
          </Link>
          
          <Link href="/workouts" data-testid="nav-workouts">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/workouts") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-running text-emerald-500 mr-3"></i>
              Workouts
            </a>
          </Link>
          
          <Link href="/diet-plans" data-testid="nav-diet-plans">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/diet-plans") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-apple-alt text-emerald-500 mr-3"></i>
              Diet Plans
            </a>
          </Link>

          <div className="pt-6 pb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3">VENOXCP BOT</p>
          </div>
          
          <Link href="/match-organizer" data-testid="nav-match-organizer">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/match-organizer") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-gamepad text-amber-500 mr-3"></i>
              Match Organizer
            </a>
          </Link>
          
          <Link href="/leaderboards" data-testid="nav-leaderboards">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/leaderboards") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-trophy text-amber-500 mr-3"></i>
              Leaderboards
            </a>
          </Link>
          
          <Link href="/member-ids" data-testid="nav-member-ids">
            <a className={cn(
              "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
              isActive("/member-ids") 
                ? "bg-accent text-accent-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            )}>
              <i className="fas fa-id-card text-amber-500 mr-3"></i>
              Member IDs
            </a>
          </Link>

          <div className="pt-6">
            <Link href="/settings" data-testid="nav-settings">
              <a className={cn(
                "group flex items-center px-3 py-2 text-sm font-medium rounded-md",
                isActive("/settings") 
                  ? "bg-accent text-accent-foreground" 
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}>
                <i className="fas fa-cog text-gray-400 mr-3"></i>
                Settings
              </a>
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
