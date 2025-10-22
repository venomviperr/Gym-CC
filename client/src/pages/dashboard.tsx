import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import StatsOverview from "@/components/stats-overview";
import ChallengeCard from "@/components/challenge-card";
import BotConfiguration from "@/components/bot-configuration";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Mock guild ID for demo purposes
const GUILD_ID = "demo-guild-123";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats", GUILD_ID],
  });

  const { data: challenges, isLoading: challengesLoading } = useQuery({
    queryKey: ["/api/challenges", GUILD_ID],
  });

  const activeChallenges = (challenges as any[])?.filter((c: any) => 
    c.status === 'pending' || c.status === 'in-progress'
  ) || [];

  return (
    <>
      <Header 
        title="Dashboard Overview"
        description="Monitor your Discord bots and member activity"
        botType="venoxgym"
        actionButton={{
          label: "New Challenge",
          onClick: () => window.location.href = "/challenges",
          icon: "fas fa-plus"
        }}
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {/* Stats Overview */}
        <StatsOverview 
          stats={stats as any} 
          loading={statsLoading}
          data-testid="dashboard-stats"
        />

        {/* Active Challenges */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Active Challenges</CardTitle>
                  <div className="flex items-center space-x-2">
                    <button className="text-muted-foreground hover:text-foreground p-2" data-testid="filter-challenges">
                      <i className="fas fa-filter"></i>
                    </button>
                    <button className="text-muted-foreground hover:text-foreground p-2" data-testid="search-challenges">
                      <i className="fas fa-search"></i>
                    </button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {challengesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : activeChallenges.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground" data-testid="no-challenges">
                    <i className="fas fa-dumbbell text-4xl mb-4 opacity-50"></i>
                    <p>No active challenges found</p>
                    <p className="text-sm">Create a challenge to get started</p>
                  </div>
                ) : (
                  activeChallenges.map((challenge: any) => (
                    <ChallengeCard 
                      key={challenge.id} 
                      challenge={challenge}
                      data-testid={`challenge-${challenge.id}`}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <div className="space-y-6">
            <Card data-testid="recent-activity">
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center py-8 text-muted-foreground">
                  <i className="fas fa-clock text-4xl mb-4 opacity-50"></i>
                  <p>No recent activity</p>
                  <p className="text-sm">Activity will appear here when members interact with the bots</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Bot Configuration */}
        <BotConfiguration data-testid="bot-configuration" />
      </div>
    </>
  );
}
