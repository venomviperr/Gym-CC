import { Client, GatewayIntentBits } from 'discord.js';
import { VenoxGymBot } from './venoxgym';
import { VenoxCpBot } from './venoxcp';
import { storage } from '../storage';

class BotManager {
  private venoxGymBot: VenoxGymBot | null = null;
  private venoxCpBot: VenoxCpBot | null = null;
  private isInitialized = false;

  async initialize() {
    if (this.isInitialized) return;

    try {
      // Get bot configurations
      const gymConfig = await storage.getBotConfig('venoxgym');
      const cpConfig = await storage.getBotConfig('venoxcp');

      // Get tokens from environment variables (override database tokens)
      const gymToken = process.env.DISCORD_BOT_TOKEN_VENOXGYM;
      const cpToken = process.env.DISCORD_BOT_TOKEN_VENOXCP;

      // Initialize VENOXGYM Bot
      if (gymConfig && gymToken && gymConfig.isActive) {
        const gymClient = new Client({
          intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMembers,
          ],
        });

        this.venoxGymBot = new VenoxGymBot(gymClient, storage);
        await this.venoxGymBot.start(gymToken);
        console.log('✅ VENOXGYM Bot started successfully');
      } else {
        console.log('⚠️ VENOXGYM Bot not started: missing token or inactive config');
      }

      // Initialize VENOXCP Bot
      if (cpConfig && cpToken && cpConfig.isActive) {
        const cpClient = new Client({
          intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMembers,
          ],
        });

        this.venoxCpBot = new VenoxCpBot(cpClient, storage);
        await this.venoxCpBot.start(cpToken);
        console.log('✅ VENOXCP Bot started successfully');
      } else {
        console.log('⚠️ VENOXCP Bot not started: missing token or inactive config');
      }

      this.isInitialized = true;
    } catch (error) {
      console.error('❌ Failed to initialize bots:', error);
    }
  }

  async restart() {
    await this.shutdown();
    this.isInitialized = false;
    await this.initialize();
  }

  async shutdown() {
    if (this.venoxGymBot) {
      await this.venoxGymBot.shutdown();
      this.venoxGymBot = null;
    }

    if (this.venoxCpBot) {
      await this.venoxCpBot.shutdown();
      this.venoxCpBot = null;
    }

    console.log('🔄 Bots shut down successfully');
  }

  getStatus() {
    return {
      venoxgym: {
        active: this.venoxGymBot?.isReady() || false,
        uptime: this.venoxGymBot?.getUptime() || 0,
      },
      venoxcp: {
        active: this.venoxCpBot?.isReady() || false,
        uptime: this.venoxCpBot?.getUptime() || 0,
      },
    };
  }
}

export const botManager = new BotManager();
