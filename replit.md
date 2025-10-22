# Overview

VenoxBots is a Discord bot management dashboard that operates two specialized bots: VENOXGYM for fitness tracking and challenges, and VENOXCP for Call of Duty match organization. The application provides a comprehensive web interface for managing bot configurations, monitoring activities, and facilitating community engagement across fitness and gaming domains.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript in a Vite-powered single-page application
- **UI Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS styling
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Component Structure**: Modular design with reusable UI components, layout components, and page-specific components

## Backend Architecture
- **Runtime**: Node.js with Express.js RESTful API server
- **Database ORM**: Drizzle ORM with PostgreSQL database (configured for Neon Database)
- **Bot Framework**: Discord.js v14 for managing two separate Discord bot instances
- **File Handling**: Multer middleware for image and video uploads
- **Session Management**: PostgreSQL-based session storage with connect-pg-simple

## Database Design
- **Users Table**: Discord user profiles with guild associations
- **Challenges Table**: Fitness challenges with status tracking and evidence support
- **User Stats**: Personal fitness metrics including weight, height, goals, and activity levels
- **Weight Logs**: Time-series weight tracking data
- **Workout/Diet Plans**: Personalized fitness and nutrition recommendations
- **Matches**: Call of Duty match organization and scheduling
- **Leaderboards**: Monthly ranking systems for both bots
- **Member IDs**: Cross-platform gaming identifier management
- **Bot Configs**: Dynamic bot configuration and token management

## Bot Management System
- **Dual Bot Architecture**: Separate Discord client instances for VENOXGYM (fitness) and VENOXCP (gaming)
- **Command Registration**: Slash command support with parameter validation
- **Event Handling**: Message and interaction event processing
- **Status Monitoring**: Real-time bot status tracking and restart capabilities

## API Structure
- **RESTful Endpoints**: Organized by feature domain (bots, challenges, matches, etc.)
- **CRUD Operations**: Full create, read, update, delete support for all entities
- **File Upload Support**: Dedicated endpoints for challenge evidence uploads
- **Error Handling**: Centralized error middleware with appropriate HTTP status codes

# External Dependencies

## Core Dependencies
- **@neondatabase/serverless**: Neon Database PostgreSQL driver
- **discord.js**: Discord API client library for bot functionality
- **drizzle-orm**: Type-safe ORM for database operations
- **@tanstack/react-query**: Server state management and caching
- **@radix-ui/react-***: Accessible UI component primitives

## Development and Build Tools
- **Vite**: Frontend build tool and development server
- **TypeScript**: Static type checking across the entire application
- **Tailwind CSS**: Utility-first CSS framework
- **ESBuild**: Backend bundling for production deployment

## Replit-Specific Integrations
- **@replit/vite-plugin-runtime-error-modal**: Development error handling
- **@replit/vite-plugin-cartographer**: Development tooling integration
- **@replit/vite-plugin-dev-banner**: Development environment indicators

## Database and Storage
- **PostgreSQL**: Primary database via Neon Database service
- **File System**: Local file storage for uploaded media with configurable limits
- **Session Store**: PostgreSQL-backed session management

## Authentication and Security
- **Discord OAuth**: User authentication through Discord integration
- **Session-based Auth**: Server-side session management
- **Input Validation**: Zod schema validation for API endpoints
- **File Upload Security**: MIME type and size restrictions for uploads