import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { botManager } from "./bots";
import { z } from "zod";
import multer from "multer";
import path from "path";
import { insertBotConfigSchema, insertMatchSchema, insertMemberIdSchema } from "@shared/schema";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|mp4|mov|avi/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed'));
    }
  }
});

// Helper function to generate personalized workout plans
function generateDietPlan(userStats: any) {
  // Calculate BMR (Basal Metabolic Rate) using Mifflin-St Jeor equation
  let bmr = null;
  let dailyCalories = null;
  
  if (userStats.height && userStats.currentWeight && userStats.gender && 
      userStats.height > 0 && userStats.currentWeight > 0) {
    const heightInCm = userStats.height * 2.54;
    const weightInKg = userStats.currentWeight * 0.453592;
    
    // Calculate BMR based on gender using Mifflin-St Jeor equation
    if (!userStats.age || userStats.age <= 0) {
      throw new Error("Age is required for accurate BMR calculation");
    }
    
    if (userStats.gender === 'male') {
      bmr = 10 * weightInKg + 6.25 * heightInCm - 5 * userStats.age + 5;
    } else {
      bmr = 10 * weightInKg + 6.25 * heightInCm - 5 * userStats.age - 161;
    }
    
    // Apply activity level multiplier
    const activityMultipliers = {
      'sedentary': 1.2,
      'lightly-active': 1.375,
      'moderately-active': 1.55,
      'very-active': 1.725,
      'extremely-active': 1.9
    };
    
    const multiplier = activityMultipliers[userStats.activityLevel as keyof typeof activityMultipliers] || 1.55;
    dailyCalories = Math.round(bmr * multiplier);
    
    // Adjust calories based on goal
    if (userStats.goal === 'weight-loss') {
      dailyCalories -= 500; // 500 calorie deficit for 1lb/week loss
    } else if (userStats.goal === 'bulking' || userStats.goal === 'weight-gain') {
      dailyCalories += 500; // 500 calorie surplus for weight gain
    }
    // Maintenance and strength goals keep calculated calories
  } else {
    // Fallback calorie estimates when data is missing
    const fallbackCalories = {
      'weight-loss': 1800,
      'maintenance': 2200,
      'bulking': 2800,
      'weight-gain': 2800,
      'strength': 2400
    };
    dailyCalories = fallbackCalories[userStats.goal as keyof typeof fallbackCalories] || 2200;
  }
  
  // Calculate macros based on goal
  const macroPlans = {
    'weight-loss': { protein: 0.35, carbs: 0.30, fat: 0.35 }, // Higher protein
    'bulking': { protein: 0.25, carbs: 0.45, fat: 0.30 }, // Higher carbs
    'weight-gain': { protein: 0.25, carbs: 0.45, fat: 0.30 },
    'strength': { protein: 0.30, carbs: 0.40, fat: 0.30 }, // Balanced with higher protein
    'maintenance': { protein: 0.25, carbs: 0.45, fat: 0.30 } // Balanced
  };
  
  const macros = macroPlans[userStats.goal as keyof typeof macroPlans] || macroPlans.maintenance;
  const dailyMacros = {
    protein: Math.round((dailyCalories * macros.protein) / 4), // 4 cal/g
    carbs: Math.round((dailyCalories * macros.carbs) / 4), // 4 cal/g  
    fat: Math.round((dailyCalories * macros.fat) / 9), // 9 cal/g
    calories: dailyCalories
  };
  
  // Generate meal plan for the week
  const mealPlan = generateWeeklyMealPlan(userStats, dailyMacros);
  
  return {
    dailyCalories,
    macros: dailyMacros,
    meals: mealPlan,
    tips: getDietTips(userStats)
  };
}

function generateWeeklyMealPlan(userStats: any, dailyMacros: any) {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  return days.map((day, index) => ({
    day,
    dayName: dayNames[index],
    meals: getMealsForDay(userStats, dailyMacros)
  }));
}

