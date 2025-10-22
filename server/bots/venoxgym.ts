import { Client, Message, SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } from 'discord.js';
import { IStorage } from '../storage';
import multer from 'multer';
import path from 'path';

export class VenoxGymBot {
  private client: Client;
  private storage: IStorage;
  private startTime: number = 0;

  constructor(client: Client, storage: IStorage) {
    this.client = client;
    this.storage = storage;
    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.client.on('ready', () => {
      this.startTime = Date.now();
      console.log(`🏋️ VENOXGYM Bot is ready! Logged in as ${this.client.user?.tag}`);
      this.registerCommands();
    });

    this.client.on('messageCreate', this.handleMessage.bind(this));
    this.client.on('interactionCreate', this.handleInteraction.bind(this));
  }

  private async registerCommands() {
    const commands = [
      new SlashCommandBuilder()
        .setName('challenge')
        .setDescription('Challenge another member')
        .addUserOption(option => 
          option.setName('member')
            .setDescription('Member to challenge')
            .setRequired(true))
        .addStringOption(option =>
          option.setName('type')
            .setDescription('Challenge type')
            .setRequired(true)
            .addChoices(
              { name: 'Weight Loss', value: 'weight-loss' },
              { name: 'Push-ups', value: 'push-ups' },
              { name: 'Running Distance', value: 'running' },
              { name: 'Gym Streak', value: 'gym-streak' },
              { name: 'Custom', value: 'custom' }
            ))
        .addIntegerOption(option =>
          option.setName('duration')
            .setDescription('Challenge duration in days')
            .setRequired(true))
        .addStringOption(option =>
          option.setName('description')
            .setDescription('Challenge description')
            .setRequired(false)),

      new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Manage your fitness stats')
        .addSubcommand(subcommand =>
          subcommand.setName('set')
            .setDescription('Set your fitness stats')
            .addStringOption(option =>
              option.setName('gender')
                .setDescription('Your gender')
                .setRequired(true)
                .addChoices(
                  { name: 'Male', value: 'male' },
                  { name: 'Female', value: 'female' }
                ))
            .addIntegerOption(option =>
              option.setName('weight')
                .setDescription('Current weight in pounds')
                .setRequired(true))
            .addIntegerOption(option =>
              option.setName('height')
                .setDescription('Height in inches')
                .setRequired(true))
            .addIntegerOption(option =>
              option.setName('age')
                .setDescription('Your age in years')
                .setRequired(true)
                .setMinValue(13)
                .setMaxValue(100))
            .addStringOption(option =>
              option.setName('goal')
                .setDescription('Your fitness goal')
                .setRequired(true)
                .addChoices(
                  { name: 'Weight Loss', value: 'weight-loss' },
                  { name: 'Weight Gain', value: 'weight-gain' },
                  { name: 'Maintenance', value: 'maintenance' },
                  { name: 'Bulking', value: 'bulking' }
                )))
        .addSubcommand(subcommand =>
          subcommand.setName('log')
            .setDescription('Log your current weight')
            .addIntegerOption(option =>
              option.setName('weight')
                .setDescription('Current weight in pounds')
                .setRequired(true)))
        .addSubcommand(subcommand =>
          subcommand.setName('view')
            .setDescription('View your fitness stats and progress')),

      new SlashCommandBuilder()
        .setName('workout')
        .setDescription('Get personalized workout recommendations'),

      new SlashCommandBuilder()
        .setName('diet')
        .setDescription('Get personalized diet plan recommendations'),

      new SlashCommandBuilder()
        .setName('complete')
        .setDescription('Mark a challenge as completed')
        .addStringOption(option =>
          option.setName('challenge_id')
            .setDescription('Challenge ID')
            .setRequired(true))
        .addAttachmentOption(option =>
          option.setName('evidence')
            .setDescription('Upload proof of completion (image/video)')
            .setRequired(false)),

      new SlashCommandBuilder()
        .setName('help')
        .setDescription('View all available VENOXGYM commands and how to use them')
    ];

    await this.client.application?.commands.set(commands);
  }

  private async handleMessage(message: Message) {
    if (message.author.bot) return;
    // Handle any message-based interactions if needed
  }

