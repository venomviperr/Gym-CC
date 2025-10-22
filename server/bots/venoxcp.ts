import { Client, Message, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { IStorage } from '../storage';

export class VenoxCpBot {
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
      console.log(`🎮 VENOXCP Bot is ready! Logged in as ${this.client.user?.tag}`);
      this.registerCommands();
    });

    this.client.on('messageCreate', this.handleMessage.bind(this));
    this.client.on('interactionCreate', this.handleInteraction.bind(this));
  }

  private async registerCommands() {
    const commands = [
      new SlashCommandBuilder()
        .setName('match')
        .setDescription('Create or manage Call of Duty matches')
        .addSubcommand(subcommand =>
          subcommand.setName('create')
            .setDescription('Create a new match')
            .addStringOption(option =>
              option.setName('type')
                .setDescription('Match type')
                .setRequired(true)
                .addChoices(
                  { name: '1v1', value: '1v1' },
                  { name: '2v2', value: '2v2' },
                  { name: '4v4', value: '4v4' }
                ))
            .addStringOption(option =>
              option.setName('when')
                .setDescription('When to play (e.g., "now", "in 1 hour", "tomorrow 8pm")')
                .setRequired(true)))
        .addSubcommand(subcommand =>
          subcommand.setName('join')
            .setDescription('Join an existing match')
            .addStringOption(option =>
              option.setName('match_id')
                .setDescription('Match ID to join')
                .setRequired(true)))
        .addSubcommand(subcommand =>
          subcommand.setName('complete')
            .setDescription('Mark a match as completed and record winner')
            .addStringOption(option =>
              option.setName('match_id')
                .setDescription('Match ID')
                .setRequired(true))
            .addUserOption(option =>
              option.setName('winner')
                .setDescription('Winner of the match')
                .setRequired(true))),

      new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View gaming leaderboards')
        .addStringOption(option =>
          option.setName('period')
            .setDescription('Time period')
            .setRequired(false)
            .addChoices(
              { name: 'This Month', value: 'current' },
              { name: 'Last Month', value: 'previous' },
              { name: 'All Time', value: 'all' }
            )),

      new SlashCommandBuilder()
        .setName('addid')
        .setDescription('Add or update your gaming platform IDs')
        .addStringOption(option =>
          option.setName('platform')
            .setDescription('Gaming platform')
            .setRequired(true)
            .addChoices(
              { name: 'Apex Legends', value: 'apex' },
              { name: 'Call of Duty', value: 'cod' },
              { name: 'Destiny 2', value: 'destiny' },
              { name: 'TikTok', value: 'tiktok' },
              { name: 'Twitch', value: 'twitch' }
            ))
        .addStringOption(option =>
          option.setName('identifier')
            .setDescription('Your username/ID for this platform')
            .setRequired(true)),

      new SlashCommandBuilder()
        .setName('searchid')
        .setDescription('Search for a member\'s gaming IDs')
        .addUserOption(option =>
          option.setName('member')
            .setDescription('Member to search for')
            .setRequired(true)),

      new SlashCommandBuilder()
        .setName('myids')
        .setDescription('View all your registered gaming IDs'),

      new SlashCommandBuilder()
        .setName('help')
        .setDescription('View all available VENOXCP commands and how to use them')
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
        case 'match':
          await this.handleMatch(interaction);
          break;
        case 'leaderboard':
          await this.handleLeaderboard(interaction);
          break;
        case 'addid':
          await this.handleAddId(interaction);
          break;
        case 'searchid':
          await this.handleSearchId(interaction);
          break;
        case 'myids':
          await this.handleMyIds(interaction);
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

  private async handleMatch(interaction: any) {
    const subcommand = interaction.options.getSubcommand();
    const user = interaction.user;

    // Ensure user exists in storage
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
      case 'create':
        const type = interaction.options.getString('type');
        const when = interaction.options.getString('when');
        
        // Parse scheduling (simplified - could be more sophisticated)
        let scheduledAt = new Date();
        if (when.toLowerCase().includes('tomorrow')) {
          scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        } else if (when.toLowerCase().includes('hour')) {
          const hours = parseInt(when.match(/\d+/)?.[0] || '1');
          scheduledAt = new Date(Date.now() + hours * 60 * 60 * 1000);
        }

        const match = await this.storage.createMatch({
          type,
          game: 'call-of-duty',
          players: [dbUser.id],
          status: 'scheduled',
          points: 1,
          guildId: interaction.guildId,
          scheduledAt,
        });

        const maxPlayers = type === '1v1' ? 2 : type === '2v2' ? 4 : 8;
        
        const embed = new EmbedBuilder()
          .setTitle('🎮 New COD Match Created!')
          .setColor('#F59E0B')
          .addFields(
            { name: 'Match Type', value: type, inline: true },
            { name: 'Players', value: `1/${maxPlayers}`, inline: true },
            { name: 'Scheduled', value: scheduledAt.toLocaleString(), inline: true },
            { name: 'Match ID', value: match.id, inline: false },
            { name: 'How to Join', value: `Use \`/match join ${match.id}\``, inline: false }
          )
          .setTimestamp()
          .setFooter({ text: 'React with 🎮 to join!' });

        const message = await interaction.reply({ embeds: [embed], fetchReply: true });
        await message.react('🎮');
        break;

      case 'join':
        const matchId = interaction.options.getString('match_id');
        const matchToJoin = await this.storage.getMatch(matchId);
        
        if (!matchToJoin) {
          await interaction.reply({ content: 'Match not found!', ephemeral: true });
          return;
        }

        if (matchToJoin.status !== 'scheduled') {
          await interaction.reply({ content: 'This match is no longer accepting players!', ephemeral: true });
          return;
        }

        const currentPlayers = Array.isArray(matchToJoin.players) ? matchToJoin.players : [];
        const maxPlayersForMatch = matchToJoin.type === '1v1' ? 2 : matchToJoin.type === '2v2' ? 4 : 8;

        if (currentPlayers.includes(dbUser.id)) {
          await interaction.reply({ content: 'You are already in this match!', ephemeral: true });
          return;
        }

        if (currentPlayers.length >= maxPlayersForMatch) {
          await interaction.reply({ content: 'This match is full!', ephemeral: true });
          return;
        }

        const updatedPlayers = [...currentPlayers, dbUser.id];
        const newStatus = updatedPlayers.length === maxPlayersForMatch ? 'in-progress' : 'scheduled';

        await this.storage.updateMatch(matchId, {
          players: updatedPlayers,
          status: newStatus,
        });

        await interaction.reply({
          content: `✅ Joined match! Players: ${updatedPlayers.length}/${maxPlayersForMatch}`,
          ephemeral: true
        });
        break;

      case 'complete':
        const completeMatchId = interaction.options.getString('match_id');
        const winner = interaction.options.getUser('winner');
        
        const matchToComplete = await this.storage.getMatch(completeMatchId);
        if (!matchToComplete) {
          await interaction.reply({ content: 'Match not found!', ephemeral: true });
          return;
        }

        const winnerUser = await this.storage.getUserByDiscordId(winner.id, interaction.guildId);
        if (!winnerUser) {
          await interaction.reply({ content: 'Winner not found in database!', ephemeral: true });
          return;
        }

        await this.storage.updateMatch(completeMatchId, {
          status: 'completed',
          winnerId: winnerUser.id,
          completedAt: new Date(),
        });

        // Update leaderboard
        const currentMonth = new Date().toISOString().slice(0, 7);
        const currentYear = new Date().getFullYear();
        
        await this.storage.createOrUpdateLeaderboard({
          userId: winnerUser.id,
          botType: 'venoxcp',
          points: matchToComplete.points || 1,
          wins: 1,
          losses: 0,
          guildId: interaction.guildId,
          month: currentMonth,
          year: currentYear,
        });

        const completedEmbed = new EmbedBuilder()
          .setTitle('🏆 Match Completed!')
          .setColor('#F59E0B')
          .addFields(
            { name: 'Winner', value: `<@${winner.id}>`, inline: true },
            { name: 'Points Awarded', value: `${matchToComplete.points || 1}`, inline: true },
            { name: 'Match Type', value: matchToComplete.type, inline: true }
          )
          .setTimestamp();

        await interaction.reply({ embeds: [completedEmbed] });
        break;
    }
  }

  private async handleLeaderboard(interaction: any) {
    const period = interaction.options.getString('period') || 'current';
    const currentDate = new Date();
    const currentMonth = currentDate.toISOString().slice(0, 7);
    const currentYear = currentDate.getFullYear();
    
    let month = currentMonth;
    let year = currentYear;
    
    if (period === 'previous') {
      const previousDate = new Date(currentDate.setMonth(currentDate.getMonth() - 1));
      month = previousDate.toISOString().slice(0, 7);
      year = previousDate.getFullYear();
    }

    let leaderboard;
    if (period === 'all') {
      // For all-time, we'd need to aggregate across all months
      leaderboard = await this.storage.getLeaderboard(interaction.guildId, 'venoxcp', month, year);
    } else {
      leaderboard = await this.storage.getLeaderboard(interaction.guildId, 'venoxcp', month, year);
    }

    if (leaderboard.length === 0) {
      await interaction.reply({ 
        content: 'No leaderboard data found for the specified period.', 
        ephemeral: true 
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('🏆 Gaming Leaderboard - Call of Duty')
      .setColor('#F59E0B')
      .setDescription(`**${period === 'current' ? 'This Month' : period === 'previous' ? 'Last Month' : 'All Time'}**`)
      .setTimestamp();

    for (let i = 0; i < Math.min(leaderboard.length, 10); i++) {
      const entry = leaderboard[i];
      const user = await this.storage.getUser(entry.userId);
      const rank = i + 1;
      const trophy = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}.`;
      
      embed.addFields({
        name: `${trophy} ${user?.username || 'Unknown'}`,
        value: `Points: ${entry.points} | Wins: ${entry.wins} | Losses: ${entry.losses}`,
        inline: false
      });
    }

    // Check if we need to announce monthly winners
    if (period === 'previous' && leaderboard.length >= 3) {
      const winners = leaderboard.slice(0, 3);
      const winnerAnnouncement = new EmbedBuilder()
        .setTitle('🎉 Monthly Winners Announced!')
        .setColor('#FFD700')
        .setDescription('Congratulations to our top 3 players!');
      
      for (let i = 0; i < winners.length; i++) {
        const user = await this.storage.getUser(winners[i].userId);
        const place = ['🥇 1st Place', '🥈 2nd Place', '🥉 3rd Place'][i];
        winnerAnnouncement.addFields({
          name: place,
          value: `${user?.username || 'Unknown'} - ${winners[i].points} points`,
          inline: true
        });
      }
      
      await interaction.followUp({ embeds: [winnerAnnouncement] });
    }

    await interaction.reply({ embeds: [embed] });
  }

  private async handleAddId(interaction: any) {
    const user = interaction.user;
    const platform = interaction.options.getString('platform');
    const identifier = interaction.options.getString('identifier');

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

    await this.storage.createOrUpdateMemberId({
      userId: dbUser.id,
      platform,
      identifier,
      guildId: interaction.guildId,
    });

    await interaction.reply({
      content: `✅ Updated your ${platform} ID to: ${identifier}`,
      ephemeral: true
    });
  }

  private async handleSearchId(interaction: any) {
    const targetUser = interaction.options.getUser('member');
    
    const dbUser = await this.storage.getUserByDiscordId(targetUser.id, interaction.guildId);
    if (!dbUser) {
      await interaction.reply({
        content: 'User not found in database.',
        ephemeral: true
      });
      return;
    }

    const memberIds = await this.storage.getMemberIds(dbUser.id);
    
    if (memberIds.length === 0) {
      await interaction.reply({
        content: `${targetUser.username} has no registered gaming IDs.`,
        ephemeral: true
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(`🎮 Gaming IDs for ${targetUser.username}`)
      .setColor('#F59E0B')
      .setTimestamp();

    memberIds.forEach(id => {
      const platformName = {
        apex: 'Apex Legends',
        cod: 'Call of Duty',
        destiny: 'Destiny 2',
        tiktok: 'TikTok',
        twitch: 'Twitch'
      }[id.platform] || id.platform;

      embed.addFields({
        name: platformName,
        value: id.identifier,
        inline: true
      });
    });

    await interaction.reply({ embeds: [embed] });
  }

  private async handleMyIds(interaction: any) {
    const user = interaction.user;
    
    const dbUser = await this.storage.getUserByDiscordId(user.id, interaction.guildId);
    if (!dbUser) {
      await interaction.reply({
        content: 'You have no registered gaming IDs. Use `/addid` to add some!',
        ephemeral: true
      });
      return;
    }

    const memberIds = await this.storage.getMemberIds(dbUser.id);
    
    if (memberIds.length === 0) {
      await interaction.reply({
        content: 'You have no registered gaming IDs. Use `/addid` to add some!',
        ephemeral: true
      });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle('🎮 Your Gaming IDs')
      .setColor('#F59E0B')
      .setTimestamp();

    memberIds.forEach(id => {
      const platformName = {
        apex: 'Apex Legends',
        cod: 'Call of Duty',
        destiny: 'Destiny 2',
        tiktok: 'TikTok',
        twitch: 'Twitch'
      }[id.platform] || id.platform;

      embed.addFields({
        name: platformName,
        value: id.identifier,
        inline: true
      });
    });

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }

  private async handleHelp(interaction: any) {
    const embed = new EmbedBuilder()
      .setTitle('🎮 VENOXCP Bot Commands')
      .setDescription('Here are all available Call of Duty gaming commands!')
      .setColor('#F59E0B')
      .addFields(
        {
          name: '🎯 /match',
          value: '**Create and manage Call of Duty matches**\n' +
                 '• `/match create` - Create a new match (1v1, 2v2, 4v4)\n' +
                 '• `/match join` - Join an existing match with match ID\n' +
                 '• `/match complete` - Mark match as completed and record winner\n' +
                 '• Example: `/match create type:1v1 when:now`'
        },
        {
          name: '🏆 /leaderboard',
          value: '**View gaming leaderboards**\n' +
                 '• See top players ranked by wins and points\n' +
                 '• Filter by: This Month, Last Month, or All Time\n' +
                 '• Track your ranking against other players\n' +
                 '• Example: `/leaderboard period:current`'
        },
        {
          name: '🆔 /addid',
          value: '**Add or update your gaming platform IDs**\n' +
                 '• Register your usernames for: Apex Legends, Call of Duty, Destiny 2, TikTok, Twitch\n' +
                 '• Keep your gaming profiles up to date\n' +
                 '• Example: `/addid platform:cod identifier:YourUsername#123`'
        },
        {
          name: '🔍 /searchid',
          value: '**Search for a member\'s gaming IDs**\n' +
                 '• Find gaming usernames for any server member\n' +
                 '• See all their registered platform IDs\n' +
                 '• Example: `/searchid member:@username`'
        },
        {
          name: '👤 /myids',
          value: '**View all your registered gaming IDs**\n' +
                 '• See a list of all your registered gaming profiles\n' +
                 '• Quick reference for your usernames across platforms\n' +
                 '• Example: `/myids`'
        },
        {
          name: '❓ /help',
          value: '**Show this help message**\n' +
                 '• Display all available commands and how to use them'
        }
      )
      .setFooter({ text: 'Dominate the battlefield with VENOXCP! 🎮' })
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