function getMealsForDay(userStats: any, dailyMacros: any) {
  const isWeightLoss = userStats.goal === 'weight-loss';
  const isBulking = userStats.goal === 'bulking' || userStats.goal === 'weight-gain';
  const isStrength = userStats.goal === 'strength';
  const isHighCalorie = dailyMacros.calories > 2500;
  const isLowCalorie = dailyMacros.calories < 2000;
  
  // Meal templates with calorie distributions
  const mealTemplates = {
    breakfast: {
      weightLoss: [
        { name: 'Greek Yogurt with Berries', calories: 250, protein: 20, carbs: 25, fat: 8 },
        { name: 'Veggie Omelet', calories: 280, protein: 22, carbs: 8, fat: 18 },
        { name: 'Protein Smoothie', calories: 300, protein: 25, carbs: 30, fat: 10 }
      ],
      bulking: [
        { name: 'Oatmeal with Banana & Peanut Butter', calories: 450, protein: 15, carbs: 65, fat: 16 },
        { name: 'Protein Pancakes', calories: 400, protein: 25, carbs: 45, fat: 12 },
        { name: 'Avocado Toast with Eggs', calories: 420, protein: 20, carbs: 35, fat: 22 }
      ],
      strength: [
        { name: 'Protein Oatmeal', calories: 350, protein: 20, carbs: 45, fat: 12 },
        { name: 'Greek Yogurt Parfait', calories: 320, protein: 25, carbs: 35, fat: 10 },
        { name: 'Egg & Vegetable Scramble', calories: 300, protein: 24, carbs: 12, fat: 18 }
      ]
    },
    lunch: {
      weightLoss: [
        { name: 'Grilled Chicken Salad', calories: 350, protein: 35, carbs: 15, fat: 18 },
        { name: 'Turkey & Veggie Wrap', calories: 320, protein: 25, carbs: 28, fat: 12 },
        { name: 'Quinoa Bowl with Salmon', calories: 380, protein: 30, carbs: 35, fat: 15 }
      ],
      bulking: [
        { name: 'Chicken & Rice Bowl', calories: 550, protein: 40, carbs: 65, fat: 12 },
        { name: 'Beef Stir-fry with Noodles', calories: 600, protein: 35, carbs: 70, fat: 18 },
        { name: 'Pasta with Chicken', calories: 580, protein: 38, carbs: 75, fat: 15 }
      ],
      strength: [
        { name: 'Lean Beef with Sweet Potato', calories: 450, protein: 35, carbs: 40, fat: 15 },
        { name: 'Chicken Quinoa Power Bowl', calories: 420, protein: 32, carbs: 45, fat: 12 },
        { name: 'Salmon with Brown Rice', calories: 480, protein: 30, carbs: 50, fat: 18 }
      ]
    },
    dinner: {
      weightLoss: [
        { name: 'Baked Fish with Vegetables', calories: 300, protein: 35, carbs: 20, fat: 10 },
        { name: 'Chicken Zucchini Noodles', calories: 280, protein: 30, carbs: 15, fat: 12 },
        { name: 'Lean Turkey Meatballs', calories: 320, protein: 28, carbs: 18, fat: 15 }
      ],
      bulking: [
        { name: 'Steak with Mashed Potatoes', calories: 650, protein: 45, carbs: 55, fat: 25 },
        { name: 'Chicken Thighs with Rice', calories: 600, protein: 40, carbs: 60, fat: 20 },
        { name: 'Salmon with Pasta', calories: 580, protein: 35, carbs: 65, fat: 18 }
      ],
      strength: [
        { name: 'Grilled Chicken with Quinoa', calories: 450, protein: 40, carbs: 35, fat: 15 },
        { name: 'Lean Beef with Vegetables', calories: 420, protein: 35, carbs: 25, fat: 20 },
        { name: 'Turkey Meatloaf with Sweet Potato', calories: 480, protein: 32, carbs: 45, fat: 18 }
      ]
    },
    snacks: {
      weightLoss: [
        { name: 'Apple with Almond Butter', calories: 180, protein: 6, carbs: 20, fat: 12 },
        { name: 'Protein Bar', calories: 200, protein: 15, carbs: 20, fat: 8 },
        { name: 'Greek Yogurt', calories: 150, protein: 15, carbs: 12, fat: 5 }
      ],
      bulking: [
        { name: 'Trail Mix', calories: 300, protein: 8, carbs: 35, fat: 18 },
        { name: 'Peanut Butter Sandwich', calories: 350, protein: 12, carbs: 40, fat: 16 },
        { name: 'Protein Shake with Banana', calories: 280, protein: 25, carbs: 30, fat: 8 }
      ],
      strength: [
        { name: 'Cottage Cheese with Fruit', calories: 220, protein: 18, carbs: 25, fat: 6 },
        { name: 'Mixed Nuts', calories: 250, protein: 8, carbs: 12, fat: 22 },
        { name: 'Protein Smoothie', calories: 240, protein: 20, carbs: 20, fat: 10 }
      ]
    }
  };
  
  // Select appropriate meal category based on goal
  let mealCategory = 'strength'; // default
  if (isWeightLoss) mealCategory = 'weightLoss';
  else if (isBulking) mealCategory = 'bulking';
  
  // Pick random meals from each category
  const breakfast = mealTemplates.breakfast[mealCategory as keyof typeof mealTemplates.breakfast][Math.floor(Math.random() * 3)];
  const lunch = mealTemplates.lunch[mealCategory as keyof typeof mealTemplates.lunch][Math.floor(Math.random() * 3)];
  const dinner = mealTemplates.dinner[mealCategory as keyof typeof mealTemplates.dinner][Math.floor(Math.random() * 3)];
  const snack = mealTemplates.snacks[mealCategory as keyof typeof mealTemplates.snacks][Math.floor(Math.random() * 3)];
  
  return [
    { type: 'Breakfast', ...breakfast },
    { type: 'Lunch', ...lunch },
    { type: 'Dinner', ...dinner },
    { type: 'Snack', ...snack }
  ];
}

