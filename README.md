# 🚀 CitySense — AI-Powered Personal City Guide & Social Discovery App

## Executive Summary

CitySense is a mobile-first AI platform that analyzes a city in real-time and tells users exactly where they should go based on their mood, activity, budget, food preferences, real-time crowd density, user reviews, friends' recommendations, weather, and trending hotspots.

**This is the future alternative to Google Maps + Tripadvisor + Yelp combined — but 100x smarter.**

## Core Value Proposition

Users no longer search for places. CitySense selects the perfect spot for them automatically.

- ❌ "Where should I go?"
- ✔️ "Here is your perfect place right now — go!"

## Target Users

- Students
- Travelers
- Digital nomads
- Remote workers
- Couples
- Solo explorers
- Locals wanting new spots
- Foodies
- Friend groups wanting to meet

## Key Features

### Core Features (MVP)
- ✅ AI Place Recommendation Engine
- ✅ Real-Time Popularity Detection
- ✅ Multiple Activity Modes (Study, Work, Chill, Date, Eat, Walk)
- ✅ User Personality Profiling
- ✅ Review Aggregation
- ✅ Smart Lists & Collections
- ✅ Map View & Navigation
- ✅ Social Sharing

### Advanced Features
- 🔄 Crowd Density Detection
- 🔄 Noise Level Insights
- 🔄 Weather-Aware Suggestions
- 🔄 Friends Recommendations
- 🔄 Daily City Briefing
- 🔄 Community Reviews & Ratings

### Bonus Innovation Features (Roadmap)
- 🔮 AI Mood Scanner
- 🔮 City Personality Map
- 🔮 Study Productivity Score
- 🔮 Date Vibe Score

## Technology Stack

### Backend
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL (primary), Redis (caching)
- **APIs**:
  - Google Places API
  - Yelp Fusion API
  - OpenWeatherMap API
  - OpenAI API (for AI recommendations)
- **Authentication**: JWT
- **Real-time**: WebSockets (Socket.io)

### Mobile App
- **Framework**: React Native
- **State Management**: Redux Toolkit
- **Maps**: React Native Maps
- **Navigation**: React Navigation

### Infrastructure
- **Cloud**: AWS / GCP
- **CDN**: Cloudflare
- **Caching**: Redis
- **Storage**: S3 (images)

## Project Structure

```
citysense/
├── backend/                 # Node.js Backend
│   ├── src/
│   │   ├── config/         # Configuration files
│   │   ├── controllers/    # Route controllers
│   │   ├── models/         # Database models
│   │   ├── services/       # Business logic
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Custom middleware
│   │   ├── utils/          # Utility functions
│   │   └── app.js          # Express app setup
│   ├── tests/              # Backend tests
│   ├── package.json
│   └── .env.example
│
├── mobile/                  # React Native App
│   ├── src/
│   │   ├── screens/        # App screens
│   │   ├── components/     # Reusable components
│   │   ├── navigation/     # Navigation config
│   │   ├── redux/          # State management
│   │   ├── services/       # API services
│   │   ├── utils/          # Utility functions
│   │   └── assets/         # Images, fonts, etc.
│   ├── android/            # Android project
│   ├── ios/                # iOS project
│   ├── package.json
│   └── App.js
│
├── docs/                    # Documentation
│   ├── API.md              # API documentation
│   ├── FSD.md              # Functional Spec
│   └── ARCHITECTURE.md     # Architecture docs
│
└── README.md               # This file
```

## Getting Started

### Prerequisites

- Node.js v18+ and npm
- PostgreSQL 14+
- Redis
- React Native development environment
- API Keys:
  - Google Places API
  - Yelp Fusion API
  - OpenWeatherMap API
  - OpenAI API

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your API keys and database credentials
npm run dev
```

### Mobile App Setup

```bash
cd mobile
npm install

# For iOS
cd ios && pod install && cd ..
npx react-native run-ios

# For Android
npx react-native run-android
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### User Profile
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/user/preferences` - Get user preferences
- `PUT /api/user/preferences` - Update preferences

### Recommendations
- `POST /api/recommendations` - Get AI recommendations
- `GET /api/recommendations/trending` - Get trending places
- `GET /api/recommendations/nearby` - Get nearby places

### Places
- `GET /api/places/:id` - Get place details
- `GET /api/places/:id/reviews` - Get place reviews
- `POST /api/places/:id/review` - Add review
- `GET /api/places/:id/crowd` - Get crowd data

### Lists
- `GET /api/lists` - Get smart lists
- `GET /api/lists/:id` - Get list details
- `POST /api/lists` - Create custom list
- `PUT /api/lists/:id` - Update list
- `DELETE /api/lists/:id` - Delete list

### Social
- `GET /api/social/friends` - Get friends
- `POST /api/social/friends/:id` - Add friend
- `GET /api/social/feed` - Get friends activity feed

## MVP Timeline (6-10 weeks)

### Week 1-2: Foundation
- [x] Project setup
- [ ] User authentication
- [ ] Database schema
- [ ] Basic API structure

### Week 3-4: Core Features
- [ ] Google Places integration
- [ ] AI recommendation engine v1
- [ ] User profile & preferences
- [ ] Activity modes (Study, Café, Food)

### Week 5-6: UI/UX
- [ ] Mobile app screens
- [ ] Map view
- [ ] Recommendation UI
- [ ] Onboarding flow

### Week 7-8: Advanced Features
- [ ] Review aggregation
- [ ] Smart lists
- [ ] Social sharing
- [ ] Real-time updates

### Week 9-10: Polish & Testing
- [ ] Testing & bug fixes
- [ ] Performance optimization
- [ ] Beta testing
- [ ] Launch preparation

## Monetization Model

### Free Tier
- Basic recommendations
- Limited daily suggestions
- Limited lists

### Premium ($3-$9/month)
- ✅ Unlimited recommendations
- ✅ Real-time crowd + noise data
- ✅ Advanced filters
- ✅ Personalized city profile
- ✅ Daily briefing
- ✅ Social graph

### Premium Plus ($49/year)
- ✅ All Premium features
- ✅ AI itinerary creation
- ✅ Family/group recommendations
- ✅ Exclusive hidden gems
- ✅ Priority updates

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is proprietary and confidential.

## Contact

For questions or support, please contact the development team.

---

**Built with ❤️ by the CitySense Team**