  private async handleInteraction(interaction: any) {
    if (!interaction.isCommand()) return;

    const { commandName } = interaction;

    try {
      switch (commandName) {
        case 'challenge':
          await this.handleChallenge(interaction);
          break;
        case 'stats':
          await this.handleStats(interaction);
          break;
        case 'workout':
          await this.handleWorkout(interaction);
          break;
        case 'diet':
          await this.handleDiet(interaction);
          break;
        case 'complete':
          await this.handleComplete(interaction);
          break;
        case 'help':
          await this.handleHelp(interaction);
          break;
      }
    } catch (error) {
      console.error('Error handling interaction:', error);
      await interaction.reply({ 
        content: 'An error occurred while processing your command.', 
        ephemeral: true 
      });
    }
  }

  private async handleChallenge(interaction: any) {
    const challenger = interaction.user;
    const challenged = interaction.options.getUser('member');
    const type = interaction.options.getString('type');
    const duration = interaction.options.getInteger('duration');
    const description = interaction.options.getString('description') || '';

    if (challenged.bot) {
      await interaction.reply({ content: 'You cannot challenge a bot!', ephemeral: true });
      return;
    }

    if (challenger.id === challenged.id) {
      await interaction.reply({ content: 'You cannot challenge yourself!', ephemeral: true });
      return;
    }

    // Ensure both users exist in storage
    let challengerUser = await this.storage.getUserByDiscordId(challenger.id, interaction.guildId);
    if (!challengerUser) {
      challengerUser = await this.storage.createUser({
        discordId: challenger.id,
        username: challenger.username,
        discriminator: challenger.discriminator,
        avatar: challenger.avatar,
        guildId: interaction.guildId,
      });
    }

    let challengedUser = await this.storage.getUserByDiscordId(challenged.id, interaction.guildId);
    if (!challengedUser) {
      challengedUser = await this.storage.createUser({
        discordId: challenged.id,
        username: challenged.username,
        discriminator: challenged.discriminator,
        avatar: challenged.avatar,
        guildId: interaction.guildId,
      });
    }

    const challenge = await this.storage.createChallenge({
      challengerId: challengerUser.id,
      challengedId: challengedUser.id,
      type,
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} Challenge`,
      description,
      duration,
      status: 'pending',
      guildId: interaction.guildId,
    });

    const embed = new EmbedBuilder()
      .setTitle('🏋️ New Challenge Created!')
      .setColor('#10B981')
      .addFields(
        { name: 'Challenger', value: `<@${challenger.id}>`, inline: true },
        { name: 'Challenged', value: `<@${challenged.id}>`, inline: true },
        { name: 'Type', value: type, inline: true },
        { name: 'Duration', value: `${duration} days`, inline: true },
        { name: 'Description', value: description || 'No description provided', inline: false }
      )
      .setTimestamp()
      .setFooter({ text: `Challenge ID: ${challenge.id}` });

    await interaction.reply({ embeds: [embed] });

    // Send confirmation request to challenged user
    try {
      await challenged.send({
        content: `You've been challenged by ${challenger.username}! React with ✅ to accept or ❌ to decline.`,
        embeds: [embed]
      });
    } catch (error) {
      console.log('Could not send DM to challenged user');
    }
  }

  private async handleStats(interaction: any) {
    const subcommand = interaction.options.getSubcommand();
    const user = interaction.user;

    let dbUser = await this.storage.getUserByDiscordId(user.id, interaction.guildId);
    if (!dbUser) {
      dbUser = await this.storage.createUser({
        discordId: user.id,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar,
        guildId: interaction.guildId,
      });
    }

    switch (subcommand) {
      case 'set':
        const gender = interaction.options.getString('gender');
        const age = interaction.options.getInteger('age');
        const weight = interaction.options.getInteger('weight');
        const height = interaction.options.getInteger('height');
        const goal = interaction.options.getString('goal');

        await this.storage.createOrUpdateUserStats({
          userId: dbUser.id,
          gender,
          age,
          currentWeight: weight,
          height,
          goal,
          guildId: interaction.guildId,
        });

        await interaction.reply({
          content: '✅ Your fitness stats have been updated!',
          ephemeral: true
        });
        break;

      case 'log':
        const newWeight = interaction.options.getInteger('weight');
        
        await this.storage.createWeightLog({
          userId: dbUser.id,
          weight: newWeight,
          guildId: interaction.guildId,
        });

        const stats = await this.storage.getUserStats(dbUser.id);
        if (stats) {
          await this.storage.createOrUpdateUserStats({
            ...stats,
            currentWeight: newWeight,
          });
        }

        await interaction.reply({
          content: `📊 Weight logged: ${newWeight} lbs`,
          ephemeral: true
        });
        break;

      case 'view':
        const userStats = await this.storage.getUserStats(dbUser.id);
        const weightLogs = await this.storage.getWeightLogs(dbUser.id);

        if (!userStats) {
          await interaction.reply({
            content: 'No stats found. Use `/stats set` to add your information first.',
            ephemeral: true
          });
          return;
        }

        const embed = new EmbedBuilder()
          .setTitle('📊 Your Fitness Stats')
          .setColor('#10B981')
          .addFields(
            { name: 'Gender', value: userStats.gender, inline: true },
            { name: 'Current Weight', value: `${userStats.currentWeight} lbs`, inline: true },
            { name: 'Height', value: `${userStats.height} inches`, inline: true },
            { name: 'Goal', value: userStats.goal || 'Not set', inline: true },
            { name: 'Weight Logs', value: `${weightLogs.length} entries`, inline: true }
          )
          .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
        break;
    }
  }

  private async handleWorkout(interaction: any) {
    const user = interaction.user;
    
    let dbUser = await this.storage.getUserByDiscordId(user.id, interaction.guildId);
    if (!dbUser) {
      await interaction.reply({
        content: 'Please set your fitness stats first using `/stats set`',
        ephemeral: true
      });
      return;
    }

    const userStats = await this.storage.getUserStats(dbUser.id);
    if (!userStats) {
      await interaction.reply({
        content: 'Please set your fitness stats first using `/stats set`',
        ephemeral: true
      });
      return;
    }

    // Generate workout plan based on user stats
    const workoutPlan = this.generateWorkoutPlan(userStats);
    
    const embed = new EmbedBuilder()
      .setTitle('🏋️ Your Weekly Workout Plan')
      .setColor('#10B981')
      .setDescription('Personalized workout schedule based on your fitness goals')
      .setTimestamp();

    workoutPlan.forEach((day, index) => {
      const dayName = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][index];
      if (day.restDay) {
        embed.addFields({ name: dayName, value: '😴 Rest Day', inline: true });
      } else {
        const exercises = day.exercises.map((ex: any) => `• ${ex.name} - ${ex.sets}x${ex.reps}`).join('\n');
        embed.addFields({ name: dayName, value: exercises, inline: true });
      }
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  private async handleDiet(interaction: any) {
    const user = interaction.user;
    
    let dbUser = await this.storage.getUserByDiscordId(user.id, interaction.guildId);
    if (!dbUser) {
      await interaction.reply({
        content: 'Please set your fitness stats first using `/stats set`',
        ephemeral: true
      });
      return;
    }

    const userStats = await this.storage.getUserStats(dbUser.id);
    if (!userStats) {
      await interaction.reply({
        content: 'Please set your fitness stats first using `/stats set`',
        ephemeral: true
      });
      return;
    }

    const dietPlan = this.generateDietPlan(userStats);
    
    const embed = new EmbedBuilder()
      .setTitle('🍎 Your Personalized Diet Plan')
      .setColor('#10B981')
      .setDescription(`Diet plan for ${userStats.goal}`)
      .addFields(
        { name: 'Daily Calories', value: `${dietPlan.calories} kcal`, inline: true },
        { name: 'Protein', value: `${dietPlan.protein}g`, inline: true },
        { name: 'Carbs', value: `${dietPlan.carbs}g`, inline: true },
        { name: 'Fats', value: `${dietPlan.fats}g`, inline: true }
      )
      .setTimestamp();

    dietPlan.meals.forEach((meal: any) => {
      embed.addFields({ 
        name: meal.type, 
        value: meal.foods.map((food: any) => `• ${food.name} - ${food.calories} kcal`).join('\n'),
        inline: false 
      });
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  private async handleComplete(interaction: any) {
    const challengeId = interaction.options.getString('challenge_id');
    const evidence = interaction.options.getAttachment('evidence');

    const challenge = await this.storage.getChallenge(challengeId);
    if (!challenge) {
      await interaction.reply({ content: 'Challenge not found!', ephemeral: true });
      return;
    }

    if (challenge.status !== 'in-progress') {
      await interaction.reply({ content: 'This challenge is not in progress!', ephemeral: true });
      return;
    }

    const user = await this.storage.getUserByDiscordId(interaction.user.id, interaction.guildId);
    if (!user || (user.id !== challenge.challengerId && user.id !== challenge.challengedId)) {
      await interaction.reply({ content: 'You are not part of this challenge!', ephemeral: true });
      return;
    }

    let evidenceUrl = null;
    if (evidence) {
      evidenceUrl = evidence.url;
    }

    await this.storage.updateChallenge(challengeId, {
      status: 'completed',
      winnerId: user.id,
      evidenceUrl,
      completedAt: new Date(),
    });

    // Award point to leaderboard
    const currentMonth = new Date().toISOString().slice(0, 7);
    const currentYear = new Date().getFullYear();
    
    await this.storage.createOrUpdateLeaderboard({
      userId: user.id,
      botType: 'venoxgym',
      points: 1,
      wins: 1,
      losses: 0,
      guildId: interaction.guildId,
      month: currentMonth,
      year: currentYear,
    });

    const embed = new EmbedBuilder()
      .setTitle('🏆 Challenge Completed!')
      .setColor('#10B981')
      .addFields(
        { name: 'Winner', value: `<@${interaction.user.id}>`, inline: true },
        { name: 'Points Awarded', value: '1 point', inline: true }
      )
      .setTimestamp();

    if (evidenceUrl) {
      embed.setImage(evidenceUrl);
    }

    await interaction.reply({ embeds: [embed] });
  }

  private generateWorkoutPlan(userStats: any) {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const plan = [];

    for (let i = 0; i < 7; i++) {
      if (i === 5 || i === 6) { // Weekend rest days
        plan.push({ day: days[i], restDay: true, exercises: [] });
      } else {
        const exercises = this.getExercisesForDay(i, userStats);
        plan.push({ day: days[i], restDay: false, exercises });
      }
    }

    return plan;
  }

  private getExercisesForDay(dayIndex: number, userStats: any) {
    const exercisesByDay = [
      // Monday - Chest & Triceps
      [
        { name: 'Push-ups', sets: 3, reps: '12-15' },
        { name: 'Bench Press', sets: 3, reps: '8-12' },
        { name: 'Tricep Dips', sets: 3, reps: '10-15' },
        { name: 'Chest Fly', sets: 3, reps: '12-15' }
      ],
      // Tuesday - Back & Biceps
      [
        { name: 'Pull-ups', sets: 3, reps: '8-12' },
        { name: 'Bent Over Rows', sets: 3, reps: '10-12' },
        { name: 'Bicep Curls', sets: 3, reps: '12-15' },
        { name: 'Lat Pulldowns', sets: 3, reps: '10-12' }
      ],
      // Wednesday - Legs
      [
        { name: 'Squats', sets: 3, reps: '12-15' },
        { name: 'Lunges', sets: 3, reps: '10 each leg' },
        { name: 'Calf Raises', sets: 3, reps: '15-20' },
        { name: 'Leg Press', sets: 3, reps: '12-15' }
      ],
      // Thursday - Shoulders & Abs
      [
        { name: 'Shoulder Press', sets: 3, reps: '10-12' },
        { name: 'Lateral Raises', sets: 3, reps: '12-15' },
        { name: 'Planks', sets: 3, reps: '30-60 sec' },
        { name: 'Crunches', sets: 3, reps: '15-20' }
      ],
      // Friday - Full Body
      [
        { name: 'Burpees', sets: 3, reps: '8-12' },
        { name: 'Mountain Climbers', sets: 3, reps: '20-30' },
        { name: 'Jumping Jacks', sets: 3, reps: '30-45' },
        { name: 'Push-up to T', sets: 3, reps: '10-12' }
      ]
    ];

    return exercisesByDay[dayIndex] || [];
  }

  private generateDietPlan(userStats: any) {
    // Calculate BMR using Harris-Benedict equation
    let bmr;
    if (userStats.gender === 'male') {
      bmr = 88.362 + (13.397 * (userStats.currentWeight * 0.453592)) + (4.799 * (userStats.height * 2.54)) - (5.677 * 25); // assuming age 25
    } else {
      bmr = 447.593 + (9.247 * (userStats.currentWeight * 0.453592)) + (3.098 * (userStats.height * 2.54)) - (4.330 * 25);
    }

    // Adjust for activity level and goals
    let calories = bmr * 1.55; // moderate activity
    if (userStats.goal === 'weight-loss') calories *= 0.8;
    if (userStats.goal === 'weight-gain' || userStats.goal === 'bulking') calories *= 1.2;

    const protein = Math.round((userStats.currentWeight * 0.8));
    const fats = Math.round(calories * 0.25 / 9);
    const carbs = Math.round((calories - (protein * 4) - (fats * 9)) / 4);

    return {
      calories: Math.round(calories),
      protein,
      carbs,
      fats,
      meals: [
        {
          type: 'Breakfast',
          foods: [
            { name: 'Oatmeal with berries', calories: 300 },
            { name: 'Greek yogurt', calories: 150 },
            { name: 'Banana', calories: 100 }
          ]
        },
        {
          type: 'Lunch',
          foods: [
            { name: 'Grilled chicken breast', calories: 250 },
            { name: 'Brown rice', calories: 200 },
            { name: 'Mixed vegetables', calories: 100 }
          ]
        },
        {
          type: 'Dinner',
          foods: [
            { name: 'Salmon fillet', calories: 300 },
            { name: 'Sweet potato', calories: 150 },
            { name: 'Green salad', calories: 80 }
          ]
        },
        {
          type: 'Snacks',
          foods: [
            { name: 'Protein shake', calories: 200 },
            { name: 'Almonds', calories: 170 }
          ]
        }
      ]
    };
  }

  private async handleHelp(interaction: any) {
    const embed = new EmbedBuilder()
      .setTitle('🏋️ VENOXGYM Bot Commands')
      .setDescription('Here are all available fitness commands to help you on your journey!')
      .setColor('#10B981')
      .addFields(
        {
          name: '💪 /challenge',
          value: '**Challenge another member to a fitness competition**\n' +
                 '• Choose from: Weight Loss, Push-ups, Running, Gym Streak, or Custom\n' +
                 '• Set duration in days and add optional description\n' +
                 '• Example: `/challenge @user type:push-ups duration:7`'
        },
        {
          name: '📊 /stats',
          value: '**Manage your fitness statistics**\n' +
                 '• `/stats set` - Set your gender, age, weight, height, and fitness goal\n' +
                 '• `/stats log` - Log your current weight for tracking\n' +
                 '• `/stats view` - View your fitness stats and progress history\n' +
                 '• Example: `/stats set gender:male age:25 weight:180 height:72 goal:weight-loss`'
        },
        {
          name: '🏃 /workout',
          value: '**Get personalized workout recommendations**\n' +
                 '• Automatically generates a workout plan based on your stats and goals\n' +
                 '• Includes exercises, sets, reps, and rest times\n' +
                 '• Example: `/workout`'
        },
        {
          name: '🍎 /diet',
          value: '**Get personalized diet plan**\n' +
                 '• Receive nutrition recommendations tailored to your goals\n' +
                 '• Includes calorie targets, macros, and meal suggestions\n' +
                 '• Example: `/diet`'
        },
        {
          name: '✅ /complete',
          value: '**Mark a challenge as completed**\n' +
                 '• Submit your challenge ID and optional proof (image/video)\n' +
                 '• Earn points on the leaderboard for completing challenges\n' +
                 '• Example: `/complete challenge_id:abc123 evidence:[upload]`'
        },
        {
          name: '❓ /help',
          value: '**Show this help message**\n' +
                 '• Display all available commands and how to use them'
        }
      )
      .setFooter({ text: 'Track your fitness journey with VENOXGYM! 💪' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  async start(token: string) {
    await this.client.login(token);
  }

  async shutdown() {
    this.client.destroy();
  }

  isReady(): boolean {
    return this.client.isReady();
  }

  getUptime(): number {
    return this.startTime ? Date.now() - this.startTime : 0;
  }
}