function getDietTips(userStats: any) {
  const tips = [];
  
  if (userStats.goal === 'weight-loss') {
    tips.push(
      'Stay hydrated - drink water before meals to help with satiety',
      'Focus on lean proteins and fibrous vegetables',
      'Avoid liquid calories from sodas and juices'
    );
  } else if (userStats.goal === 'bulking' || userStats.goal === 'weight-gain') {
    tips.push(
      'Eat frequently - 5-6 smaller meals throughout the day',
      'Include healthy fats like nuts, avocados, and olive oil',
      'Post-workout nutrition is crucial for muscle growth'
    );
  } else if (userStats.goal === 'strength') {
    tips.push(
      'Time protein intake around workouts for optimal recovery',
      'Include complex carbohydrates for sustained energy',
      'Monitor your performance and adjust portions as needed'
    );
  }
  
  tips.push('Meal prep on weekends to stay consistent during busy weekdays');
  
  return tips;
}

function generateWorkoutPlan(userStats: any) {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const plan = [];

  for (let i = 0; i < 7; i++) {
    if (i === 5 || i === 6) { // Weekend rest days
      plan.push({ 
        day: days[i], 
        restDay: true, 
        exercises: [],
        dayName: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]
      });
    } else {
      const exercises = getExercisesForDay(i, userStats);
      plan.push({ 
        day: days[i], 
        restDay: false, 
        exercises,
        dayName: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]
      });
    }
  }

  return plan;
}

