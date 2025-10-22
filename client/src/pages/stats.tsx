import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, AreaChart, Area } from "recharts";
import { TrendingUp, Target, Activity, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const GUILD_ID = "demo-guild-123";
const USER_ID = "demo-user-1"; // Demo user for testing

interface UserStats {
  id?: string;
  userId: string;
  gender: string;
  age?: number;
  currentWeight?: number;
  targetWeight?: number;
  height?: number;
  activityLevel?: string;
  goal?: string;
  guildId: string;
}

interface WeightLog {
  id: string;
  userId: string;
  weight: number;
  loggedAt: string;
  guildId: string;
}

export default function Stats() {
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [isWeightLogDialogOpen, setIsWeightLogDialogOpen] = useState(false);
  const [profileData, setProfileData] = useState({
    gender: "",
    age: "",
    currentWeight: "",
    targetWeight: "",
    height: "",
    activityLevel: "",
    goal: ""
  });

  // Pre-populate form when editing existing stats
  const openProfileDialog = () => {
    if (stats) {
      setProfileData({
        gender: stats.gender || "",
        age: stats.age ? stats.age.toString() : "",
        currentWeight: stats.currentWeight ? stats.currentWeight.toString() : "",
        targetWeight: stats.targetWeight ? stats.targetWeight.toString() : "",
        height: stats.height ? stats.height.toString() : "",
        activityLevel: stats.activityLevel || "",
        goal: stats.goal || ""
      });
    } else {
      setProfileData({
        gender: "",
        age: "",
        currentWeight: "",
        targetWeight: "",
        height: "",
        activityLevel: "",
        goal: ""
      });
    }
    setIsProfileDialogOpen(true);
  };
  const [weightLogData, setWeightLogData] = useState({
    weight: ""
  });

  const { toast } = useToast();

  const { data: statsData, isLoading } = useQuery({
    queryKey: ["/api/users", USER_ID, "stats"],
  });

  const createOrUpdateStatsMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/users/${USER_ID}/stats`, data),
    onSuccess: () => {
      toast({
        title: "Profile Updated",
        description: "Your fitness profile has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users", USER_ID, "stats"] });
      setIsProfileDialogOpen(false);
      setProfileData({ gender: "", age: "", currentWeight: "", targetWeight: "", height: "", activityLevel: "", goal: "" });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createWeightLogMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/users/${USER_ID}/weight-log`, data),
    onSuccess: () => {
      toast({
        title: "Weight Logged",
        description: "Your weight has been logged successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users", USER_ID, "stats"] });
      setIsWeightLogDialogOpen(false);
      setWeightLogData({ weight: "" });
    },
    onError: (error: Error) => {
      toast({
        title: "Log Failed",
        description: error.message || "Failed to log weight. Please try again.",
        variant: "destructive",
      });
    },
  });

  const stats: UserStats | null = (statsData as any)?.stats || null;
  const weightLogs: WeightLog[] = (statsData as any)?.weightLogs || [];

  const calculateBMI = (weightPounds: number, heightInches: number): number => {
    // BMI = (weight in pounds / (height in inches)^2) * 703
    return (weightPounds / (heightInches * heightInches)) * 703;
  };

  const getBMICategory = (bmi: number): string => {
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal weight";
    if (bmi < 30) return "Overweight";
    return "Obese";
  };

  const getBMIColor = (bmi: number): string => {
    if (bmi < 18.5) return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
    if (bmi < 25) return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
    if (bmi < 30) return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
    return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
  };

  // Advanced Analytics Functions
  const calculateBodyFat = (gender: string, age: number, bmi: number): number => {
    // Using the Deurenberg formula for body fat estimation
    if (gender === "male") {
      return (1.20 * bmi) + (0.23 * age) - 16.2;
    } else {
      return (1.20 * bmi) + (0.23 * age) - 5.4;
    }
  };

  const calculateLeanBodyMass = (weight: number, bodyFatPercentage: number): number => {
    return weight * (1 - bodyFatPercentage / 100);
  };

  const getBodyFatCategory = (bodyFatPercentage: number, gender: string): string => {
    if (gender === "male") {
      if (bodyFatPercentage < 6) return "Essential Fat";
      if (bodyFatPercentage < 14) return "Athletes";
      if (bodyFatPercentage < 18) return "Fitness";
      if (bodyFatPercentage < 25) return "Average";
      return "Obese";
    } else {
      if (bodyFatPercentage < 14) return "Essential Fat";
      if (bodyFatPercentage < 21) return "Athletes";
      if (bodyFatPercentage < 25) return "Fitness";
      if (bodyFatPercentage < 32) return "Average";
      return "Obese";
    }
  };

  const getBodyFatColor = (bodyFatPercentage: number, gender: string): string => {
    const category = getBodyFatCategory(bodyFatPercentage, gender);
    switch (category) {
      case "Essential Fat":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
      case "Athletes":
        return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "Fitness":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400";
      case "Average":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      default:
        return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
    }
  };

  const calculateGoalProgress = (current: number, target: number, start: number): number => {
    if (target === start) return 100;
    const progress = ((current - start) / (target - start)) * 100;
    return Math.min(100, Math.max(0, progress));
  };

  const estimateTimeToGoal = (currentWeight: number, targetWeight: number, weightLogs: WeightLog[]): string => {
    if (weightLogs.length < 2) return "Need more data";
    
    // Sort logs chronologically (oldest first) since storage returns them in descending order
    const sortedLogs = [...weightLogs].sort((a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime());
    
    // Calculate average weekly weight change from last 4 weeks
    const recentLogs = sortedLogs.slice(-8); // Last 8 entries for 4 weeks
    if (recentLogs.length < 2) return "Need more data";
    
    const oldestLog = recentLogs[0];
    const newestLog = recentLogs[recentLogs.length - 1];
    const daysDiff = Math.abs(new Date(newestLog.loggedAt).getTime() - new Date(oldestLog.loggedAt).getTime()) / (1000 * 3600 * 24);
    const weeklyChange = ((newestLog.weight - oldestLog.weight) / daysDiff) * 7;
    
    if (Math.abs(weeklyChange) < 0.1) return "Maintaining current weight";
    
    const weightToLose = Math.abs(currentWeight - targetWeight);
    const weeksToGoal = weightToLose / Math.abs(weeklyChange);
    
    if (weeksToGoal < 1) return "Less than a week";
    if (weeksToGoal < 4) return `${Math.ceil(weeksToGoal)} weeks`;
    if (weeksToGoal < 52) return `${Math.ceil(weeksToGoal / 4.33)} months`;
    return `${Math.ceil(weeksToGoal / 52)} years`;
  };

  const handleProfileSubmit = () => {
    if (!profileData.gender) {
      toast({
        title: "Validation Error",
        description: "Gender is required.",
        variant: "destructive",
      });
      return;
    }

    if (!profileData.age || parseInt(profileData.age) < 13 || parseInt(profileData.age) > 120) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid age between 13 and 120.",
        variant: "destructive",
      });
      return;
    }

    // Preserve existing values if form fields are empty
    const submitData = {
      gender: profileData.gender,
      age: parseInt(profileData.age),
      currentWeight: profileData.currentWeight 
        ? parseFloat(profileData.currentWeight) 
        : (stats?.currentWeight || null),
      targetWeight: profileData.targetWeight 
        ? parseFloat(profileData.targetWeight) 
        : (stats?.targetWeight || null),
      height: profileData.height 
        ? parseFloat(profileData.height) 
        : (stats?.height || null),
      activityLevel: profileData.activityLevel || (stats?.activityLevel || null),
      goal: profileData.goal || (stats?.goal || null),
      guildId: GUILD_ID,
    };

    createOrUpdateStatsMutation.mutate(submitData);
  };

  const handleWeightLogSubmit = () => {
    if (!weightLogData.weight) {
      toast({
        title: "Validation Error",
        description: "Weight is required.",
        variant: "destructive",
      });
      return;
    }

    createWeightLogMutation.mutate({
      weight: parseFloat(weightLogData.weight),
      guildId: GUILD_ID,
    });
  };

  const currentBMI = stats?.currentWeight && stats?.height 
    ? calculateBMI(stats.currentWeight, stats.height) 
    : null;

  // Advanced Analytics Calculations (with fallback for missing age)
  const currentBodyFat = stats?.gender && stats?.currentWeight && stats?.height && currentBMI ? 
    calculateBodyFat(stats.gender, stats?.age || 30, currentBMI) : null; // Use age 30 as fallback for legacy data

  const leanBodyMass = stats?.currentWeight && currentBodyFat ? 
    calculateLeanBodyMass(stats.currentWeight, currentBodyFat) : null;

  const goalProgress = stats?.currentWeight && stats?.targetWeight && weightLogs.length > 0 ? 
    calculateGoalProgress(stats.currentWeight, stats.targetWeight, 
      [...weightLogs].sort((a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime())[0]?.weight || stats.currentWeight) : null;

  const timeToGoal = stats?.currentWeight && stats?.targetWeight && weightLogs.length > 1 ? 
    estimateTimeToGoal(stats.currentWeight, stats.targetWeight, weightLogs) : null;

  // Prepare chart data for weight progress (sort chronologically)
  const weightChartData = [...weightLogs]
    .sort((a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime())
    .slice(-10) // Last 10 entries
    .map((log, index) => ({
      date: new Date(log.loggedAt).toLocaleDateString(),
      weight: log.weight,
      bmi: stats?.height ? calculateBMI(log.weight, stats.height) : null,
      index: index
    }));

  // Chart configuration
  const chartConfig = {
    weight: {
      label: "Weight (lbs)",
      color: "hsl(var(--chart-1))",
    },
    bmi: {
      label: "BMI",
      color: "hsl(var(--chart-2))",
    },
  };

  return (
    <>
      <Header 
        title="Stats & Progress"
        description="View member fitness statistics and progress tracking"
        botType="venoxgym"
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            {/* User Profile Overview */}
            <Card data-testid="user-profile">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Fitness Profile</CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={openProfileDialog}
                    data-testid="edit-profile-button"
                  >
                    <i className="fas fa-edit mr-2"></i>
                    Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {stats ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">Gender</Label>
                      <p className="font-medium capitalize" data-testid="user-gender">{stats.gender}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Age</Label>
                      <p className="font-medium" data-testid="user-age">{stats.age || "Not set"}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Current Weight</Label>
                      <p className="font-medium" data-testid="current-weight">
                        {stats.currentWeight ? `${stats.currentWeight} lbs` : "Not set"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Target Weight</Label>
                      <p className="font-medium" data-testid="target-weight">
                        {stats.targetWeight ? `${stats.targetWeight} lbs` : "Not set"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Height</Label>
                      <p className="font-medium" data-testid="user-height">
                        {stats.height ? `${Math.floor(stats.height / 12)}'${stats.height % 12}"` : "Not set"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Activity Level</Label>
                      <p className="font-medium capitalize" data-testid="activity-level">
                        {stats.activityLevel || "Not set"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Goal</Label>
                      <p className="font-medium capitalize" data-testid="user-goal">
                        {stats.goal || "Not set"}
                      </p>
                    </div>
                    {currentBMI && (
                      <>
                        <div>
                          <Label className="text-sm text-muted-foreground">BMI</Label>
                          <p className="font-medium" data-testid="user-bmi">{currentBMI.toFixed(1)}</p>
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">BMI Category</Label>
                          <Badge className={getBMIColor(currentBMI)} data-testid="bmi-category">
                            {getBMICategory(currentBMI)}
                          </Badge>
                        </div>
                      </>
                    )}
                    {currentBodyFat && (
                      <>
                        <div>
                          <Label className="text-sm text-muted-foreground">Body Fat</Label>
                          <p className="font-medium" data-testid="body-fat">{currentBodyFat.toFixed(1)}%</p>
                        </div>
                        <div>
                          <Label className="text-sm text-muted-foreground">Body Fat Category</Label>
                          <Badge className={getBodyFatColor(currentBodyFat, stats.gender)} data-testid="body-fat-category">
                            {getBodyFatCategory(currentBodyFat, stats.gender)}
                          </Badge>
                        </div>
                      </>
                    )}
                    {leanBodyMass && (
                      <div>
                        <Label className="text-sm text-muted-foreground">Lean Body Mass</Label>
                        <p className="font-medium" data-testid="lean-body-mass">{leanBodyMass.toFixed(1)} lbs</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground" data-testid="no-profile">
                    <i className="fas fa-user-plus text-4xl mb-4 opacity-50"></i>
                    <p>Set up your fitness profile to get started</p>
                    <Button 
                      className="mt-4" 
                      onClick={openProfileDialog}
                      data-testid="create-profile-button"
                    >
                      <i className="fas fa-plus mr-2"></i>
                      Create Profile
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Weight Tracking */}
            <Card data-testid="weight-tracking">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Weight Tracking</CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setIsWeightLogDialogOpen(true)}
                    data-testid="add-weight-button"
                  >
                    <i className="fas fa-plus mr-2"></i>
                    Log Weight
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {weightLogs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground" data-testid="no-weight-logs">
                    <i className="fas fa-weight text-4xl mb-4 opacity-50"></i>
                    <p>No weight logs yet</p>
                    <p className="text-sm mt-2">Start tracking your weight progress</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[...weightLogs].sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()).slice(0, 5).map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg" data-testid={`weight-log-${log.id}`}>
                        <div>
                          <p className="font-medium">{log.weight} lbs</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(log.loggedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <i className="fas fa-weight text-muted-foreground"></i>
                      </div>
                    ))}
                    {weightLogs.length > 5 && (
                      <p className="text-sm text-muted-foreground text-center">
                        ... and {weightLogs.length - 5} more entries
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Goal Progress Analytics */}
            {stats?.targetWeight && stats?.currentWeight && goalProgress !== null && (
              <Card data-testid="goal-progress">
                <CardHeader>
                  <div className="flex items-center space-x-2">
                    <Target className="h-5 w-5 text-primary" />
                    <CardTitle>Goal Progress</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">Weight Goal Progress</span>
                        <span className="text-sm text-muted-foreground">
                          {goalProgress.toFixed(1)}%
                        </span>
                      </div>
                      <Progress value={goalProgress} className="h-3" data-testid="goal-progress-bar" />
                      <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                        <span>Start: {[...weightLogs].sort((a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime())[0]?.weight || stats.currentWeight} lbs</span>
                        <span>Target: {stats.targetWeight} lbs</span>
                      </div>
                    </div>
                    
                    {timeToGoal && (
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <div className="flex items-center space-x-2 mb-2">
                          <TrendingUp className="h-4 w-4 text-primary" />
                          <span className="font-medium">Time to Goal</span>
                        </div>
                        <p className="text-lg font-semibold" data-testid="time-to-goal">{timeToGoal}</p>
                        <p className="text-sm text-muted-foreground">Based on current progress trend</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-primary">{stats.currentWeight}</p>
                        <p className="text-sm text-muted-foreground">Current Weight</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">
                          {Math.abs(stats.currentWeight - stats.targetWeight).toFixed(1)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {stats.currentWeight > stats.targetWeight ? "To Lose" : "To Gain"}
                        </p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-600">{stats.targetWeight}</p>
                        <p className="text-sm text-muted-foreground">Target Weight</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Weight Progress Chart */}
            {weightChartData.length > 1 && (
              <Card data-testid="weight-progress-chart">
                <CardHeader>
                  <div className="flex items-center space-x-2">
                    <Activity className="h-5 w-5 text-primary" />
                    <CardTitle>Weight Progress Chart</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={weightChartData}>
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 12 }}
                          interval="preserveStartEnd"
                        />
                        <YAxis 
                          domain={['dataMin - 5', 'dataMax + 5']}
                          tick={{ fontSize: 12 }}
                        />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Line 
                          type="monotone" 
                          dataKey="weight" 
                          stroke="hsl(var(--chart-1))" 
                          strokeWidth={3}
                          dot={{ fill: "hsl(var(--chart-1))", strokeWidth: 2, r: 4 }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            )}

            {/* Advanced Analytics Dashboard */}
            {currentBMI && currentBodyFat && (
              <Card data-testid="advanced-analytics">
                <CardHeader>
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-primary" />
                    <CardTitle>Advanced Analytics</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <div className="text-2xl font-bold text-primary">{currentBMI.toFixed(1)}</div>
                      <div className="text-sm text-muted-foreground">Body Mass Index</div>
                      <div className="mt-2">
                        <Badge className={getBMIColor(currentBMI)}>
                          {getBMICategory(currentBMI)}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">{currentBodyFat.toFixed(1)}%</div>
                      <div className="text-sm text-muted-foreground">Body Fat</div>
                      <div className="mt-2">
                        <Badge className={getBodyFatColor(currentBodyFat, stats?.gender || "male")}>
                          {getBodyFatCategory(currentBodyFat, stats?.gender || "male")}
                        </Badge>
                      </div>
                    </div>
                    
                    {leanBodyMass && (
                      <div className="text-center p-4 bg-muted/50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{leanBodyMass.toFixed(1)}</div>
                        <div className="text-sm text-muted-foreground">Lean Body Mass (lbs)</div>
                      </div>
                    )}
                    
                    <div className="text-center p-4 bg-muted/50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {stats?.activityLevel ? stats.activityLevel.charAt(0).toUpperCase() + stats.activityLevel.slice(1) : "N/A"}
                      </div>
                      <div className="text-sm text-muted-foreground">Activity Level</div>
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                      <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">Health Insights</h4>
                      <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                        {currentBMI < 18.5 && <li>• Consider gaining weight through a healthy diet and strength training</li>}
                        {currentBMI >= 18.5 && currentBMI < 25 && <li>• Great job! Your BMI is in the healthy range</li>}
                        {currentBMI >= 25 && currentBMI < 30 && <li>• Focus on gradual weight loss through diet and exercise</li>}
                        {currentBMI >= 30 && <li>• Consider consulting a healthcare provider for weight management</li>}
                        {currentBodyFat < 10 && stats?.gender === "male" && <li>• Very low body fat - ensure adequate nutrition</li>}
                        {currentBodyFat < 16 && stats?.gender === "female" && <li>• Very low body fat - ensure adequate nutrition</li>}
                        {stats?.gender && getBodyFatCategory(currentBodyFat, stats.gender) === "Athletes" && <li>• Excellent body composition for athletic performance</li>}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      {/* Profile Update Dialog */}
      <Dialog open={isProfileDialogOpen} onOpenChange={setIsProfileDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Fitness Profile</DialogTitle>
            <DialogDescription>
              Set up your fitness profile for personalized recommendations.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="profile-gender">Gender *</Label>
              <Select 
                value={profileData.gender} 
                onValueChange={(value) => setProfileData(prev => ({ ...prev, gender: value }))}
              >
                <SelectTrigger data-testid="gender-select">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="profile-age">Age *</Label>
              <Input
                id="profile-age"
                type="number"
                min="13"
                max="120"
                value={profileData.age}
                onChange={(e) => setProfileData(prev => ({ ...prev, age: e.target.value }))}
                placeholder="25"
                data-testid="age-input"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="current-weight">Current Weight (lbs)</Label>
                <Input
                  id="current-weight"
                  type="number"
                  value={profileData.currentWeight}
                  onChange={(e) => setProfileData(prev => ({ ...prev, currentWeight: e.target.value }))}
                  placeholder="150"
                  data-testid="current-weight-input"
                />
              </div>
              <div>
                <Label htmlFor="target-weight">Target Weight (lbs)</Label>
                <Input
                  id="target-weight"
                  type="number"
                  value={profileData.targetWeight}
                  onChange={(e) => setProfileData(prev => ({ ...prev, targetWeight: e.target.value }))}
                  placeholder="140"
                  data-testid="target-weight-input"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="height">Height (inches)</Label>
              <Input
                id="height"
                type="number"
                value={profileData.height}
                onChange={(e) => setProfileData(prev => ({ ...prev, height: e.target.value }))}
                placeholder="68"
                data-testid="height-input"
              />
            </div>
            
            <div>
              <Label htmlFor="activity-level">Activity Level</Label>
              <Select 
                value={profileData.activityLevel} 
                onValueChange={(value) => setProfileData(prev => ({ ...prev, activityLevel: value }))}
              >
                <SelectTrigger data-testid="activity-level-select">
                  <SelectValue placeholder="Select activity level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sedentary">Sedentary</SelectItem>
                  <SelectItem value="lightly-active">Lightly Active</SelectItem>
                  <SelectItem value="moderately-active">Moderately Active</SelectItem>
                  <SelectItem value="very-active">Very Active</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="goal">Fitness Goal</Label>
              <Select 
                value={profileData.goal} 
                onValueChange={(value) => setProfileData(prev => ({ ...prev, goal: value }))}
              >
                <SelectTrigger data-testid="goal-select">
                  <SelectValue placeholder="Select fitness goal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weight-loss">Weight Loss</SelectItem>
                  <SelectItem value="weight-gain">Weight Gain</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="bulking">Bulking</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsProfileDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleProfileSubmit} 
              disabled={createOrUpdateStatsMutation.isPending}
              data-testid="save-profile-button"
            >
              {createOrUpdateStatsMutation.isPending ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Saving...
                </>
              ) : (
                <>
                  <i className="fas fa-save mr-2"></i>
                  Save Profile
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Weight Log Dialog */}
      <Dialog open={isWeightLogDialogOpen} onOpenChange={setIsWeightLogDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Log Weight</DialogTitle>
            <DialogDescription>
              Record your current weight for progress tracking.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="weight-log">Weight (lbs) *</Label>
              <Input
                id="weight-log"
                type="number"
                value={weightLogData.weight}
                onChange={(e) => setWeightLogData(prev => ({ ...prev, weight: e.target.value }))}
                placeholder="150"
                data-testid="weight-log-input"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsWeightLogDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleWeightLogSubmit} 
              disabled={createWeightLogMutation.isPending}
              data-testid="save-weight-button"
            >
              {createWeightLogMutation.isPending ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-2"></i>
                  Logging...
                </>
              ) : (
                <>
                  <i className="fas fa-save mr-2"></i>
                  Log Weight
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
