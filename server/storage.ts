import { 
  type User, type InsertUser,
  type Challenge, type InsertChallenge,
  type UserStats, type InsertUserStats,
  type WeightLog, type InsertWeightLog,
  type WorkoutPlan, type InsertWorkoutPlan,
  type WorkoutLog, type InsertWorkoutLog,
  type WorkoutStats, type InsertWorkoutStats,
  type DietPlan, type InsertDietPlan,
  type Match, type InsertMatch,
  type Leaderboard, type InsertLeaderboard,
  type MemberId, type InsertMemberId,
  type BotConfig, type InsertBotConfig,
  users, challenges, userStats, weightLogs, workoutPlans, workoutLogs, workoutStats, dietPlans, matches, leaderboards, memberIds, botConfigs
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, ilike } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByDiscordId(discordId: string, guildId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Challenges
  getChallenge(id: string): Promise<Challenge | undefined>;
  getChallengesByGuild(guildId: string): Promise<Challenge[]>;
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;
  updateChallenge(id: string, updates: Partial<Challenge>): Promise<Challenge | undefined>;
  
  // User Stats
  getUserStats(userId: string): Promise<UserStats | undefined>;
  createOrUpdateUserStats(stats: InsertUserStats): Promise<UserStats>;
  
  // Weight Logs
  getWeightLogs(userId: string): Promise<WeightLog[]>;
  createWeightLog(log: InsertWeightLog): Promise<WeightLog>;
  
  // Workout Plans
  getWorkoutPlans(userId: string): Promise<WorkoutPlan[]>;
  createWorkoutPlan(plan: InsertWorkoutPlan): Promise<WorkoutPlan>;
  updateWorkoutPlan(id: string, updates: Partial<WorkoutPlan>): Promise<WorkoutPlan | undefined>;
  
  // Workout Logs
  getWorkoutLogs(userId: string): Promise<WorkoutLog[]>;
  createWorkoutLog(log: InsertWorkoutLog): Promise<WorkoutLog>;
  
  // Workout Stats
  getWorkoutStats(userId: string): Promise<WorkoutStats | undefined>;
  createOrUpdateWorkoutStats(stats: InsertWorkoutStats): Promise<WorkoutStats>;
  
  // Diet Plans
  getDietPlans(userId: string): Promise<DietPlan[]>;
  createDietPlan(plan: InsertDietPlan): Promise<DietPlan>;
  
  // Matches
  getMatch(id: string): Promise<Match | undefined>;
  getMatchesByGuild(guildId: string): Promise<Match[]>;
  createMatch(match: InsertMatch): Promise<Match>;
  updateMatch(id: string, updates: Partial<Match>): Promise<Match | undefined>;
  
  // Leaderboards
  getLeaderboard(guildId: string, botType: string, month: string, year: number): Promise<Leaderboard[]>;
  createOrUpdateLeaderboard(leaderboard: InsertLeaderboard): Promise<Leaderboard>;
  resetMonthlyLeaderboard(guildId: string, botType: string, targetMonth?: string, targetYear?: number): Promise<{ archivedWinners: Leaderboard[] }>;
  getArchivedWinners(guildId: string, botType: string, month: string, year: number): Promise<Leaderboard[]>;
  
  // Member IDs
  getMemberIds(userId: string): Promise<MemberId[]>;
  createOrUpdateMemberId(memberId: InsertMemberId): Promise<MemberId>;
  deleteMemberId(id: string): Promise<void>;
  searchMemberIdsByUsername(username: string, guildId: string): Promise<(MemberId & { user: User })[]>;
  
  // Bot Configs
  getBotConfig(botType: string): Promise<BotConfig | undefined>;
  createOrUpdateBotConfig(config: InsertBotConfig): Promise<BotConfig>;
}

export class DatabaseStorage implements IStorage {

  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByDiscordId(discordId: string, guildId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      and(eq(users.discordId, discordId), eq(users.guildId, guildId))
    );
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  // Challenges
  async getChallenge(id: string): Promise<Challenge | undefined> {
    const [challenge] = await db.select().from(challenges).where(eq(challenges.id, id));
    return challenge || undefined;
  }

  async getChallengesByGuild(guildId: string): Promise<Challenge[]> {
    return await db.select().from(challenges).where(eq(challenges.guildId, guildId));
  }

  async createChallenge(insertChallenge: InsertChallenge): Promise<Challenge> {
    const [challenge] = await db
      .insert(challenges)
      .values(insertChallenge)
      .returning();
    return challenge;
  }