function getExercisesForDay(dayIndex: number, userStats: any) {
  // Calculate BMI for weight-based adjustments (with safety checks)
  let bmi = null;
  let isHeavierUser = false;
  let isLighterUser = false;
  
  if (userStats.height && userStats.currentWeight && userStats.height > 0 && userStats.currentWeight > 0) {
    const heightInMeters = (userStats.height * 2.54) / 100; // inches to meters
    const weightInKg = userStats.currentWeight * 0.453592; // lbs to kg
    bmi = weightInKg / (heightInMeters * heightInMeters);
    
    // Weight-based difficulty adjustments using both weight and BMI
    isHeavierUser = userStats.currentWeight > 200 || (bmi !== null && bmi > 28);
    isLighterUser = userStats.currentWeight < 140 || (bmi !== null && bmi < 20);
  } else {
    // Fallback to weight-only adjustments when height is missing
    if (userStats.currentWeight && userStats.currentWeight > 0) {
      isHeavierUser = userStats.currentWeight > 220; // Higher threshold without BMI
      isLighterUser = userStats.currentWeight < 130; // Lower threshold without BMI
    }
  }
  
  // Enhanced goal categorization
  const isWeightLoss = userStats.goal === 'weight-loss';
  const isBulking = userStats.goal === 'bulking' || userStats.goal === 'weight-gain';
  const isMaintenance = userStats.goal === 'maintenance';
  const isStrength = userStats.goal === 'strength';
  
  // Activity level adjustments
  const isHighIntensity = userStats.activityLevel === 'very-active' || isBulking;
  const isBeginnerFriendly = userStats.activityLevel === 'sedentary' || userStats.activityLevel === 'lightly-active';

  // Base exercise templates by day
  const exerciseTemplates = [
    // Monday - Chest & Triceps
    [
      { name: 'Push-ups', baseSet: 3, baseReps: [10, 15], category: 'Chest', difficulty: 'easy' },
      { name: 'Bench Press', baseSet: 3, baseReps: [8, 12], category: 'Chest', difficulty: 'intermediate' },
      { name: 'Tricep Dips', baseSet: 3, baseReps: [8, 15], category: 'Triceps', difficulty: 'easy' },
      { name: 'Chest Fly', baseSet: 3, baseReps: [10, 15], category: 'Chest', difficulty: 'intermediate' }
    ],
    // Tuesday - Back & Biceps
    [
      { name: isBeginnerFriendly ? 'Assisted Pull-ups' : 'Pull-ups', baseSet: 3, baseReps: [6, 12], category: 'Back', difficulty: 'hard' },
      { name: 'Bent Over Rows', baseSet: 3, baseReps: [8, 12], category: 'Back', difficulty: 'intermediate' },
      { name: 'Bicep Curls', baseSet: 3, baseReps: [10, 15], category: 'Biceps', difficulty: 'easy' },
      { name: 'Lat Pulldowns', baseSet: 3, baseReps: [10, 12], category: 'Back', difficulty: 'intermediate' }
    ],
    // Wednesday - Legs  
    [
      { name: isBeginnerFriendly ? 'Bodyweight Squats' : 'Squats', baseSet: 3, baseReps: [10, 15], category: 'Legs', difficulty: 'easy' },
      { name: 'Lunges', baseSet: 3, baseReps: [8, 12], category: 'Legs', difficulty: 'intermediate' },
      { name: 'Calf Raises', baseSet: 3, baseReps: [15, 25], category: 'Calves', difficulty: 'easy' },
      { name: isBeginnerFriendly ? 'Wall Sits' : 'Leg Press', baseSet: 3, baseReps: [10, 15], category: 'Legs', difficulty: 'intermediate' }
    ],
    // Thursday - Shoulders & Abs
    [
      { name: isBeginnerFriendly || isHeavierUser ? 'Pike Push-ups' : 'Shoulder Press', baseSet: 3, baseReps: [8, 12], category: 'Shoulders', difficulty: 'intermediate' },
      { name: 'Lateral Raises', baseSet: 3, baseReps: [10, 15], category: 'Shoulders', difficulty: 'easy' },
      { name: 'Planks', baseSet: 3, baseReps: [20, 60], category: 'Abs', difficulty: 'easy' },
      { name: isWeightLoss ? 'Russian Twists' : isStrength ? 'Weighted Crunches' : 'Crunches', baseSet: 3, baseReps: [15, 25], category: 'Abs', difficulty: 'easy' }
    ],
    // Friday - Full Body/Cardio
    [
      { name: isWeightLoss || isHeavierUser ? 'Burpees' : isStrength ? 'Deadlifts' : 'Thrusters', baseSet: 3, baseReps: [6, 12], category: 'Full Body', difficulty: 'hard' },
      { name: isHeavierUser ? 'Step-ups' : 'Mountain Climbers', baseSet: 3, baseReps: [15, 30], category: 'Cardio', difficulty: 'intermediate' },
      { name: isWeightLoss ? 'Jumping Jacks' : isMaintenance ? 'High Knees' : 'Box Jumps', baseSet: 3, baseReps: [20, 45], category: 'Cardio', difficulty: 'easy' },
      { name: isLighterUser ? 'Push-up to T' : 'Turkish Get-ups', baseSet: 3, baseReps: [8, 12], category: 'Full Body', difficulty: 'intermediate' }
    ]
  ];

  const dayExercises = exerciseTemplates[dayIndex] || [];
  
  return dayExercises.map(exercise => {
    let sets = exercise.baseSet;
    let reps = exercise.baseReps;

    // Weight-based adjustments first
    if (isHeavierUser) {
      // Heavier users: fewer reps, more sets for strength, modified exercises for joint safety
      sets = Math.min(5, sets + 1);
      reps = [Math.max(5, reps[0] - 2), Math.max(8, reps[1] - 3)];
    }
    
    if (isLighterUser) {
      // Lighter users: can handle higher reps, focus on endurance
      reps = [reps[0] + 2, reps[1] + 3];
    }

    // Goal-based adjustments
    if (isWeightLoss) {
      // Higher reps, more cardio-focused
      reps = [reps[0] + 3, reps[1] + 5];
    }
    
    if (isBulking || isStrength) {
      // Lower reps, higher intensity for strength/mass
      sets += 1;
      reps = [Math.max(5, reps[0] - 1), Math.max(8, reps[1] - 2)];
    }
    
    if (isMaintenance) {
      // Moderate intensity for maintenance
      // Keep base values but ensure consistency
    }

    // Activity level adjustments
    if (isHighIntensity) {
      sets += 1; // Add extra set for high intensity
      reps = [reps[0] + 2, reps[1] + 3]; // Moderate increase
    }
    
    if (isBeginnerFriendly) {
      sets = Math.max(2, sets - 1); // Reduce sets for beginners
      reps = [Math.max(5, reps[0] - 2), reps[1]]; // Lower minimum reps
    }

    // Format reps string
    const repsString = reps[0] === reps[1] ? reps[0].toString() : 
                      exercise.category === 'Abs' && exercise.name === 'Planks' ? `${reps[0]}-${reps[1]} sec` :
                      exercise.name.includes('each leg') ? `${reps[0]}-${reps[1]} each leg` :
                      `${reps[0]}-${reps[1]}`;

    return {
      name: exercise.name,
      sets,
      reps: repsString,
      category: exercise.category
    };
  });
}

// Authentication middleware
function requireAuth(req: any, res: any, next: any) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

