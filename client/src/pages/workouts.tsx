import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import Header from "@/components/layout/header";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Dumbbell, Play, Check, Clock, Target, TrendingUp, Calendar, Users, Trophy, Activity } from "lucide-react";

// Remove hardcoded constants - now using dynamic user context from useAuth

interface Exercise {
  id?: string;
  name: string;
  sets: number;
  reps: string;
  weight?: number;
  duration?: string;
  muscleGroup: string;
  instructions?: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  equipment: string;
}

interface WorkoutDay {
  id?: string;
  day: string;
  restDay: boolean;
  exercises: Exercise[];
  completed?: boolean;
  completedAt?: string;
}

interface WorkoutLog {
  id: string;
  userId: string;
  exerciseId: string;
  exerciseName: string;
  sets: number;
  reps: number;
  weight?: number;
  duration?: string;
  loggedAt: string;
  guildId: string;
}

interface WorkoutStats {
  totalWorkouts: number;
  weeklyProgress: number;
  favoriteExercise: string;
  totalVolume: number;
  streakDays: number;
}

export default function Workouts() {
  const { userId, guildId, isAuthenticated, isLoading: authLoading } = useAuth();
  
  const [activeTab, setActiveTab] = useState("plan");
  const [selectedDay, setSelectedDay] = useState("monday");
  const [isExerciseDialogOpen, setIsExerciseDialogOpen] = useState(false);
  const [isCustomWorkoutOpen, setIsCustomWorkoutOpen] = useState(false);
  const [isLogWorkoutOpen, setIsLogWorkoutOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  
  const [workoutLogData, setWorkoutLogData] = useState({
    exerciseName: "",
    sets: "",
    reps: "",
    weight: "",
    duration: ""
  });

  const [customExercise, setCustomExercise] = useState({
    name: "",
    sets: "",
    reps: "",
    muscleGroup: "",
    equipment: "",
    difficulty: "beginner" as const,
    instructions: ""
  });

  const { toast } = useToast();

  // Fetch workout plan
  const { data: workoutPlan, isLoading: isLoadingPlan } = useQuery({
    queryKey: ["/api/users", userId, "workout-plan"],
    enabled: !!userId && isAuthenticated,
  });

  // Fetch workout stats
  const { data: workoutStats, isLoading: isLoadingStats } = useQuery({
    queryKey: ["/api/users", userId, "workout-stats"],
    enabled: !!userId && isAuthenticated,
  });

  // Fetch workout logs
  const { data: workoutLogs = [], isLoading: isLoadingLogs } = useQuery({
    queryKey: ["/api/users", userId, "workout-logs"],
    enabled: !!userId && isAuthenticated,
  });

  // Generate new workout plan mutation
  const generatePlanMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/users/${userId}/workout-plan/generate`, { guildId }),
    onSuccess: () => {
      toast({
        title: "Workout Plan Generated",
        description: "Your personalized workout plan has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "workout-plan"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate workout plan.",
        variant: "destructive",
      });
    },
  });

  // Log workout mutation
  const logWorkoutMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/users/${userId}/workout-logs`, data),
    onSuccess: () => {
      toast({
        title: "Workout Logged",
        description: "Your workout has been logged successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "workout-logs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "workout-stats"] });
      setIsLogWorkoutOpen(false);
      setWorkoutLogData({ exerciseName: "", sets: "", reps: "", weight: "", duration: "" });
    },
    onError: (error: Error) => {
      toast({
        title: "Log Failed",
        description: error.message || "Failed to log workout.",
        variant: "destructive",
      });
    },
  });

  // Mark day complete mutation
  const markDayCompleteMutation = useMutation({
    mutationFn: (day: string) => apiRequest("POST", `/api/users/${userId}/workout-plan/${day}/complete`, { guildId }),
    onSuccess: () => {
      toast({
        title: "Day Completed",
        description: "Great job! You've completed today's workout.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "workout-plan"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", userId, "workout-stats"] });
    },
  });

  const handleLogWorkout = () => {
    if (!workoutLogData.exerciseName || !workoutLogData.sets || !workoutLogData.reps) {
      toast({
        title: "Validation Error",
        description: "Exercise name, sets, and reps are required.",
        variant: "destructive",
      });
      return;
    }

    logWorkoutMutation.mutate({
      exerciseName: workoutLogData.exerciseName,
      sets: parseInt(workoutLogData.sets),
      reps: parseInt(workoutLogData.reps),
      weight: workoutLogData.weight ? parseFloat(workoutLogData.weight) : null,
      duration: workoutLogData.duration || null,
      guildId,
    });
  };

  const getMuscleGroupColor = (muscleGroup: string | undefined): string => {
    const colors: Record<string, string> = {
      chest: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
      back: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
      legs: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
      shoulders: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
      arms: "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400",
      abs: "bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400",
      cardio: "bg-pink-100 text-pink-800 dark:bg-pink-900/20 dark:text-pink-400",
      fullbody: "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400",
    };
    
    if (!muscleGroup || typeof muscleGroup !== 'string') {
      return colors.fullbody;
    }
    
    return colors[muscleGroup.toLowerCase()] || colors.fullbody;
  };

  const getDifficultyColor = (difficulty: string): string => {
    switch (difficulty) {
      case "beginner": return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
      case "intermediate": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
      case "advanced": return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
    }
  };

  const daysOfWeek = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  const currentWorkoutDay = workoutPlan?.plan?.find((day: WorkoutDay) => day.day === selectedDay);

  // Show loading or authentication error if needed
  if (authLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  if (!isAuthenticated || !userId || !guildId) {
    return <div className="flex items-center justify-center h-64">Please log in to access workout plans.</div>;
  }

  return (
    <>
      <Header 
        title="Workout Plans"
        description="Personalized workout plans and exercise tracking"
        botType="venoxgym"
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="plan" data-testid="tab-plan">
              <Calendar className="h-4 w-4 mr-2" />
              My Plan
            </TabsTrigger>
            <TabsTrigger value="exercises" data-testid="tab-exercises">
              <Dumbbell className="h-4 w-4 mr-2" />
              Exercises
            </TabsTrigger>
            <TabsTrigger value="progress" data-testid="tab-progress">
              <TrendingUp className="h-4 w-4 mr-2" />
              Progress
            </TabsTrigger>
            <TabsTrigger value="stats" data-testid="tab-stats">
              <Trophy className="h-4 w-4 mr-2" />
              Stats
            </TabsTrigger>
          </TabsList>

          {/* Workout Plan Tab */}
          <TabsContent value="plan" className="space-y-6">
            {isLoadingPlan ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : !workoutPlan?.plan ? (
              <Card data-testid="no-workout-plan">
                <CardContent className="p-8 text-center">
                  <Dumbbell className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Workout Plan Found</h3>
                  <p className="text-muted-foreground mb-6">
                    Generate a personalized workout plan based on your fitness profile.
                  </p>
                  <Button 
                    onClick={() => generatePlanMutation.mutate()}
                    disabled={generatePlanMutation.isPending}
                    size="lg"
                    data-testid="generate-plan-button"
                  >
                    {generatePlanMutation.isPending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Generating...
                      </>
                    ) : (
                      <>
                        <Target className="h-4 w-4 mr-2" />
                        Generate Workout Plan
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Weekly Overview */}
                <Card data-testid="weekly-overview">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Weekly Workout Plan</CardTitle>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setIsLogWorkoutOpen(true)}
                          data-testid="log-workout-button"
                        >
                          <Activity className="h-4 w-4 mr-2" />
                          Log Workout
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => generatePlanMutation.mutate()}
                          disabled={generatePlanMutation.isPending}
                          data-testid="regenerate-plan-button"
                        >
                          <Target className="h-4 w-4 mr-2" />
                          Regenerate
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-7 gap-2 mb-6">
                      {daysOfWeek.map((day) => {
                        const dayPlan = workoutPlan.plan.find((d: WorkoutDay) => d.day === day);
                        const isSelected = selectedDay === day;
                        const isCompleted = dayPlan?.completed;
                        const isRestDay = dayPlan?.restDay;
                        
                        return (
                          <button
                            key={day}
                            onClick={() => setSelectedDay(day)}
                            className={`p-3 rounded-lg text-center transition-colors ${
                              isSelected 
                                ? "bg-primary text-primary-foreground" 
                                : "bg-muted hover:bg-muted/80"
                            }`}
                            data-testid={`day-${day}`}
                          >
                            <div className="text-xs font-medium uppercase">
                              {day.slice(0, 3)}
                            </div>
                            <div className="mt-1">
                              {isRestDay ? (
                                <div className="text-xs text-muted-foreground">Rest</div>
                              ) : (
                                <div className="flex items-center justify-center">
                                  {isCompleted ? (
                                    <Check className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <div className="text-xs">
                                      {dayPlan?.exercises?.length || 0} ex
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Day Details */}
                    {currentWorkoutDay && (
                      <Card className="border-dashed" data-testid="day-details">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <CardTitle className="capitalize">
                              {selectedDay} Workout
                            </CardTitle>
                            {!currentWorkoutDay.restDay && !currentWorkoutDay.completed && (
                              <Button
                                size="sm"
                                onClick={() => markDayCompleteMutation.mutate(selectedDay)}
                                disabled={markDayCompleteMutation.isPending}
                                data-testid="mark-complete-button"
                              >
                                <Check className="h-4 w-4 mr-2" />
                                Mark Complete
                              </Button>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent>
                          {currentWorkoutDay.restDay ? (
                            <div className="text-center py-8 text-muted-foreground">
                              <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
                              <p className="text-lg font-medium">Rest Day</p>
                              <p className="text-sm">Take time to recover and prepare for tomorrow</p>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {currentWorkoutDay.exercises?.map((exercise: Exercise, index: number) => (
                                <div 
                                  key={index} 
                                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer"
                                  onClick={() => {
                                    setSelectedExercise(exercise);
                                    setIsExerciseDialogOpen(true);
                                  }}
                                  data-testid={`exercise-${index}`}
                                >
                                  <div className="flex-1">
                                    <h4 className="font-medium">{exercise.name}</h4>
                                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                                      <span>{exercise.sets} sets × {exercise.reps} reps</span>
                                      {exercise.weight && <span>{exercise.weight} lbs</span>}
                                      {exercise.duration && <span>{exercise.duration}</span>}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge className={getMuscleGroupColor(exercise.muscleGroup)}>
                                      {exercise.muscleGroup || 'General'}
                                    </Badge>
                                    <Badge className={getDifficultyColor(exercise.difficulty)}>
                                      {exercise.difficulty}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Exercise Library Tab */}
          <TabsContent value="exercises" className="space-y-6">
            <Card data-testid="exercise-library">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Exercise Library</CardTitle>
                  <Button 
                    onClick={() => setIsCustomWorkoutOpen(true)}
                    data-testid="add-exercise-button"
                  >
                    <Dumbbell className="h-4 w-4 mr-2" />
                    Add Custom Exercise
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <Dumbbell className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>Exercise library coming soon...</p>
                  <p className="text-sm mt-2">Browse exercises by muscle group and difficulty</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Progress Tab */}
          <TabsContent value="progress" className="space-y-6">
            <Card data-testid="workout-progress">
              <CardHeader>
                <CardTitle>Workout Progress</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingLogs ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : workoutLogs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Activity className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p>No workout logs yet</p>
                    <p className="text-sm mt-2">Start logging your workouts to see progress</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {workoutLogs.slice(0, 10).map((log: WorkoutLog) => (
                      <div 
                        key={log.id} 
                        className="flex items-center justify-between p-4 border rounded-lg"
                        data-testid={`workout-log-${log.id}`}
                      >
                        <div>
                          <h4 className="font-medium">{log.exerciseName}</h4>
                          <div className="text-sm text-muted-foreground">
                            {log.sets} sets × {log.reps} reps
                            {log.weight && ` @ ${log.weight} lbs`}
                            {log.duration && ` for ${log.duration}`}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {new Date(log.loggedAt).toLocaleDateString()}
                          </div>
                        </div>
                        <Activity className="h-5 w-5 text-muted-foreground" />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card data-testid="total-workouts">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-primary">
                    {workoutStats?.totalWorkouts || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Workouts</div>
                </CardContent>
              </Card>

              <Card data-testid="weekly-progress">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {workoutStats?.weeklyProgress || 0}%
                  </div>
                  <div className="text-sm text-muted-foreground">Weekly Progress</div>
                </CardContent>
              </Card>

              <Card data-testid="streak-days">
                <CardContent className="p-6 text-center">
                  <div className="text-3xl font-bold text-orange-600">
                    {workoutStats?.streakDays || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Day Streak</div>
                </CardContent>
              </Card>
            </div>

            {workoutStats?.favoriteExercise && (
              <Card data-testid="favorite-exercise">
                <CardHeader>
                  <CardTitle>Favorite Exercise</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-4">
                    <div className="text-xl font-semibold">{workoutStats.favoriteExercise}</div>
                    <div className="text-sm text-muted-foreground mt-1">Most frequently performed</div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Exercise Details Dialog */}
      <Dialog open={isExerciseDialogOpen} onOpenChange={setIsExerciseDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedExercise?.name}</DialogTitle>
            <DialogDescription>Exercise details and instructions</DialogDescription>
          </DialogHeader>
          
          {selectedExercise && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-muted-foreground">Sets</Label>
                  <p className="font-medium">{selectedExercise.sets}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Reps</Label>
                  <p className="font-medium">{selectedExercise.reps}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Muscle Group</Label>
                  <Badge className={getMuscleGroupColor(selectedExercise.muscleGroup)}>
                    {selectedExercise.muscleGroup}
                  </Badge>
                </div>
                <div>
                  <Label className="text-muted-foreground">Difficulty</Label>
                  <Badge className={getDifficultyColor(selectedExercise.difficulty)}>
                    {selectedExercise.difficulty}
                  </Badge>
                </div>
              </div>

              {selectedExercise.equipment && (
                <div>
                  <Label className="text-muted-foreground">Equipment</Label>
                  <p className="font-medium">{selectedExercise.equipment}</p>
                </div>
              )}

              {selectedExercise.instructions && (
                <div>
                  <Label className="text-muted-foreground">Instructions</Label>
                  <p className="text-sm leading-relaxed">{selectedExercise.instructions}</p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsExerciseDialogOpen(false)}
            >
              Close
            </Button>
            <Button 
              onClick={() => {
                setWorkoutLogData(prev => ({
                  ...prev,
                  exerciseName: selectedExercise?.name || ""
                }));
                setIsExerciseDialogOpen(false);
                setIsLogWorkoutOpen(true);
              }}
            >
              <Play className="h-4 w-4 mr-2" />
              Start Exercise
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Log Workout Dialog */}
      <Dialog open={isLogWorkoutOpen} onOpenChange={setIsLogWorkoutOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Workout</DialogTitle>
            <DialogDescription>Record your exercise performance</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="exercise-name">Exercise Name *</Label>
              <Input
                id="exercise-name"
                value={workoutLogData.exerciseName}
                onChange={(e) => setWorkoutLogData(prev => ({ ...prev, exerciseName: e.target.value }))}
                placeholder="Push-ups"
                data-testid="exercise-name-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sets">Sets *</Label>
                <Input
                  id="sets"
                  type="number"
                  value={workoutLogData.sets}
                  onChange={(e) => setWorkoutLogData(prev => ({ ...prev, sets: e.target.value }))}
                  placeholder="3"
                  data-testid="sets-input"
                />
              </div>
              <div>
                <Label htmlFor="reps">Reps *</Label>
                <Input
                  id="reps"
                  type="number"
                  value={workoutLogData.reps}
                  onChange={(e) => setWorkoutLogData(prev => ({ ...prev, reps: e.target.value }))}
                  placeholder="12"
                  data-testid="reps-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="weight">Weight (lbs)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.5"
                  value={workoutLogData.weight}
                  onChange={(e) => setWorkoutLogData(prev => ({ ...prev, weight: e.target.value }))}
                  placeholder="135"
                  data-testid="weight-input"
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration</Label>
                <Input
                  id="duration"
                  value={workoutLogData.duration}
                  onChange={(e) => setWorkoutLogData(prev => ({ ...prev, duration: e.target.value }))}
                  placeholder="30 min"
                  data-testid="duration-input"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsLogWorkoutOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleLogWorkout}
              disabled={logWorkoutMutation.isPending}
              data-testid="log-workout-submit"
            >
              {logWorkoutMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Logging...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Log Workout
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}