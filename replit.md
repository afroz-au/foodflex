# Overview

This is a modern full-stack food delivery application built with React, Express, and PostgreSQL. The application provides a comprehensive platform where customers can browse restaurants, order food, and track deliveries, while vendors can manage their restaurant operations and orders. Key features include AI-powered food recommendations using Google's Gemini API, real-time order tracking via WebSockets, customer rewards system, and a responsive mobile-first design.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React with TypeScript**: Modern React application using functional components and hooks
- **Wouter**: Lightweight client-side routing library for navigation
- **TanStack Query**: Powerful data fetching and state management with caching and synchronization
- **Shadcn/ui + Radix UI**: Comprehensive component library built on Radix primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework for responsive design and theming
- **Framer Motion**: Animation library for smooth user interactions
- **Vite**: Fast build tool and development server

## Backend Architecture
- **Express.js**: RESTful API server with middleware-based architecture
- **TypeScript**: Type-safe server-side development
- **JWT Authentication**: Token-based authentication with bcrypt password hashing
- **WebSocket Server**: Real-time communication for order status updates
- **Modular Route Structure**: Clean separation of API endpoints and business logic

## Database Layer
- **PostgreSQL**: Primary relational database
- **Drizzle ORM**: Type-safe database operations with schema validation
- **Neon Database**: Serverless PostgreSQL hosting
- **Schema-driven Design**: Comprehensive data model covering users, restaurants, menu items, orders, carts, and rewards

## Key Design Patterns
- **Full-stack Type Safety**: Shared TypeScript schemas between frontend and backend
- **Repository Pattern**: Database storage abstraction layer for clean data access
- **JWT Middleware**: Authentication middleware for protected routes
- **Real-time Updates**: WebSocket integration for live order tracking
- **Component Composition**: Reusable UI components with consistent design system

# External Dependencies

## AI Integration
- **Google Gemini API**: AI-powered food recommendations based on user queries and menu analysis

## Database Services
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **@neondatabase/serverless**: Database client optimized for serverless environments

## Authentication & Security
- **JWT (jsonwebtoken)**: Token-based authentication
- **bcryptjs**: Password hashing and validation
- **connect-pg-simple**: PostgreSQL session store

## Real-time Communication
- **WebSocket (ws)**: Real-time bidirectional communication for order updates

## UI Framework & Styling
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling with custom design tokens
- **Framer Motion**: Animation and gesture library
- **Lucide React**: Modern icon library

## Development Tools
- **Vite**: Build tool and development server
- **ESBuild**: Fast JavaScript bundler for production
- **tsx**: TypeScript execution environment
- **Drizzle Kit**: Database migration and schema management

## Form Handling & Validation
- **React Hook Form**: Performant form library
- **Zod**: Schema validation for type-safe data handling
- **@hookform/resolvers**: Integration between React Hook Form and Zod

The application follows a modern full-stack architecture with strong type safety, real-time capabilities, and a focus on user experience through responsive design and AI-enhanced features.