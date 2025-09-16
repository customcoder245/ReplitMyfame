# MyFame Social App

## Overview

MyFame is a cross-platform social media application built with React Native and Expo. The app focuses on video sharing and social interactions, featuring user profiles, video posts, stories, comments, likes, and following mechanisms. It's designed to work seamlessly across iOS, Android, and web platforms.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React Native with Expo SDK ~51.0.36
- **Navigation**: React Navigation v6 with stack and bottom tab navigators
- **State Management**: Redux Toolkit with multiple reducers for user data, profiles, comments, and app state
- **UI Components**: Custom components with vector icons from Expo and React Native Vector Icons
- **TypeScript Support**: Partial TypeScript implementation with path aliases for better code organization
- **Cross-Platform**: Supports iOS, Android, and web with platform-specific configurations

### Authentication System
- **Context-based Auth**: Custom AuthContext for managing login/logout states
- **Social Login Integration**: Google Sign-In and Facebook SDK integration
- **Token Management**: AsyncStorage for persistent authentication tokens
- **User Session**: Automatic session restoration on app launch

### Data Management
- **API Integration**: Custom fetch-based API layer with centralized base URL configuration
- **Real-time Features**: Video streaming, comments, likes, and follower interactions
- **Caching Strategy**: Redux store for client-side state management
- **File Handling**: FormData-based file uploads for videos, images, and user profiles

### Media Handling
- **Camera Integration**: Expo Camera for video recording and photo capture
- **Video Processing**: Support for video merging, audio integration, and story uploads
- **Image Management**: Profile pictures, story images, and video thumbnails
- **Permissions**: Camera, microphone, and storage permissions management

### Content Features
- **Video Posts**: Upload, like, comment, and share functionality
- **Stories**: Temporary content with 24-hour visibility
- **User Profiles**: Customizable profiles with follower/following systems
- **Explore Feed**: Algorithm-based content discovery
- **Search**: Real-time search across users and content
- **Privacy Controls**: Private/public account settings and content restrictions

## External Dependencies

### Core Frameworks
- **Expo Platform**: Development, build, and deployment infrastructure
- **React Navigation**: Multi-level navigation system with stack and tab navigators
- **Redux Ecosystem**: State management with Redux Toolkit and React-Redux

### Social Authentication
- **Google Sign-In**: OAuth authentication for Android and iOS
- **Facebook SDK**: Social login and sharing capabilities
- **Firebase**: Project integration for analytics and crash reporting

### Media Services
- **Expo Camera**: Camera functionality across platforms
- **Expo AV**: Audio and video playback capabilities
- **React Native Vision Camera**: Advanced camera features and permissions

### Music Integration
- **Spotify API**: Music streaming integration for video backgrounds
- **Deezer API**: Alternative music source for trending tracks

### Backend Services
- **WordPress REST API**: Custom endpoints hosted at myfame.com/wp-json/
- **Firebase Services**: Analytics, crashlytics, and cloud storage
- **Custom API Endpoints**: User management, video processing, and social interactions

### Development Tools
- **EAS (Expo Application Services)**: Build and deployment pipeline
- **Metro Bundler**: JavaScript bundler with custom configuration
- **Babel**: JavaScript transpilation with Expo presets
- **TypeScript**: Type safety for critical components