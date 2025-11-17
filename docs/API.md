# CitySense API Documentation

Base URL: `http://localhost:5000/api/v1`

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

---

## Authentication Endpoints

### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": { ... },
    "token": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

### Login
```http
POST /auth/login
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "token": "jwt_access_token",
    "refreshToken": "jwt_refresh_token"
  }
}
```

### Get Current User
```http
GET /auth/me
```
**Auth Required:** Yes

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "preferences": { ... }
  }
}
```

---

## User Endpoints

### Get User Profile
```http
GET /users/profile
```
**Auth Required:** Yes

### Update User Profile
```http
PUT /users/profile
```
**Auth Required:** Yes

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "age": 28,
  "phoneNumber": "+1234567890"
}
```

### Get User Preferences
```http
GET /users/preferences
```
**Auth Required:** Yes

### Update User Preferences
```http
PUT /users/preferences
```
**Auth Required:** Yes

**Request Body:**
```json
{
  "personality": "introvert",
  "budget": "medium",
  "interests": ["food", "cafes", "nightlife"],
  "dietaryPreferences": ["vegetarian"],
  "favoriteAmbiance": ["quiet", "cozy"],
  "walkingDistanceKm": 2.0,
  "transportationModes": ["walk", "public_transport"],
  "preferredActivities": ["study", "work", "chill"],
  "cuisinePreferences": ["italian", "japanese"],
  "enableDailyBriefing": true,
  "dailyBriefingTime": "09:00"
}
```

---

## Recommendation Endpoints

### Get AI Recommendations
```http
POST /recommendations
```
**Auth Required:** Yes

**Request Body:**
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "activityMode": "study",
  "mood": "focused",
  "budget": "medium",
  "radius": 5000,
  "limit": 3
}
```

**Activity Modes:**
- `study`
- `work`
- `chill`
- `date`
- `food`
- `nightlife`
- `culture`
- `brunch`
- `walk`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "place": { ... },
      "score": 87.5,
      "explanation": "This cozy café is perfect for studying right now...",
      "crowdLevel": "low",
      "noiseLevel": "quiet",
      "estimatedTravelTime": {
        "distance": 1.2,
        "walkingTime": 14,
        "drivingTime": 4
      }
    }
  ]
}
```

### Get Trending Places
```http
GET /recommendations/trending?city=NewYork&limit=10
```
**Auth Required:** No

### Get Nearby Places
```http
GET /recommendations/nearby?latitude=40.7128&longitude=-74.0060&radius=5000
```
**Auth Required:** No

---

## Place Endpoints

### Get All Places
```http
GET /places?category=cafe&city=NewYork&minRating=4.0&limit=20&offset=0
```
**Auth Required:** No

### Get Place by ID
```http
GET /places/:id
```
**Auth Required:** No

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Cozy Café",
    "category": "cafe",
    "address": "123 Main St",
    "city": "New York",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "averageRating": 4.5,
    "totalReviews": 234,
    "priceLevel": 2,
    "hasWifi": true,
    "hasOutdoorSeating": true,
    "currentCrowdLevel": "medium",
    "currentNoiseLevel": "moderate",
    "studyFriendlinessScore": 4.2,
    "dateVibeScore": 3.8,
    "atmosphereScore": 4.5,
    "reviews": [ ... ]
  }
}
```

### Get Place Reviews
```http
GET /places/:id/reviews?limit=20&offset=0
```
**Auth Required:** No

### Get Crowd Data
```http
GET /places/:id/crowd
```
**Auth Required:** No (Premium for real-time data)

### Search Places
```http
POST /places/search
```
**Auth Required:** No

**Request Body:**
```json
{
  "query": "coffee shop",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "radius": 5000
}
```

---

## Review Endpoints

### Create Review
```http
POST /reviews
```
**Auth Required:** Yes

**Request Body:**
```json
{
  "placeId": "uuid",
  "rating": 4.5,
  "title": "Great place for studying!",
  "content": "I love this café. It's quiet, has good wifi...",
  "tags": ["quiet", "cozy", "good-wifi"],
  "cleanlinessRating": 5,
  "foodQualityRating": 4,
  "serviceRating": 5,
  "atmosphereRating": 4.5,
  "visitDate": "2025-11-15",
  "visitedFor": "study",
  "crowdLevel": "low",
  "noiseLevel": "quiet",
  "isAnonymous": false
}
```

### Update Review
```http
PUT /reviews/:id
```
**Auth Required:** Yes (must own review)

### Delete Review
```http
DELETE /reviews/:id
```
**Auth Required:** Yes (must own review)

### Mark Review as Helpful
```http
POST /reviews/:id/helpful
```
**Auth Required:** Yes

---

## List Endpoints

### Get All Lists
```http
GET /lists?type=system&city=NewYork&limit=20
```
**Auth Required:** No (shows only public + user's lists if authenticated)

**List Types:**
- `user` - User-created lists
- `system` - Auto-generated lists
- `curated` - Admin-curated lists

### Get List by ID
```http
GET /lists/:id
```
**Auth Required:** No (unless private list)

### Create List
```http
POST /lists
```
**Auth Required:** Yes

**Request Body:**
```json
{
  "name": "My Favorite Study Spots",
  "description": "Best cafés for studying",
  "category": "study",
  "city": "New York",
  "isPublic": false
}
```

### Update List
```http
PUT /lists/:id
```
**Auth Required:** Yes (must own list)

### Delete List
```http
DELETE /lists/:id
```
**Auth Required:** Yes (must own list)

### Add Place to List
```http
POST /lists/:id/places/:placeId
```
**Auth Required:** Yes (must own list)

### Remove Place from List
```http
DELETE /lists/:id/places/:placeId
```
**Auth Required:** Yes (must own list)

---

## Social Endpoints

### Get Friends
```http
GET /social/friends
```
**Auth Required:** Yes

### Send Friend Request
```http
POST /social/friends/:userId
```
**Auth Required:** Yes

### Accept Friend Request
```http
PUT /social/friends/:userId/accept
```
**Auth Required:** Yes

### Remove Friend
```http
DELETE /social/friends/:userId
```
**Auth Required:** Yes

### Get Activity Feed
```http
GET /social/feed
```
**Auth Required:** Yes

### Get Friends' Recommendations
```http
GET /social/friends/recommendations/:placeId
```
**Auth Required:** Yes

---

## Error Responses

All endpoints return errors in the following format:

```json
{
  "success": false,
  "message": "Error message here",
  "error": "Detailed error (only in development)"
}
```

**Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

---

## Rate Limiting

- Free tier: 100 requests per 15 minutes
- Premium tier: 1000 requests per 15 minutes
- Premium Plus: Unlimited

---

## Pagination

Endpoints that return lists support pagination:

```http
GET /places?limit=20&offset=0
```

**Response includes:**
```json
{
  "success": true,
  "data": [ ... ],
  "total": 150,
  "limit": 20,
  "offset": 0
}
```

---

**Version:** 1.0
**Last Updated:** 2025-11-17
