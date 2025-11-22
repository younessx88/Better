const OpenAI = require('openai');
const logger = require('../config/logger');
const { User, UserPreference, Place, List } = require('../models');
const recommendationService = require('./recommendation.service');
const weatherService = require('./weather.service');
const { Op } = require('sequelize');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class DailyBriefingService {
  /**
   * Generate daily briefing for a user
   */
  async generateDailyBriefing(userId, latitude, longitude) {
    try {
      const user = await User.findByPk(userId, {
        include: [{ model: UserPreference, as: 'preferences' }],
      });

      if (!user || !user.preferences || !user.preferences.enableDailyBriefing) {
        return null;
      }

      const weather = await weatherService.getCurrentWeather(latitude, longitude);

      // Get personalized recommendations
      const recommendations = await recommendationService.getRecommendations(userId, {
        latitude,
        longitude,
        limit: 3,
      });

      // Get trending places
      const trendingPlaces = await Place.findAll({
        where: { isActive: true },
        order: [['viewCount', 'DESC']],
        limit: 3,
      });

      // Get new places (last 7 days)
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const newPlaces = await Place.findAll({
        where: {
          isActive: true,
          createdAt: { [Op.gte]: oneWeekAgo },
        },
        order: [['averageRating', 'DESC']],
        limit: 2,
      });

      // Generate AI briefing
      const aiSummary = await this.generateAIBriefing(
        user,
        weather,
        recommendations,
        trendingPlaces,
        newPlaces
      );

      const briefing = {
        greeting: this.getGreeting(user.firstName),
        date: new Date().toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        weather: {
          temperature: weather.temperature,
          description: weather.description,
          recommendation: weatherService.getRecommendationType(weather),
        },
        aiSummary,
        topRecommendations: recommendations.slice(0, 2),
        trending: trendingPlaces.slice(0, 2),
        newPlaces: newPlaces.slice(0, 2),
        personalizedTip: this.getPersonalizedTip(user.preferences),
      };

      return briefing;
    } catch (error) {
      logger.error('Generate daily briefing error:', error);
      throw error;
    }
  }

  /**
   * Generate AI-written briefing summary
   */
  async generateAIBriefing(user, weather, recommendations, trending, newPlaces) {
    try {
      const prompt = `Write a friendly, personalized daily city briefing for ${user.firstName}.

Weather: ${weather.temperature}°C, ${weather.description}

Top Recommendations:
${recommendations.map((r, i) => `${i + 1}. ${r.place.name} - ${r.explanation}`).join('\n')}

Trending Now:
${trending.map((p, i) => `${i + 1}. ${p.name} (${p.category})`).join('\n')}

New Places:
${newPlaces.map((p) => `- ${p.name}`).join('\n')}

Write a 2-3 sentence briefing that:
1. References the weather
2. Highlights the best recommendation for today
3. Has an upbeat, helpful tone

Keep it concise and actionable.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a friendly city guide assistant creating daily briefings.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 150,
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      logger.error('Generate AI briefing error:', error);
      return `Good morning, ${user.firstName}! The weather is ${weather.description} today. Check out the top recommendations below to make the most of your day!`;
    }
  }

  /**
   * Get personalized greeting
   */
  getGreeting(firstName) {
    const hour = new Date().getHours();

    if (hour < 12) return `Good morning, ${firstName}!`;
    if (hour < 18) return `Good afternoon, ${firstName}!`;
    return `Good evening, ${firstName}!`;
  }

  /**
   * Get personalized tip based on user preferences
   */
  getPersonalizedTip(preferences) {
    const tips = {
      introvert: [
        'Try visiting popular spots during off-peak hours for a quieter experience.',
        'Look for places with low crowd levels this morning.',
        'Consider booking ahead to avoid waiting in crowds.',
      ],
      extrovert: [
        'Check out the trending spots where the energy is high!',
        'Great day to explore new social venues.',
        'Connect with friends and try a new place together.',
      ],
      ambivert: [
        'Balance your day with both social and quiet activities.',
        'Mix up busy cafes and peaceful parks for variety.',
        'Try something new based on your mood.',
      ],
    };

    const personality = preferences?.personality || 'ambivert';
    const tipsList = tips[personality];
    return tipsList[Math.floor(Math.random() * tipsList.length)];
  }

  /**
   * Send daily briefing to all eligible users
   */
  async sendDailyBriefingsToAll() {
    try {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const currentTime = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;

      logger.info(`Sending daily briefings for time: ${currentTime}`);

      // Find users who want briefings at this time
      const preferences = await UserPreference.findAll({
        where: {
          enableDailyBriefing: true,
          dailyBriefingTime: currentTime,
        },
        include: [{ model: User, as: 'user' }],
      });

      logger.info(`Found ${preferences.length} users for daily briefings`);

      for (const pref of preferences) {
        try {
          // In production, you'd fetch the user's last known location
          // For now, use a default location
          const briefing = await this.generateDailyBriefing(
            pref.userId,
            40.7128, // Default NYC coordinates
            -74.0060
          );

          if (briefing) {
            // Send notification (implement with push notification service)
            await this.sendBriefingNotification(pref.user, briefing);
            logger.info(`Sent daily briefing to user ${pref.userId}`);
          }

          // Small delay to avoid overwhelming the system
          await new Promise((resolve) => setTimeout(resolve, 200));
        } catch (error) {
          logger.error(`Error sending briefing to user ${pref.userId}:`, error);
        }
      }

      logger.info('Finished sending daily briefings');
    } catch (error) {
      logger.error('Send daily briefings to all error:', error);
      throw error;
    }
  }

  /**
   * Send briefing notification to user
   */
  async sendBriefingNotification(user, briefing) {
    try {
      // TODO: Implement actual push notification
      // For now, just log
      logger.info(`📱 Notification for ${user.email}:`);
      logger.info(`Title: Your Daily CitySense Briefing`);
      logger.info(`Body: ${briefing.aiSummary}`);

      // In production, use FCM (Firebase Cloud Messaging) or similar:
      // await fcm.send({
      //   to: user.pushToken,
      //   notification: {
      //     title: 'Your Daily CitySense Briefing',
      //     body: briefing.aiSummary,
      //   },
      //   data: briefing,
      // });

      return true;
    } catch (error) {
      logger.error('Send briefing notification error:', error);
      return false;
    }
  }

  /**
   * Generate weekend briefing (more comprehensive)
   */
  async generateWeekendBriefing(userId, latitude, longitude) {
    try {
      const user = await User.findByPk(userId, {
        include: [{ model: UserPreference, as: 'preferences' }],
      });

      const recommendations = await recommendationService.getRecommendations(userId, {
        latitude,
        longitude,
        limit: 5,
      });

      // Get special weekend lists
      const weekendLists = await List.findAll({
        where: {
          type: 'system',
          category: { [Op.in]: ['brunch', 'nightlife', 'culture'] },
        },
        limit: 3,
      });

      const weather = await weatherService.getCurrentWeather(latitude, longitude);

      const briefing = {
        title: 'Your Weekend Guide',
        greeting: `Happy weekend, ${user.firstName}!`,
        weather,
        topPicks: recommendations.slice(0, 3),
        brunchSpots: recommendations.filter((r) =>
          r.place.category === 'restaurant'
        ).slice(0, 2),
        nightlife: recommendations.filter((r) =>
          r.place.category === 'bar' || r.place.category === 'night_club'
        ).slice(0, 2),
        culturalSpots: recommendations.filter((r) =>
          ['museum', 'art_gallery', 'theater'].includes(r.place.category)
        ).slice(0, 2),
        weekendTip: 'Book ahead for popular spots to avoid disappointment!',
      };

      return briefing;
    } catch (error) {
      logger.error('Generate weekend briefing error:', error);
      throw error;
    }
  }
}

module.exports = new DailyBriefingService();
