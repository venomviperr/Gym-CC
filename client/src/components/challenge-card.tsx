import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChallengeCardProps {
  challenge: {
    id: string;
    title: string;
    type: string;
    status: string;
    duration: number;
    challenger: { username: string };
    challenged: { username: string };
    winner?: { username: string };
    evidenceUrl?: string;
    createdAt: string;
    completedAt?: string;
  };
  guildId: string;
  showActions?: boolean;
  className?: string;
}

export default function ChallengeCard({ challenge, guildId, showActions = false, className }: ChallengeCardProps) {
  const { toast } = useToast();

  const acceptChallengeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/challenges/${challenge.id}/accept`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Challenge accepted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/challenges", guildId] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to accept challenge",
        variant: "destructive",
      });
    },
  });

  const rejectChallengeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/challenges/${challenge.id}/reject`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Challenge rejected successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/challenges", guildId] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reject challenge",
        variant: "destructive",
      });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400";
      case "accepted": return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "in-progress": return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400";
      case "completed": return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "cancelled": return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending": return "Pending Response";
      case "accepted": return "Accepted";
      case "in-progress": return "In Progress";
      case "completed": return "Completed";
      case "cancelled": return "Cancelled";
      default: return status;
    }
  };

  const getTimeRemaining = () => {
    if (challenge.status === "completed") return "Completed";
    if (challenge.status === "cancelled") return "Cancelled";
    
    const createdDate = new Date(challenge.createdAt);
    const endDate = new Date(createdDate.getTime() + challenge.duration * 24 * 60 * 60 * 1000);
    const now = new Date();
    const timeLeft = endDate.getTime() - now.getTime();
    
    if (timeLeft <= 0) return "Expired";
    
    const daysLeft = Math.ceil(timeLeft / (24 * 60 * 60 * 1000));
    return `${daysLeft} days left`;
  };

  const getInitials = (username: string) => {
    return username.slice(0, 2).toUpperCase();
  };

  const handleAccept = () => {
    acceptChallengeMutation.mutate();
  };

  const handleReject = () => {
    rejectChallengeMutation.mutate();
  };

  const handleViewEvidence = () => {
    if (challenge.evidenceUrl) {
      window.open(challenge.evidenceUrl, '_blank');
    }
  };

  return (
    <div 
      className={cn(
        "border border-border rounded-lg p-4 hover:border-primary/50 transition-colors",
        className
      )}
      data-testid={`challenge-card-${challenge.id}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">
                {getInitials(challenge.challenger.username)}
              </span>
            </div>
            <div>
              <p className="font-medium text-foreground" data-testid="challenge-title">
                {challenge.title}
              </p>
              <p className="text-sm text-muted-foreground">
                <span data-testid="challenger-name">@{challenge.challenger.username}</span> challenged{" "}
                <span data-testid="challenged-name">@{challenge.challenged.username}</span>
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <span>
              <i className="fas fa-calendar mr-1"></i>
              <span data-testid="challenge-duration">{challenge.duration} days</span>
            </span>
            <span>
              <i className="fas fa-clock mr-1"></i>
              <span data-testid="time-remaining">{getTimeRemaining()}</span>
            </span>
            <Badge 
              className={`text-xs font-medium ${getStatusColor(challenge.status)}`}
              data-testid="challenge-status"
            >
              {getStatusLabel(challenge.status)}
            </Badge>
          </div>

          {challenge.winner && (
            <div className="mt-2 flex items-center text-sm">
              <i className="fas fa-trophy text-yellow-500 mr-1"></i>
              <span className="text-muted-foreground">
                Winner: <span className="font-medium text-foreground" data-testid="winner-name">
                  @{challenge.winner.username}
                </span>
              </span>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {challenge.status === "pending" && showActions && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAccept}
                disabled={acceptChallengeMutation.isPending || rejectChallengeMutation.isPending}
                className="text-emerald-600 hover:text-emerald-700 disabled:opacity-50"
                data-testid="accept-challenge"
              >
                {acceptChallengeMutation.isPending ? (
                  <i className="fas fa-spinner fa-spin"></i>
                ) : (
                  <i className="fas fa-check"></i>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleReject}
                disabled={acceptChallengeMutation.isPending || rejectChallengeMutation.isPending}
                className="text-red-600 hover:text-red-700 disabled:opacity-50"
                data-testid="reject-challenge"
              >
                {rejectChallengeMutation.isPending ? (
                  <i className="fas fa-spinner fa-spin"></i>
                ) : (
                  <i className="fas fa-times"></i>
                )}
              </Button>
            </>
          )}
          
          {challenge.evidenceUrl && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleViewEvidence}
              className="text-primary hover:text-primary/80"
              data-testid="view-evidence"
            >
              <i className="fas fa-image"></i>
            </Button>
          )}
          
          {showActions && (
            <Button
              variant="outline"
              size="sm"
              data-testid="challenge-menu"
            >
              <i className="fas fa-ellipsis-v"></i>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
