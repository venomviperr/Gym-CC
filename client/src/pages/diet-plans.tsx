import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Utensils, Target, TrendingUp, Apple } from "lucide-react";

interface Meal {
  type: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface DayMeals {
  day: string;
  dayName: string;
  meals: Meal[];
}

interface MacroStats {
  protein: number;
  carbs: number;
  fat: number;
  calories: number;
}

interface DietPlan {
  plan: {
    dailyCalories: number;
    macros: MacroStats;
    meals: DayMeals[];
    tips: string[];
  };
  userStats: {
    goal: string;
    activityLevel: string;
    currentWeight: number;
  };
}

export default function DietPlans() {
  const { userId, guildId, isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedDay, setSelectedDay] = useState("monday");
  
  const { data: dietPlan, isLoading, error } = useQuery({
    queryKey: ["/api/users", userId, "diet-plan"],
    enabled: !!userId && isAuthenticated,
  });

  const mealPlan = dietPlan?.plan?.meals || [];
  const selectedDayMeals = mealPlan.find((day: any) => day.day === selectedDay);
  const dailyCalories = dietPlan?.plan?.dailyCalories || 0;
  const macros = dietPlan?.plan?.macros;
  const tips = dietPlan?.plan?.tips || [];

  // Show loading or authentication error if needed
  if (authLoading) {
    return <div className="flex items-center justify-center h-64">Loading...</div>;
  }

  if (!isAuthenticated || !userId || !guildId) {
    return <div className="flex items-center justify-center h-64">Please log in to access diet plans.</div>;
  }

  if (isLoading) {
    return (
      <>
        <Header 
          title="Diet Plans"
          description="Personalized nutrition recommendations for members"
          botType="venoxgym"
        />
        
        <div className="p-6 space-y-6 h-full overflow-y-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-96" />
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header 
          title="Diet Plans"
          description="Personalized nutrition recommendations for members"
          botType="venoxgym"
        />
        
        <div className="p-6">
          <Alert>
            <AlertDescription>
              {error instanceof Error ? error.message : "Failed to load diet plan"}
            </AlertDescription>
          </Alert>
        </div>
      </>
    );
  }

  const getDayTotals = (meals: Meal[]) => {
    return meals.reduce((totals, meal) => ({
      calories: totals.calories + meal.calories,
      protein: totals.protein + meal.protein,
      carbs: totals.carbs + meal.carbs,
      fat: totals.fat + meal.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const dayTotals = selectedDayMeals ? getDayTotals(selectedDayMeals.meals) : null;

  return (
    <>
      <Header 
        title="Diet Plans"
        description="Personalized nutrition recommendations for members"
        botType="venoxgym"
      />
      
      <div className="p-6 space-y-6 h-full overflow-y-auto">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <Card data-testid="card-daily-calories">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Target className="h-6 w-6 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-daily-calories">
                    {dailyCalories}
                  </p>
                  <p className="text-sm text-muted-foreground">Daily Calories</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-protein-target">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-6 w-6 text-red-500" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-protein-grams">
                    {macros?.protein}g
                  </p>
                  <p className="text-sm text-muted-foreground">Protein</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-carbs-target">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Apple className="h-6 w-6 text-green-500" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-carbs-grams">
                    {macros?.carbs}g
                  </p>
                  <p className="text-sm text-muted-foreground">Carbs</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-fat-target">
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <Utensils className="h-6 w-6 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold" data-testid="text-fat-grams">
                    {macros?.fat}g
                  </p>
                  <p className="text-sm text-muted-foreground">Fat</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* User Goals Info */}
        <Card data-testid="card-user-goals">
          <CardHeader>
            <CardTitle>Your Nutrition Goals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" data-testid="badge-goal">
                Goal: {dietPlan?.userStats?.goal?.replace('-', ' ')}
              </Badge>
              <Badge variant="outline" data-testid="badge-activity">
                Activity: {dietPlan?.userStats?.activityLevel?.replace('-', ' ')}
              </Badge>
              <Badge variant="outline" data-testid="badge-weight">
                Weight: {dietPlan?.userStats?.currentWeight} lbs
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Meal Plan */}
        <Card data-testid="card-meal-plan">
          <CardHeader>
            <CardTitle>Weekly Meal Plan</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedDay} onValueChange={setSelectedDay}>
              <TabsList className="grid grid-cols-7 w-full mb-6" data-testid="tabs-days">
                {mealPlan.map((dayPlan: any) => (
                  <TabsTrigger 
                    key={dayPlan.day} 
                    value={dayPlan.day}
                    data-testid={`tab-${dayPlan.day}`}
                    className="text-xs"
                  >
                    {dayPlan.dayName.slice(0, 3)}
                  </TabsTrigger>
                ))}
              </TabsList>

              {mealPlan.map((dayPlan: any) => (
                <TabsContent key={dayPlan.day} value={dayPlan.day} className="space-y-4" data-testid={`content-${dayPlan.day}`}>
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold" data-testid={`title-${dayPlan.day}`}>
                      {dayPlan.dayName} Meals
                    </h3>
                    {dayTotals && (
                      <Badge variant="secondary" data-testid={`badge-day-calories-${dayPlan.day}`}>
                        {dayTotals.calories} calories
                      </Badge>
                    )}
                  </div>

                  {/* Daily Macro Progress */}
                  {dayTotals && macros && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Protein</span>
                          <span className="text-sm">{dayTotals.protein}g / {macros.protein}g</span>
                        </div>
                        <Progress 
                          value={(dayTotals.protein / macros.protein) * 100} 
                          className="h-2"
                          data-testid={`progress-protein-${dayPlan.day}`}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Carbs</span>
                          <span className="text-sm">{dayTotals.carbs}g / {macros.carbs}g</span>
                        </div>
                        <Progress 
                          value={(dayTotals.carbs / macros.carbs) * 100} 
                          className="h-2"
                          data-testid={`progress-carbs-${dayPlan.day}`}
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Fat</span>
                          <span className="text-sm">{dayTotals.fat}g / {macros.fat}g</span>
                        </div>
                        <Progress 
                          value={(dayTotals.fat / macros.fat) * 100} 
                          className="h-2"
                          data-testid={`progress-fat-${dayPlan.day}`}
                        />
                      </div>
                    </div>
                  )}

                  {/* Meals Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {dayPlan.meals.map((meal: any, index: number) => (
                      <Card key={index} className="h-full" data-testid={`card-meal-${meal.type.toLowerCase()}-${dayPlan.day}`}>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-semibold text-center">
                            {meal.type}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="text-center space-y-3">
                            <h4 className="font-medium text-sm" data-testid={`text-meal-name-${meal.type.toLowerCase()}-${dayPlan.day}`}>
                              {meal.name}
                            </h4>
                            <Badge variant="outline" className="w-full justify-center">
                              {meal.calories} cal
                            </Badge>
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div className="text-center">
                                <div className="font-semibold text-red-600" data-testid={`text-protein-${meal.type.toLowerCase()}-${dayPlan.day}`}>
                                  {meal.protein}g
                                </div>
                                <div className="text-muted-foreground">Protein</div>
                              </div>
                              <div className="text-center">
                                <div className="font-semibold text-green-600" data-testid={`text-carbs-${meal.type.toLowerCase()}-${dayPlan.day}`}>
                                  {meal.carbs}g
                                </div>
                                <div className="text-muted-foreground">Carbs</div>
                              </div>
                              <div className="text-center">
                                <div className="font-semibold text-yellow-600" data-testid={`text-fat-${meal.type.toLowerCase()}-${dayPlan.day}`}>
                                  {meal.fat}g
                                </div>
                                <div className="text-muted-foreground">Fat</div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Diet Tips */}
        {tips.length > 0 && (
          <Card data-testid="card-diet-tips">
            <CardHeader>
              <CardTitle>Nutrition Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {tips.map((tip: any, index: number) => (
                  <li key={index} className="flex items-start space-x-2" data-testid={`tip-${index}`}>
                    <span className="text-green-500 text-lg leading-none">•</span>
                    <span className="text-sm">{tip}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}