  async updateChallenge(id: string, updates: Partial<Challenge>): Promise<Challenge | undefined> {
    const [challenge] = await db
      .update(challenges)
      .set(updates)
      .where(eq(challenges.id, id))
      .returning();
    return challenge || undefined;
  }

  // User Stats
  async getUserStats(userId: string): Promise<UserStats | undefined> {
    const [stats] = await db.select().from(userStats).where(eq(userStats.userId, userId));
    return stats || undefined;
  }

  async createOrUpdateUserStats(insertStats: InsertUserStats): Promise<UserStats> {
    const existing = await this.getUserStats(insertStats.userId);
    if (existing) {
      const [updated] = await db
        .update(userStats)
        .set(insertStats)
        .where(eq(userStats.id, existing.id))
        .returning();
      return updated;
    } else {
      const [stats] = await db
        .insert(userStats)
        .values(insertStats)
        .returning();
      return stats;
    }
  }

  // Weight Logs
  async getWeightLogs(userId: string): Promise<WeightLog[]> {
    return await db.select().from(weightLogs)
      .where(eq(weightLogs.userId, userId))
      .orderBy(desc(weightLogs.loggedAt));
  }

  async createWeightLog(insertLog: InsertWeightLog): Promise<WeightLog> {
    const [log] = await db
      .insert(weightLogs)
      .values(insertLog)
      .returning();
    return log;
  }

  // Workout Plans
  async getWorkoutPlans(userId: string): Promise<WorkoutPlan[]> {
    return await db.select().from(workoutPlans).where(eq(workoutPlans.userId, userId));
  }

  async createWorkoutPlan(insertPlan: InsertWorkoutPlan): Promise<WorkoutPlan> {
    const [plan] = await db
      .insert(workoutPlans)
      .values(insertPlan)
      .returning();
    return plan;
  }

  async updateWorkoutPlan(id: string, updates: Partial<WorkoutPlan>): Promise<WorkoutPlan | undefined> {
    const [plan] = await db
      .update(workoutPlans)
      .set(updates)
      .where(eq(workoutPlans.id, id))
      .returning();
    return plan || undefined;
  }

  // Workout Logs
  async getWorkoutLogs(userId: string): Promise<WorkoutLog[]> {
    return await db.select().from(workoutLogs)
      .where(eq(workoutLogs.userId, userId))
      .orderBy(desc(workoutLogs.loggedAt));
  }

  async createWorkoutLog(insertLog: InsertWorkoutLog): Promise<WorkoutLog> {
    const [log] = await db
      .insert(workoutLogs)
      .values(insertLog)
      .returning();
    
    // Update workout stats after logging workout
    await this.updateWorkoutStatsAfterLog(insertLog.userId, insertLog.guildId);
    
    return log;
  }

  // Workout Stats
  async getWorkoutStats(userId: string): Promise<WorkoutStats | undefined> {
    const [stats] = await db.select().from(workoutStats).where(eq(workoutStats.userId, userId));
    return stats || undefined;
  }

  async createOrUpdateWorkoutStats(insertStats: InsertWorkoutStats): Promise<WorkoutStats> {
    const existingStats = await this.getWorkoutStats(insertStats.userId);
    
    if (existingStats) {
      const [updatedStats] = await db
        .update(workoutStats)
        .set(insertStats)
        .where(eq(workoutStats.userId, insertStats.userId))
        .returning();
      return updatedStats;
    } else {
      const [newStats] = await db
        .insert(workoutStats)
        .values(insertStats)
        .returning();
      return newStats;
    }
  }

  private async updateWorkoutStatsAfterLog(userId: string, guildId: string): Promise<void> {
    // Get all workout logs for this user
    const logs = await this.getWorkoutLogs(userId);
    
    // Calculate stats
    const totalWorkouts = logs.length;
    const favoriteExercise = this.getMostFrequentExercise(logs);
    const totalVolume = logs.reduce((sum, log) => sum + (log.weight || 0) * log.sets * log.reps, 0);
    const streakDays = this.calculateWorkoutStreak(logs);
    
    // Calculate weekly progress (workouts this week / target 5 workouts)
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of current week
    const thisWeekLogs = logs.filter(log => new Date(log.loggedAt) >= weekStart);
    const weeklyProgress = Math.min(100, (thisWeekLogs.length / 5) * 100);

    await this.createOrUpdateWorkoutStats({
      userId,
      totalWorkouts,
      weeklyProgress: Math.round(weeklyProgress),
      favoriteExercise,
      totalVolume,
      streakDays,
      guildId,
    });
  }

