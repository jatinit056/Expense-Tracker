# Expense Tracker Application

## Overview

A full-stack expense tracking web application built with Node.js and Express. The application allows users to register, authenticate, and manage their personal expenses with categorization and payment method tracking. It features a hybrid data storage approach that gracefully falls back to in-memory storage when MongoDB is unavailable, making it suitable for both development and production environments.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Backend Architecture
- **Framework**: Express.js with Node.js runtime
- **Authentication**: JWT-based authentication with bcrypt password hashing
- **Data Models**: Mongoose ODM for MongoDB with schema validation and indexing
- **Middleware**: Custom authentication middleware, CORS, body parsing, and static file serving
- **Fallback Storage**: In-memory storage system that mirrors MongoDB functionality when database is unavailable

### Frontend Architecture
- **Technology**: Vanilla JavaScript with HTML/CSS
- **Authentication Flow**: Client-side token management with localStorage persistence
- **UI States**: Dynamic UI rendering based on authentication status
- **API Communication**: RESTful API calls with bearer token authentication

### Data Storage Strategy
- **Primary**: MongoDB with Mongoose ODM
- **Fallback**: Custom in-memory storage class that maintains identical interface
- **Graceful Degradation**: Automatic detection of database availability with seamless fallback
- **Data Models**: User and Expense entities with proper relationships and validation

### Security Implementation
- **Password Security**: bcryptjs hashing with salt rounds
- **Session Management**: JWT tokens with configurable expiration
- **Input Validation**: Mongoose schema validation and data sanitization
- **Authentication Guards**: Protected routes with token verification middleware

### Application Features
- **User Management**: Registration, login, and profile management
- **Expense Tracking**: CRUD operations for expenses with categorization
- **Data Categorization**: Predefined categories (food, transport, shopping, etc.)
- **Payment Methods**: Support for cash, credit, debit, and online payments
- **Date Tracking**: Expense date management with automatic current date defaulting

## External Dependencies

### Core Dependencies
- **express**: Web application framework
- **mongoose**: MongoDB ODM for data modeling and validation
- **jsonwebtoken**: JWT implementation for authentication
- **bcryptjs**: Password hashing library
- **cors**: Cross-origin resource sharing middleware
- **dotenv**: Environment variable management

### Database
- **MongoDB Atlas**: Primary database service (cloud-hosted)
- **Local MongoDB**: Fallback option with connection detection
- **In-Memory Storage**: Development fallback when no database is available

### Authentication Libraries
- **passport**: Authentication middleware (imported but not actively used in main flow)
- **passport-local**: Local strategy for passport
- **express-session**: Session management middleware

### Utility Libraries
- **body-parser**: Request body parsing middleware
- **memoizee**: Function memoization library
- **openid-client**: OpenID Connect client library

### Development Dependencies
- **@types/node**: TypeScript definitions for Node.js
- **@types/memoizee**: TypeScript definitions for memoizee

The application is designed with flexibility in mind, supporting both cloud-based MongoDB deployments and local development environments without persistent storage requirements.