// User authorization middleware - ensures user can only access their own data
function requireUserAccess(req: any, res: any, next: any) {
  const { userId } = req.params;
  if (!req.session?.user || req.session.user.id !== userId) {
    return res.status(403).json({ message: "Access denied: cannot access other user's data" });
  }
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Demo login endpoint for testing authentication
  app.post("/api/auth/login", async (req, res) => {
    try {
      // For demo purposes, accept any login and create demo session
      req.session.user = {
        id: "demo-user-1",
        guildId: "demo-guild-123",
        username: "Demo User",
      };
      
      res.json({ 
        message: "Login successful",
        user: req.session.user 
      });
    } catch (error) {
      console.error("Login failed:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", async (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logout successful" });
    });
  });

  // Current user context endpoint for authenticated sessions
  app.get("/api/auth/me", async (req, res) => {
    try {
      if (!req.session || !req.session.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      res.json({
        id: req.session.user.id,
        guildId: req.session.user.guildId,
        username: req.session.user.username,
        isAuthenticated: true,
      });
    } catch (error) {
      console.error("Failed to get user context:", error);
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  // Get bot status
  app.get("/api/bots/status", async (req, res) => {
    try {
      const status = botManager.getStatus();
      res.json(status);
    } catch (error) {
      res.status(500).json({ message: "Failed to get bot status" });
    }
  });

  // Restart bots
  app.post("/api/bots/restart", async (req, res) => {
    try {
      await botManager.restart();
      res.json({ message: "Bots restarted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to restart bots" });
    }
  });

  // Bot configuration endpoints
  app.get("/api/bots/config/:botType", async (req, res) => {
    try {
      const { botType } = req.params;
      const config = await storage.getBotConfig(botType);
      
      if (!config) {
        return res.status(404).json({ message: "Bot configuration not found" });
      }
      
      // Don't return the actual token for security
      res.json({
        ...config,
        token: config.token ? "••••••••••••••••••••" : null,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get bot configuration" });
    }
  });

  app.post("/api/bots/config", async (req, res) => {
    try {
      const configData = insertBotConfigSchema.parse(req.body);
      const config = await storage.createOrUpdateBotConfig(configData);
      
      res.json({
        ...config,
        token: config.token ? "••••••••••••••••••••" : null,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid configuration data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to save bot configuration" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats/:guildId", async (req, res) => {
    try {
      const { guildId } = req.params;
      
      const challenges = await storage.getChallengesByGuild(guildId);
      const activeChallenges = challenges.filter(c => c.status === 'in-progress' || c.status === 'pending').length;
      const completedToday = challenges.filter(c => {
        if (!c.completedAt) return false;
        const today = new Date();
        const completedDate = new Date(c.completedAt);
        return completedDate.toDateString() === today.toDateString();
      }).length;

      const matches = await storage.getMatchesByGuild(guildId);
      const currentMonth = new Date().toISOString().slice(0, 7);
      const currentYear = new Date().getFullYear();
      
      const leaderboard = await storage.getLeaderboard(guildId, 'venoxgym', currentMonth, currentYear);
      const totalPoints = leaderboard.reduce((sum, entry) => sum + (entry.points || 0), 0);

      // Count unique users (simplified)
      const allUsers = new Set();
      challenges.forEach(c => {
        allUsers.add(c.challengerId);
        allUsers.add(c.challengedId);
      });
      matches.forEach(m => {
        if (Array.isArray(m.players)) {
          m.players.forEach(p => allUsers.add(p));
        }
      });

      res.json({
        activeChallenges,
        totalMembers: allUsers.size,
        completedToday,
        pointsAwarded: totalPoints,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get dashboard stats" });
    }
  });

  // Challenges endpoints
  app.get("/api/challenges/:guildId", async (req, res) => {
    try {
      const { guildId } = req.params;
      const challenges = await storage.getChallengesByGuild(guildId);
      
      // Populate challenger and challenged user info
      const challengesWithUsers = await Promise.all(
        challenges.map(async (challenge) => {
          const challenger = await storage.getUser(challenge.challengerId);
          const challenged = await storage.getUser(challenge.challengedId);
          const winner = challenge.winnerId ? await storage.getUser(challenge.winnerId) : null;
          
          return {
            ...challenge,
            challenger,
            challenged,
            winner,
          };
        })
      );
      
      res.json(challengesWithUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get challenges" });
    }
  });

  app.post("/api/challenges/:guildId", async (req, res) => {
    try {
      const { guildId } = req.params;
      const { title, type, duration, description, challengerId, challengedId } = req.body;
      
      if (!title || !type || !duration || !challengerId || !challengedId) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const challenge = await storage.createChallenge({
        title,
        type,
        duration: parseInt(duration),
        description: description || null,
        challengerId,
        challengedId,
        guildId,
      });

      res.json(challenge);
    } catch (error) {
      console.error("Failed to create challenge:", error);
      res.status(500).json({ message: "Failed to create challenge" });
    }
  });

  app.post("/api/challenges/:challengeId/accept", async (req, res) => {
    try {
      const { challengeId } = req.params;
      
      const challenge = await storage.getChallenge(challengeId);
      if (!challenge) {
        return res.status(404).json({ message: "Challenge not found" });
      }

      if (challenge.status !== "pending") {
        return res.status(400).json({ message: "Challenge is not in pending status" });
      }

      await storage.updateChallenge(challengeId, {
        status: 'accepted',
      });

      res.json({ message: "Challenge accepted successfully" });
    } catch (error) {
      console.error("Failed to accept challenge:", error);
      res.status(500).json({ message: "Failed to accept challenge" });
    }
  });

  app.post("/api/challenges/:challengeId/reject", async (req, res) => {
    try {
      const { challengeId } = req.params;
      
      const challenge = await storage.getChallenge(challengeId);
      if (!challenge) {
        return res.status(404).json({ message: "Challenge not found" });
      }

      if (challenge.status !== "pending") {
        return res.status(400).json({ message: "Challenge is not in pending status" });
      }

      await storage.updateChallenge(challengeId, {
        status: 'cancelled',
      });

      res.json({ message: "Challenge rejected successfully" });
    } catch (error) {
      console.error("Failed to reject challenge:", error);
      res.status(500).json({ message: "Failed to reject challenge" });
    }
  });

  app.post("/api/challenges/:challengeId/complete", upload.single('evidence'), async (req, res) => {
    try {
      const { challengeId } = req.params;
      const { winnerId } = req.body;
      
      const challenge = await storage.getChallenge(challengeId);
      if (!challenge) {
        return res.status(404).json({ message: "Challenge not found" });
      }

      let evidenceUrl = null;
      if (req.file) {
        evidenceUrl = `/uploads/${req.file.filename}`;
      }

      await storage.updateChallenge(challengeId, {
        status: 'completed',
        winnerId,
        evidenceUrl,
        completedAt: new Date(),
      });

      // Award points to leaderboard
      const currentMonth = new Date().toISOString().slice(0, 7);
      const currentYear = new Date().getFullYear();
      
      await storage.createOrUpdateLeaderboard({
        userId: winnerId,
        botType: 'venoxgym',
        points: 1,
        wins: 1,
        losses: 0,
        guildId: challenge.guildId,
        month: currentMonth,
        year: currentYear,
      });

      res.json({ message: "Challenge completed successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to complete challenge" });
    }
  });

  // User stats endpoints
  app.get("/api/users/:userId/stats", requireAuth, requireUserAccess, async (req, res) => {
    try {
      const { userId } = req.params;
      const stats = await storage.getUserStats(userId);
      const weightLogs = await storage.getWeightLogs(userId);
      
      res.json({
        stats,
        weightLogs,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get user stats" });
    }
  });

  app.post("/api/users/:userId/stats", async (req, res) => {
    try {
      const { userId } = req.params;
      const { gender, age, currentWeight, targetWeight, height, activityLevel, goal, guildId } = req.body;
      
      if (!gender || !guildId || !age || age <= 0) {
        return res.status(400).json({ message: "Missing required fields: gender, age, and guildId. Age must be a positive number." });
      }

      const stats = await storage.createOrUpdateUserStats({
        userId,
        gender,
        age: parseInt(age.toString()),
        currentWeight: currentWeight ? parseFloat(currentWeight.toString()) : null,
        targetWeight: targetWeight ? parseFloat(targetWeight.toString()) : null,
        height: height ? parseFloat(height.toString()) : null,
        activityLevel,
        goal,
        guildId,
      });

      res.json(stats);
    } catch (error) {
      console.error("Failed to create/update user stats:", error);
      res.status(500).json({ message: "Failed to create/update user stats" });
    }
  });

  app.post("/api/users/:userId/weight-log", async (req, res) => {
    try {
      const { userId } = req.params;
      const { weight, guildId } = req.body;
      
      if (!weight || !guildId) {
        return res.status(400).json({ message: "Missing required fields: weight and guildId" });
      }

      const weightLog = await storage.createWeightLog({
        userId,
        weight: parseFloat(weight.toString()),
        guildId,
      });

      res.json(weightLog);
    } catch (error) {
      console.error("Failed to create weight log:", error);
      res.status(500).json({ message: "Failed to create weight log" });
    }
  });

  // Workout Plans endpoints
  app.get("/api/users/:userId/workout-plan", requireAuth, requireUserAccess, async (req, res) => {
    try {
      const { userId } = req.params;
      const userStats = await storage.getUserStats(userId);
      
      if (!userStats) {
        return res.status(404).json({ message: "User stats not found. Please set up your fitness profile first." });
      }

      // Generate personalized workout plan based on user stats
      const workoutPlan = generateWorkoutPlan(userStats);
      
      res.json({
        plan: workoutPlan,
        userStats: {
          goal: userStats.goal,
          activityLevel: userStats.activityLevel,
          currentWeight: userStats.currentWeight,
        }
      });
    } catch (error) {
      console.error("Failed to get workout plan:", error);
      res.status(500).json({ message: "Failed to get workout plan" });
    }
  });

  app.post("/api/users/:userId/workout-plan", async (req, res) => {
    try {
      const { userId } = req.params;
      const { day, exercises, restDay, guildId } = req.body;
      
      if (!day || !guildId) {
        return res.status(400).json({ message: "Missing required fields: day and guildId" });
      }

      const workoutPlan = await storage.createWorkoutPlan({
        userId,
        day,
        exercises: exercises || [],
        restDay: restDay || false,
        guildId,
      });

      res.json(workoutPlan);
    } catch (error) {
      console.error("Failed to create workout plan:", error);
      res.status(500).json({ message: "Failed to create workout plan" });
    }
  });

  app.post("/api/users/:userId/workout-plan/generate", async (req, res) => {
    try {
      const { userId } = req.params;
      const { guildId } = req.body;
      
      if (!guildId) {
        return res.status(400).json({ message: "Missing required field: guildId" });
      }

      const userStats = await storage.getUserStats(userId);
      
      if (!userStats) {
        return res.status(404).json({ message: "User stats not found. Please set up your fitness profile first." });
      }

      // Generate a weekly workout plan based on user stats
      const weeklyPlan = generateWorkoutPlan(userStats);
      
      res.json({
        plan: weeklyPlan,
        message: "New workout plan generated successfully!"
      });
    } catch (error) {
      console.error("Failed to generate workout plan:", error);
      res.status(500).json({ message: "Failed to generate workout plan" });
    }
  });

  app.post("/api/users/:userId/workout-plan/:day/complete", async (req, res) => {
    try {
      const { userId, day } = req.params;
      const { guildId } = req.body;
      
      if (!guildId) {
        return res.status(400).json({ message: "Missing required field: guildId" });
      }

      // Mark the day as completed in user stats or create a completion log
      const currentStats = await storage.getWorkoutStats(userId);
      
      // Update weekly progress
      const updatedStats = await storage.createOrUpdateWorkoutStats({
        userId,
        guildId,
        totalWorkouts: (currentStats?.totalWorkouts || 0) + 1,
        weeklyProgress: Math.min(100, ((currentStats?.weeklyProgress || 0) + 20)), // 20% per completed day
        favoriteExercise: currentStats?.favoriteExercise || "",
        totalVolume: currentStats?.totalVolume || 0,
        streakDays: (currentStats?.streakDays || 0) + 1,
      });

      res.json({
        message: "Day marked as complete!",
        stats: updatedStats,
      });
    } catch (error) {
      console.error("Failed to mark day complete:", error);
      res.status(500).json({ message: "Failed to mark day complete" });
    }
  });

  // Workout Logs endpoints
  app.get("/api/users/:userId/workout-logs", requireAuth, requireUserAccess, async (req, res) => {
    try {
      const { userId } = req.params;
      const logs = await storage.getWorkoutLogs(userId);
      res.json(logs);
    } catch (error) {
      console.error("Failed to get workout logs:", error);
      res.status(500).json({ message: "Failed to get workout logs" });
    }
  });

  app.post("/api/users/:userId/workout-logs", async (req, res) => {
    try {
      const { userId } = req.params;
      const { exerciseName, sets, reps, weight, duration, guildId } = req.body;
      
      if (!exerciseName || !sets || !reps || !guildId) {
        return res.status(400).json({ message: "Missing required fields: exerciseName, sets, reps, and guildId" });
      }

      const workoutLog = await storage.createWorkoutLog({
        userId,
        exerciseName,
        sets: parseInt(sets.toString()),
        reps: parseInt(reps.toString()),
        weight: weight ? parseInt(weight.toString()) : undefined,
        duration: duration || undefined,
        guildId,
      });

      res.json(workoutLog);
    } catch (error) {
      console.error("Failed to create workout log:", error);
      res.status(500).json({ message: "Failed to create workout log" });
    }
  });

  // Workout Stats endpoints
  app.get("/api/users/:userId/workout-stats", requireAuth, requireUserAccess, async (req, res) => {
    try {
      const { userId } = req.params;
      const stats = await storage.getWorkoutStats(userId);
      
      if (!stats) {
        // Return default stats if none exist
        res.json({
          totalWorkouts: 0,
          weeklyProgress: 0,
          favoriteExercise: "",
          totalVolume: 0,
          streakDays: 0,
        });
      } else {
        res.json(stats);
      }
    } catch (error) {
      console.error("Failed to get workout stats:", error);
      res.status(500).json({ message: "Failed to get workout stats" });
    }
  });

  // Diet plan endpoints
  app.get("/api/users/:userId/diet-plan", requireAuth, requireUserAccess, async (req, res) => {
    try {
      const { userId } = req.params;
      
      const userStats = await storage.getUserStats(userId);
      
      if (!userStats) {
        return res.status(404).json({ message: "User stats not found. Please set up your fitness profile first." });
      }

      // Generate personalized diet plan based on user stats
      const dietPlan = generateDietPlan(userStats);
      
      res.json({
        plan: dietPlan,
        userStats: {
          goal: userStats.goal,
          activityLevel: userStats.activityLevel,
          currentWeight: userStats.currentWeight,
        }
      });
    } catch (error) {
      console.error("Failed to get diet plan:", error);
      res.status(500).json({ message: "Failed to get diet plan" });
    }
  });

  // Leaderboards endpoints
  app.get("/api/leaderboards/:guildId/:botType", async (req, res) => {
    try {
      const { guildId, botType } = req.params;
      const { month, year } = req.query;
      
      const currentDate = new Date();
      const targetMonth = month as string || currentDate.toISOString().slice(0, 7);
      const targetYear = year ? parseInt(year as string) : currentDate.getFullYear();
      
      const leaderboard = await storage.getLeaderboard(guildId, botType, targetMonth, targetYear);
      
      // Populate user information
      const leaderboardWithUsers = await Promise.all(
        leaderboard.map(async (entry) => {
          const user = await storage.getUser(entry.userId);
          return {
            ...entry,
            user,
          };
        })
      );
      
      res.json(leaderboardWithUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get leaderboard" });
    }
  });
  
  // Reset monthly leaderboard endpoint
  app.post("/api/leaderboards/:guildId/:botType/reset", async (req, res) => {
    try {
      const { guildId, botType } = req.params;
      const { month, year } = req.body;
      
      // Reset the monthly leaderboard for specified period (defaults to current if not specified)
      const { archivedWinners } = await storage.resetMonthlyLeaderboard(
        guildId, 
        botType, 
        month as string, 
        year as number
      );
      
      // Populate user information for archived winners
      const winnersWithUsers = await Promise.all(
        archivedWinners.map(async (entry) => {
          const user = await storage.getUser(entry.userId);
          return {
            ...entry,
            user,
          };
        })
      );
      
      res.json({ 
        message: "Monthly leaderboard reset successfully",
        archivedWinners: winnersWithUsers,
      });
    } catch (error) {
      console.error("Failed to reset leaderboard:", error);
      res.status(500).json({ message: "Failed to reset monthly leaderboard" });
    }
  });
  
  // Get archived winners endpoint
  app.get("/api/leaderboards/:guildId/:botType/archived", async (req, res) => {
    try {
      const { guildId, botType } = req.params;
      const { month, year } = req.query;
      
      const currentDate = new Date();
      const targetMonth = month as string || currentDate.toISOString().slice(0, 7);
      const targetYear = year ? parseInt(year as string) : currentDate.getFullYear();
      
      const archivedWinners = await storage.getArchivedWinners(guildId, botType, targetMonth, targetYear);
      
      // Populate user information
      const winnersWithUsers = await Promise.all(
        archivedWinners.map(async (entry) => {
          const user = await storage.getUser(entry.userId);
          return {
            ...entry,
            user,
          };
        })
      );
      
      res.json(winnersWithUsers);
    } catch (error) {
      console.error("Failed to get archived winners:", error);
      res.status(500).json({ message: "Failed to get archived winners" });
    }
  });

  // Matches endpoints
  app.get("/api/matches/:guildId", async (req, res) => {
    try {
      const { guildId } = req.params;
      const matches = await storage.getMatchesByGuild(guildId);
      
      // Populate player and winner info
      const matchesWithUsers = await Promise.all(
        matches.map(async (match) => {
          const players = Array.isArray(match.players) ? 
            await Promise.all(match.players.map(playerId => storage.getUser(playerId))) : 
            [];
          const winner = match.winnerId ? await storage.getUser(match.winnerId) : null;
          
          return {
            ...match,
            players: players.filter(Boolean),
            winner,
          };
        })
      );
      
      res.json(matchesWithUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get matches" });
    }
  });

  app.post("/api/matches/:guildId", async (req, res) => {
    try {
      const { guildId } = req.params;
      
      // Create explicit validation schema for match creation
      const createMatchSchema = z.object({
        type: z.string().min(1, "Match type is required"),
        game: z.string().default("call-of-duty"),
        players: z.array(z.string().min(1, "Player ID cannot be empty"))
          .min(1, "At least one player is required"),
        winnerId: z.string().optional(),
        status: z.string().default("scheduled"),
        points: z.number().int().positive().default(1),
        guildId: z.string().min(1),
        scheduledAt: z.string()
          .min(1, "scheduledAt is required")
          .datetime("Invalid ISO datetime format")
          .transform(str => new Date(str))
          .refine(date => date > new Date(), "Scheduled date must be in the future"),
      });

      const validationResult = createMatchSchema.safeParse({
        ...req.body,
        guildId,
      });

      if (!validationResult.success) {
        return res.status(400).json({
          message: "Validation failed",
          errors: validationResult.error.format(),
        });
      }

      const matchData = validationResult.data;
      const match = await storage.createMatch(matchData);

      res.json(match);
    } catch (error) {
      console.error("Failed to create match:", error);
      res.status(500).json({ message: "Failed to create match" });
    }
  });

  // Member IDs endpoints
  app.get("/api/members/:userId/ids", async (req, res) => {
    try {
      const { userId } = req.params;
      const memberIds = await storage.getMemberIds(userId);
      res.json(memberIds);
    } catch (error) {
      res.status(500).json({ message: "Failed to get member IDs" });
    }
  });

  app.post("/api/members/ids", async (req, res) => {
    try {
      const memberIdData = insertMemberIdSchema.parse(req.body);
      const memberId = await storage.createOrUpdateMemberId(memberIdData);
      res.json(memberId);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid member ID data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to add member ID", error: (error as Error).message });
    }
  });

  app.delete("/api/members/ids/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteMemberId(id);
      res.json({ message: "Member ID deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete member ID" });
    }
  });

  app.get("/api/members/search", async (req, res) => {
    try {
      const { username, guildId } = req.query;
      if (!username || !guildId) {
        return res.status(400).json({ message: "Username and guildId are required" });
      }
      const members = await storage.searchMemberIdsByUsername(username as string, guildId as string);
      res.json(members);
    } catch (error) {
      res.status(500).json({ message: "Failed to search member IDs" });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static('uploads'));

  // Initialize bots
  await botManager.initialize();

  const httpServer = createServer(app);
  return httpServer;
}
