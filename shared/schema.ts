import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  discordId: text("discord_id").notNull().unique(),
  username: text("username").notNull(),
  discriminator: text("discriminator"),
  avatar: text("avatar"),
  guildId: text("guild_id").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const challenges = pgTable("challenges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  challengerId: text("challenger_id").notNull().references(() => users.id),
  challengedId: text("challenged_id").notNull().references(() => users.id),
  type: text("type").notNull(), // weight-loss, push-ups, running, gym-streak, custom
  title: text("title").notNull(),
  description: text("description"),
  duration: integer("duration").notNull(), // days
  status: text("status").notNull().default("pending"), // pending, accepted, in-progress, completed, cancelled
  winnerId: text("winner_id").references(() => users.id),
  evidenceUrl: text("evidence_url"),
  guildId: text("guild_id").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  completedAt: timestamp("completed_at"),
});

export const userStats = pgTable("user_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  gender: text("gender").notNull(), // male, female
  age: integer("age").notNull(), // in years
  currentWeight: integer("current_weight"), // in pounds
  targetWeight: integer("target_weight"),
  height: integer("height"), // in inches
  activityLevel: text("activity_level"), // sedentary, lightly-active, moderately-active, very-active
  goal: text("goal"), // weight-loss, weight-gain, maintenance, bulking
  guildId: text("guild_id").notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const weightLogs = pgTable("weight_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  weight: integer("weight").notNull(), // in pounds
  loggedAt: timestamp("logged_at").default(sql`now()`).notNull(),
  guildId: text("guild_id").notNull(),
});

export const workoutPlans = pgTable("workout_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  day: text("day").notNull(), // monday, tuesday, etc.
  exercises: jsonb("exercises").notNull(), // array of exercise objects
  restDay: boolean("rest_day").default(false),
  guildId: text("guild_id").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const dietPlans = pgTable("diet_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  mealType: text("meal_type").notNull(), // breakfast, lunch, dinner, snack
  foods: jsonb("foods").notNull(), // array of food objects with calories/macros
  totalCalories: integer("total_calories").notNull(),
  protein: integer("protein").notNull(),
  carbs: integer("carbs").notNull(),
  fats: integer("fats").notNull(),
  guildId: text("guild_id").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const matches = pgTable("matches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(), // 1v1, 2v2, 4v4
  game: text("game").notNull().default("call-of-duty"),
  players: jsonb("players").notNull(), // array of user IDs
  winnerId: text("winner_id").references(() => users.id),
  status: text("status").notNull().default("scheduled"), // scheduled, in-progress, completed, cancelled
  points: integer("points").default(1),
  guildId: text("guild_id").notNull(),
  scheduledAt: timestamp("scheduled_at").notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const leaderboards = pgTable("leaderboards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  botType: text("bot_type").notNull(), // venoxgym, venoxcp
  points: integer("points").default(0),
  wins: integer("wins").default(0),
  losses: integer("losses").default(0),
  guildId: text("guild_id").notNull(),
  month: text("month").notNull(), // YYYY-MM format
  year: integer("year").notNull(),
  isArchived: boolean("is_archived").default(false), // true for archived winners
  archivedAt: timestamp("archived_at"), // when this entry was archived
  rank: integer("rank"), // 1, 2, 3 for archived winners
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const memberIds = pgTable("member_ids", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  platform: text("platform").notNull(), // apex, cod, destiny, tiktok, twitch
  identifier: text("identifier").notNull(),
  guildId: text("guild_id").notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const workoutLogs = pgTable("workout_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  exerciseName: text("exercise_name").notNull(),
  sets: integer("sets").notNull(),
  reps: integer("reps").notNull(),
  weight: integer("weight"), // in pounds
  duration: text("duration"), // e.g., "30 min", "45 sec"
  guildId: text("guild_id").notNull(),
  loggedAt: timestamp("logged_at").default(sql`now()`).notNull(),
});

export const workoutStats = pgTable("workout_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: text("user_id").notNull().references(() => users.id),
  totalWorkouts: integer("total_workouts").default(0),
  weeklyProgress: integer("weekly_progress").default(0), // percentage
  favoriteExercise: text("favorite_exercise"),
  totalVolume: integer("total_volume").default(0), // total weight lifted
  streakDays: integer("streak_days").default(0),
  guildId: text("guild_id").notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const botConfigs = pgTable("bot_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  botType: text("bot_type").notNull().unique(), // venoxgym, venoxcp
  token: text("token").notNull(),
  clientId: text("client_id").notNull(),
  isActive: boolean("is_active").default(true),
  avatarUrl: text("avatar_url"),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertChallengeSchema = createInsertSchema(challenges).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertUserStatsSchema = createInsertSchema(userStats).omit({
  id: true,
  updatedAt: true,
});

export const insertWeightLogSchema = createInsertSchema(weightLogs).omit({
  id: true,
  loggedAt: true,
});

export const insertWorkoutPlanSchema = createInsertSchema(workoutPlans).omit({
  id: true,
  createdAt: true,
});

export const insertDietPlanSchema = createInsertSchema(dietPlans).omit({
  id: true,
  createdAt: true,
});

export const insertMatchSchema = createInsertSchema(matches).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertLeaderboardSchema = createInsertSchema(leaderboards).omit({
  id: true,
  updatedAt: true,
});

export const insertMemberIdSchema = createInsertSchema(memberIds).omit({
  id: true,
  updatedAt: true,
});

export const insertWorkoutLogSchema = createInsertSchema(workoutLogs).omit({
  id: true,
  loggedAt: true,
});

export const insertWorkoutStatsSchema = createInsertSchema(workoutStats).omit({
  id: true,
  updatedAt: true,
});

export const insertBotConfigSchema = createInsertSchema(botConfigs).omit({
  id: true,
  updatedAt: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Challenge = typeof challenges.$inferSelect;

export type InsertUserStats = z.infer<typeof insertUserStatsSchema>;
export type UserStats = typeof userStats.$inferSelect;

export type InsertWeightLog = z.infer<typeof insertWeightLogSchema>;
export type WeightLog = typeof weightLogs.$inferSelect;

export type InsertWorkoutPlan = z.infer<typeof insertWorkoutPlanSchema>;
export type WorkoutPlan = typeof workoutPlans.$inferSelect;

export type InsertDietPlan = z.infer<typeof insertDietPlanSchema>;
export type DietPlan = typeof dietPlans.$inferSelect;

export type InsertMatch = z.infer<typeof insertMatchSchema>;
export type Match = typeof matches.$inferSelect;

export type InsertLeaderboard = z.infer<typeof insertLeaderboardSchema>;
export type Leaderboard = typeof leaderboards.$inferSelect;

export type InsertMemberId = z.infer<typeof insertMemberIdSchema>;
export type MemberId = typeof memberIds.$inferSelect;

export type InsertWorkoutLog = z.infer<typeof insertWorkoutLogSchema>;
export type WorkoutLog = typeof workoutLogs.$inferSelect;

export type InsertWorkoutStats = z.infer<typeof insertWorkoutStatsSchema>;
export type WorkoutStats = typeof workoutStats.$inferSelect;

export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;
export type BotConfig = typeof botConfigs.$inferSelect;
