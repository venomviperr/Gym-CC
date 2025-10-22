interface StatsOverviewProps {
  stats?: {
    activeChallenges: number;
    totalMembers: number;
    completedToday: number;
    pointsAwarded: number;
  };
  loading?: boolean;
}

export default function StatsOverview({ stats, loading }: StatsOverviewProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="stats-loading">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-card rounded-lg border border-border p-6 animate-pulse">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-muted rounded-lg"></div>
              <div className="ml-4 flex-1">
                <div className="h-4 bg-muted rounded w-24 mb-2"></div>
                <div className="h-6 bg-muted rounded w-16"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const statCards = [
    {
      title: "Active Challenges",
      value: stats?.activeChallenges ?? 0,
      icon: "fas fa-fire",
      gradient: "fitness-gradient",
      testId: "stat-active-challenges"
    },
    {
      title: "Total Members",
      value: stats?.totalMembers ?? 0,
      icon: "fas fa-users",
      gradient: "bg-blue-500",
      testId: "stat-total-members"
    },
    {
      title: "Completed Today",
      value: stats?.completedToday ?? 0,
      icon: "fas fa-chart-line",
      gradient: "bg-purple-500",
      testId: "stat-completed-today"
    },
    {
      title: "Points Awarded",
      value: stats?.pointsAwarded ?? 0,
      icon: "fas fa-trophy",
      gradient: "gaming-gradient",
      testId: "stat-points-awarded"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {statCards.map((stat) => (
        <div 
          key={stat.title} 
          className="bg-card rounded-lg border border-border p-6"
          data-testid={stat.testId}
        >
          <div className="flex items-center">
            <div className={`${stat.gradient} p-3 rounded-lg`}>
              <i className={`${stat.icon} text-white text-xl`}></i>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </p>
              <p className="text-2xl font-bold text-foreground" data-testid={`${stat.testId}-value`}>
                {stat.value.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
