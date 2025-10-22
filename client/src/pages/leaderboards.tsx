import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useState } from "react";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const GUILD_ID = "demo-guild-123";

export default function Leaderboards() {
  const [botType, setBotType] = useState("venoxcp");
  const [period, setPeriod] = useState("current");
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [lastResetWinners, setLastResetWinners] = useState<any[]>([]);
  const { toast } = useToast();
  
  const currentDate = new Date();
  const currentMonth = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const currentYear = currentDate.getFullYear();
  
  let queryMonth = currentMonth;
  let queryYear = currentYear;
  
  if (period === "previous") {
    const previousDate = new Date(currentDate);
    previousDate.setMonth(previousDate.getMonth() - 1);
    queryMonth = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`;
    queryYear = previousDate.getFullYear();
  }

  const { data: leaderboard, isLoading } = useQuery({
    queryKey: ["/api/leaderboards", GUILD_ID, botType, queryMonth, queryYear],
    queryFn: () => fetch(`/api/leaderboards/${GUILD_ID}/${botType}?month=${queryMonth}&year=${queryYear}`).then(res => res.json()),
  });
  
  const { data: archivedWinners } = useQuery({
    queryKey: ["/api/leaderboards", GUILD_ID, botType, "archived", queryMonth, queryYear],
    queryFn: () => fetch(`/api/leaderboards/${GUILD_ID}/${botType}/archived?month=${queryMonth}&year=${queryYear}`).then(res => res.json()),
    enabled: period === "previous", // Only fetch archived data when viewing previous period
  });

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return "🥇";
      case 2: return "🥈";
      case 3: return "🥉";
      default: return `${rank}.`;
    }
  };

  const resetMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/leaderboards/${GUILD_ID}/${botType}/reset`);
    },
    onSuccess: (data: any) => {
      toast({
        title: "Leaderboard Reset",
        description: `${botType === 'venoxcp' ? 'Gaming' : 'Fitness'} leaderboard has been reset successfully!`,
      });
      
      // Store previous winners for announcement
      if (data.archivedWinners && data.archivedWinners.length > 0) {
        setLastResetWinners(data.archivedWinners);
      }
      
      // Refresh both leaderboard and archived data with exact query keys including period
      queryClient.invalidateQueries({ queryKey: ["/api/leaderboards", GUILD_ID, botType] });
      queryClient.invalidateQueries({ queryKey: ["/api/leaderboards", GUILD_ID, botType, "archived"] });
      setIsResetDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Reset Failed",
        description: "Failed to reset leaderboard. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Determine which data to display
  const displayData = period === "previous" ? archivedWinners : leaderboard;

  return (
    <>
      <Header 
        title="Leaderboards" 
        description="View gaming and fitness leaderboards with monthly rankings"
        botType={botType as 'venoxcp' | 'venoxgym'}
        actionButton={{
          label: "Reset Monthly",
          onClick: () => setIsResetDialogOpen(true),
          loading: false
        }}
      />

      <div className="container mx-auto px-6 py-8 space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-foreground mb-2">Bot Type</label>
                <Select value={botType} onValueChange={setBotType}>
                  <SelectTrigger data-testid="bot-type-selector">
                    <SelectValue placeholder="Select bot type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="venoxcp">VENOXCP - Gaming</SelectItem>
                    <SelectItem value="venoxgym">VENOXGYM - Fitness</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-foreground mb-2">Period</label>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger data-testid="period-selector">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="current">This Month</SelectItem>
                    <SelectItem value="previous">Last Month</SelectItem>
                    <SelectItem value="all">All Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Leaderboard */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center space-x-2">
                  <i className={`fas ${botType === 'venoxcp' ? 'fa-gamepad text-amber-500' : 'fa-dumbbell text-emerald-500'}`}></i>
                  <span>{botType === 'venoxcp' ? 'Gaming' : 'Fitness'} Leaderboard</span>
                </CardTitle>
                <p className="text-muted-foreground text-sm mt-1">
                  {period === 'current' ? 'This Month' : period === 'previous' ? 'Last Month' : 'All Time'} Rankings
                </p>
              </div>
              <Button variant="outline" size="sm" data-testid="export-leaderboard">
                <i className="fas fa-download mr-2"></i>
                Export
              </Button>
            </div>
          </CardHeader>
          
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : !displayData || displayData.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-leaderboard-data">
                <i className="fas fa-trophy text-4xl mb-4 opacity-50"></i>
                <p>No leaderboard data found</p>
                <p className="text-sm">Rankings will appear when members start competing</p>
              </div>
            ) : (
              <div className="space-y-3">
                {displayData.slice(0, 10).map((entry: any, index: number) => {
                  const rank = period === "previous" && entry.rank ? entry.rank : index + 1;
                  return (
                    <div key={entry.id} className="flex items-center space-x-4 p-4 border border-border rounded-lg hover:border-primary/50 transition-colors" data-testid={`leaderboard-entry-${rank}`}>
                      <div className="text-2xl font-bold w-12 text-center">
                        {getRankEmoji(rank)}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 ${botType === 'venoxcp' ? 'gaming-gradient' : 'fitness-gradient'} rounded-full flex items-center justify-center`}>
                            <span className="text-white font-bold text-sm">
                              {entry.user?.username?.slice(0, 2).toUpperCase() || 'UN'}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{entry.user?.username || 'Unknown User'}</p>
                            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                              <span>Points: {entry.points}</span>
                              <span>Wins: {entry.wins}</span>
                              <span>Losses: {entry.losses}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-2xl font-bold text-foreground">{entry.points}</div>
                        <div className="text-xs text-muted-foreground">points</div>
                      </div>
                      
                      {rank <= 3 && (
                        <Badge className={rank === 1 ? 'bg-yellow-500' : rank === 2 ? 'bg-gray-400' : 'bg-amber-600'}>
                          {rank === 1 ? 'Champion' : rank === 2 ? 'Runner-up' : '3rd Place'}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Monthly Winners Announcement */}
            {period === 'previous' && displayData && displayData.length >= 3 && (
              <Card className="mt-6 bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200" data-testid="previous-month-winners">
                <CardHeader>
                  <CardTitle className="text-center text-yellow-800">
                    🎉 Last Month's Winners 🎉
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    {displayData.slice(0, 3).map((winner: any, index: number) => (
                      <div key={winner.id} className="text-center" data-testid={`previous-winner-${index + 1}`}>
                        <div className="text-3xl mb-2">{getRankEmoji(index + 1)}</div>
                        <p className="font-medium text-yellow-800">{winner.user?.username}</p>
                        <p className="text-sm text-yellow-600">{winner.points} points</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {/* Reset Dialog */}
        <Dialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
          <DialogContent data-testid="reset-confirmation-dialog">
            <DialogHeader>
              <DialogTitle>Reset Monthly Leaderboard</DialogTitle>
              <DialogDescription>
                This will archive the current top 3 winners and reset all scores for the {botType === 'venoxcp' ? 'gaming' : 'fitness'} leaderboard. 
                This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setIsResetDialogOpen(false)}
                data-testid="cancel-reset-button"
              >
                Cancel
              </Button>
              <Button 
                onClick={() => resetMutation.mutate()}
                disabled={resetMutation.isPending}
                className="bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700"
                data-testid="confirm-reset-button"
              >
                {resetMutation.isPending ? "Resetting..." : "Reset Leaderboard"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}