  private getMostFrequentExercise(logs: WorkoutLog[]): string {
    if (logs.length === 0) return "";
    
    const exerciseCounts: Record<string, number> = {};
    logs.forEach(log => {
      exerciseCounts[log.exerciseName] = (exerciseCounts[log.exerciseName] || 0) + 1;
    });
    
    return Object.entries(exerciseCounts).reduce((a, b) => a[1] > b[1] ? a : b)[0];
  }

  private calculateWorkoutStreak(logs: WorkoutLog[]): number {
    if (logs.length === 0) return 0;
    
    // Sort logs by date (newest first)
    const sortedLogs = logs.sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (const log of sortedLogs) {
      const logDate = new Date(log.loggedAt);
      logDate.setHours(0, 0, 0, 0);
      
      const daysDiff = Math.floor((currentDate.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysDiff === streak) {
        streak++;
        continue;
      } else if (daysDiff === streak + 1) {
        // Allow for 1-day gap (rest day)
        streak++;
        continue;
      } else {
        break;
      }
    }
    
    return streak;
  }

  // Diet Plans
  async getDietPlans(userId: string): Promise<DietPlan[]> {
    return await db.select().from(dietPlans).where(eq(dietPlans.userId, userId));
  }

  async createDietPlan(insertPlan: InsertDietPlan): Promise<DietPlan> {
    const [plan] = await db
      .insert(dietPlans)
      .values(insertPlan)
      .returning();
    return plan;
  }

  // Matches
  async getMatch(id: string): Promise<Match | undefined> {
    const [match] = await db.select().from(matches).where(eq(matches.id, id));
    return match || undefined;
  }

  async getMatchesByGuild(guildId: string): Promise<Match[]> {
    return await db.select().from(matches).where(eq(matches.guildId, guildId));
  }

  async createMatch(insertMatch: InsertMatch): Promise<Match> {
    const [match] = await db
      .insert(matches)
      .values(insertMatch)
      .returning();
    return match;
  }

  async updateMatch(id: string, updates: Partial<Match>): Promise<Match | undefined> {
    const [match] = await db
      .update(matches)
      .set(updates)
      .where(eq(matches.id, id))
      .returning();
    return match || undefined;
  }

  // Leaderboards
  async getLeaderboard(guildId: string, botType: string, month: string, year: number): Promise<Leaderboard[]> {
    return await db.select().from(leaderboards)
      .where(
        and(
          eq(leaderboards.guildId, guildId),
          eq(leaderboards.botType, botType),
          eq(leaderboards.month, month),
          eq(leaderboards.year, year),
          eq(leaderboards.isArchived, false) // Only get active entries, not archived
        )
      )
      .orderBy(desc(leaderboards.points));
  }
  
  async getArchivedWinners(guildId: string, botType: string, month: string, year: number): Promise<Leaderboard[]> {
    return await db.select().from(leaderboards)
      .where(
        and(
          eq(leaderboards.guildId, guildId),
          eq(leaderboards.botType, botType),
          eq(leaderboards.month, month),
          eq(leaderboards.year, year),
          eq(leaderboards.isArchived, true) // Only get archived winners
        )
      )
      .orderBy(asc(leaderboards.rank)); // Order by rank (1st, 2nd, 3rd)
  }

  async createOrUpdateLeaderboard(insertLeaderboard: InsertLeaderboard): Promise<Leaderboard> {
    const [existing] = await db.select().from(leaderboards)
      .where(
        and(
          eq(leaderboards.userId, insertLeaderboard.userId),
          eq(leaderboards.botType, insertLeaderboard.botType),
          eq(leaderboards.month, insertLeaderboard.month),
          eq(leaderboards.year, insertLeaderboard.year),
          eq(leaderboards.guildId, insertLeaderboard.guildId)
        )
      );

    if (existing) {
      const [updated] = await db
        .update(leaderboards)
        .set({
          points: (existing.points || 0) + (insertLeaderboard.points || 0),
          wins: (existing.wins || 0) + (insertLeaderboard.wins || 0),
          losses: (existing.losses || 0) + (insertLeaderboard.losses || 0)
        })
        .where(eq(leaderboards.id, existing.id))
        .returning();
      return updated;
    } else {
      const [leaderboard] = await db
        .insert(leaderboards)
        .values(insertLeaderboard)
        .returning();
      return leaderboard;
    }
  }

  async resetMonthlyLeaderboard(guildId: string, botType: string, targetMonth?: string, targetYear?: number): Promise<{ archivedWinners: Leaderboard[] }> {
    // Determine target period - if not specified, use current month for reset
    let resetMonth = targetMonth;
    let resetYear = targetYear;
    
    if (!resetMonth || !resetYear) {
      const currentDate = new Date();
      resetMonth = currentDate.toISOString().slice(0, 7);
      resetYear = currentDate.getFullYear();
    }
    
    // Get current top 3 before reset for the specified period
    const currentTop3 = await this.getLeaderboard(guildId, botType, resetMonth, resetYear);
    const top3Winners = currentTop3.slice(0, 3);
    
    // Archive the top 3 winners if they exist, preserving their original period
    const archivedWinners = [];
    for (let i = 0; i < top3Winners.length; i++) {
      const winner = top3Winners[i];
      const [archivedEntry] = await db.insert(leaderboards).values({
        userId: winner.userId,
        botType: winner.botType,
        points: winner.points,
        wins: winner.wins,
        losses: winner.losses,
        guildId: winner.guildId,
        month: winner.month, // Preserve original competition period
        year: winner.year,   // Preserve original competition period
        isArchived: true,
        archivedAt: new Date(), // Record when archived, but keep original period
        rank: i + 1, // 1st, 2nd, 3rd place
      }).returning();
      archivedWinners.push(archivedEntry);
    }
    
    // Delete all non-archived entries for the specified period
    await db.delete(leaderboards)
      .where(
        and(
          eq(leaderboards.guildId, guildId),
          eq(leaderboards.botType, botType),
          eq(leaderboards.month, resetMonth),
          eq(leaderboards.year, resetYear),
          eq(leaderboards.isArchived, false)
        )
      );
      
    return { archivedWinners };
  }

  // Member IDs
  async getMemberIds(userId: string): Promise<MemberId[]> {
    return await db.select().from(memberIds).where(eq(memberIds.userId, userId));
  }

  async createOrUpdateMemberId(insertMemberId: InsertMemberId): Promise<MemberId> {
    const [existing] = await db.select().from(memberIds)
      .where(
        and(
          eq(memberIds.userId, insertMemberId.userId),
          eq(memberIds.platform, insertMemberId.platform),
          eq(memberIds.guildId, insertMemberId.guildId)
        )
      );

    if (existing) {
      const [updated] = await db
        .update(memberIds)
        .set({ identifier: insertMemberId.identifier, updatedAt: new Date() })
        .where(eq(memberIds.id, existing.id))
        .returning();
      return updated;
    } else {
      const [memberId] = await db
        .insert(memberIds)
        .values(insertMemberId)
        .returning();
      return memberId;
    }
  }

  async deleteMemberId(id: string): Promise<void> {
    await db.delete(memberIds).where(eq(memberIds.id, id));
  }

  async searchMemberIdsByUsername(username: string, guildId: string): Promise<(MemberId & { user: User })[]> {
    return await db
      .select({
        id: memberIds.id,
        userId: memberIds.userId,
        platform: memberIds.platform,
        identifier: memberIds.identifier,
        guildId: memberIds.guildId,
        updatedAt: memberIds.updatedAt,
        user: users,
      })
      .from(memberIds)
      .innerJoin(users, eq(memberIds.userId, users.id))
      .where(
        and(
          eq(memberIds.guildId, guildId),
          ilike(users.username, `%${username}%`)
        )
      );
  }

  // Bot Configs
  async getBotConfig(botType: string): Promise<BotConfig | undefined> {
    const [config] = await db.select().from(botConfigs).where(eq(botConfigs.botType, botType));
    return config || undefined;
  }

  async createOrUpdateBotConfig(insertConfig: InsertBotConfig): Promise<BotConfig> {
    const existing = await this.getBotConfig(insertConfig.botType);
    if (existing) {
      const [updated] = await db
        .update(botConfigs)
        .set(insertConfig)
        .where(eq(botConfigs.id, existing.id))
        .returning();
      return updated;
    } else {
      const [config] = await db
        .insert(botConfigs)
        .values(insertConfig)
        .returning();
      return config;
    }
  }
}

export const storage = new DatabaseStorage();
