import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  title: string;
  description?: string;
  botType?: "venoxgym" | "venoxcp";
  actionButton?: {
    label: string;
    onClick: () => void;
    icon?: string;
    loading?: boolean;
  };
}

export default function Header({ title, description, botType, actionButton }: HeaderProps) {
  const getBotStatus = () => {
    // In a real app, this would come from bot status API
    return { online: true, color: botType === "venoxgym" ? "bg-emerald-500" : "bg-amber-500" };
  };

  const status = getBotStatus();

  return (
    <header className="bg-card border-b border-border px-6 py-4" data-testid="page-header">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground" data-testid="page-title">{title}</h2>
          {description && (
            <p className="text-muted-foreground" data-testid="page-description">{description}</p>
          )}
        </div>
        <div className="flex items-center space-x-4">
          {botType && (
            <div className="flex items-center space-x-2" data-testid="bot-status">
              <div className={`w-2 h-2 ${status.color} rounded-full`}></div>
              <span className="text-sm text-muted-foreground">
                {botType === "venoxgym" ? "VENOXGYM" : "VENOXCP"} {status.online ? "Online" : "Offline"}
              </span>
            </div>
          )}
          {actionButton && (
            <Button 
              onClick={actionButton.onClick}
              disabled={actionButton.loading}
              data-testid="header-action-button"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {actionButton.loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"></div>
              ) : actionButton.icon ? (
                <i className={`${actionButton.icon} mr-2`}></i>
              ) : null}
              {actionButton.label}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
