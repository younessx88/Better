const OpenAI = require('openai');
const logger = require('../config/logger');
const recommendationService = require('./recommendation.service');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class MoodScannerService {
  /**
   * Analyze mood from text input
   */
  async analyzeMoodFromText(text) {
    try {
      if (!text || text.length < 5) {
        return {
          mood: 'neutral',
          energy: 'medium',
          social: 'moderate',
          activitySuggestion: 'chill',
        };
      }

      const prompt = `Analyze the mood and emotional state from this text:

"${text}"

Provide a JSON response with:
1. mood: primary emotion (happy, sad, stressed, excited, romantic, energetic, calm, anxious, bored, etc.)
2. energy: energy level (low, medium, high)
3. social: social preference (introvert, moderate, extrovert)
4. activitySuggestion: best activity type (study, work, chill, date, nightlife, culture, food, walk)
5. keywords: array of relevant mood keywords
6. explanation: brief explanation of the mood analysis

Respond with ONLY valid JSON, no additional text.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert mood analyzer. Always respond with valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });

      const analysis = JSON.parse(completion.choices[0].message.content);
      return analysis;
    } catch (error) {
      logger.error('Analyze mood from text error:', error);
      return {
        mood: 'neutral',
        energy: 'medium',
        social: 'moderate',
        activitySuggestion: 'chill',
        keywords: [],
        explanation: 'Unable to analyze mood',
      };
    }
  }

  /**
   * Analyze mood from voice transcription
   * Note: Voice-to-text conversion would happen on the client side
   * This method processes the transcribed text
   */
  async analyzeMoodFromVoice(transcribedText, audioMetadata = {}) {
    try {
      const textMood = await this.analyzeMoodFromText(transcribedText);

      // In a real implementation, you could analyze:
      // - Speech rate (from audioMetadata)
      // - Tone/pitch (from audioMetadata)
      // - Pauses and hesitations
      // - Volume variations

      // For now, we'll enhance the text analysis
      const prompt = `Analyze the mood from this spoken text, considering it was said aloud:

"${transcribedText}"

Speaking Style Context:
- Was spoken naturally (not typed)
- May have vocal emphasis and tone

Provide a JSON response with:
1. mood: primary emotion detected
2. confidence: confidence level (0-100)
3. intensity: emotional intensity (low, medium, high)
4. activitySuggestion: best activity recommendation
5. explanation: brief mood analysis

Respond with ONLY valid JSON.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a mood analyzer specializing in spoken language analysis.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.4,
        response_format: { type: 'json_object' },
      });

      const voiceMood = JSON.parse(completion.choices[0].message.content);

      return {
        ...textMood,
        ...voiceMood,
        source: 'voice',
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error('Analyze mood from voice error:', error);
      return this.analyzeMoodFromText(transcribedText);
    }
  }

  /**
   * Get mood-based recommendations
   */
  async getMoodBasedRecommendations(userId, latitude, longitude, moodAnalysis) {
    try {
      const { activitySuggestion, mood, energy, social } = moodAnalysis;

      // Map mood to budget preference
      const budgetMap = {
        stressed: 'low', // Keep it simple
        sad: 'medium',
        happy: 'medium',
        excited: 'high',
        romantic: 'high',
        bored: 'medium',
        energetic: 'medium',
        calm: 'low',
      };

      const budget = budgetMap[mood] || 'medium';

      // Get recommendations based on mood
      const recommendations = await recommendationService.getRecommendations(userId, {
        latitude,
        longitude,
        activityMode: activitySuggestion,
        mood,
        budget,
        limit: 5,
      });

      return {
        moodAnalysis,
        recommendations,
        moodExplanation: this.getMoodExplanation(mood),
        activityReason: this.getActivityReason(activitySuggestion, mood),
      };
    } catch (error) {
      logger.error('Get mood-based recommendations error:', error);
      throw error;
    }
  }

  /**
   * Get mood explanation
   */
  getMoodExplanation(mood) {
    const explanations = {
      happy: 'You seem to be in a great mood! Time to enjoy something fun.',
      sad: 'It sounds like you need something comforting right now.',
      stressed: 'You might benefit from a relaxing environment.',
      excited: 'Your energy is high! Let\'s find something exciting.',
      romantic: 'Perfect mood for a special experience with someone.',
      energetic: 'You\'re ready for action! Let\'s find something active.',
      calm: 'You appreciate peace right now. Let\'s find a quiet spot.',
      anxious: 'A calming, familiar place might help you feel better.',
      bored: 'Let\'s discover something new and interesting!',
      tired: 'Maybe a cozy spot where you can relax?',
    };

    return explanations[mood] || 'Let\'s find the perfect place for you.';
  }

  /**
   * Get activity recommendation reason
   */
  getActivityReason(activity, mood) {
    const reasons = {
      study: `Based on your ${mood} mood, a focused study environment would be ideal.`,
      work: `You seem ready to be productive. Let's find a great workspace.`,
      chill: `Perfect time to relax. Let's find a comfortable spot.`,
      date: `Your mood suggests a romantic setting would be perfect.`,
      nightlife: `You're in the mood for some excitement and socializing!`,
      culture: `Great time to explore something artistic or cultural.`,
      food: `Let's satisfy your appetite with something delicious.`,
      walk: `A nice walk or outdoor activity could be just what you need.`,
    };

    return reasons[activity] || `This activity matches your current state of mind.`;
  }

  /**
   * Track mood history for a user
   */
  async saveMoodHistory(userId, moodAnalysis) {
    try {
      // TODO: Create MoodHistory model and save to database
      // For now, just log
      logger.info(`Mood tracked for user ${userId}: ${moodAnalysis.mood}`);

      // In production, you'd do something like:
      // const { MoodHistory } = require('../models');
      // await MoodHistory.create({
      //   userId,
      //   mood: moodAnalysis.mood,
      //   energy: moodAnalysis.energy,
      //   activitySuggestion: moodAnalysis.activitySuggestion,
      //   metadata: moodAnalysis,
      // });

      return true;
    } catch (error) {
      logger.error('Save mood history error:', error);
      return false;
    }
  }

  /**
   * Get mood trends for a user
   */
  async getMoodTrends(userId, days = 30) {
    try {
      // TODO: Implement with MoodHistory model
      // For now, return sample data
      return {
        userId,
        period: `Last ${days} days`,
        mostCommonMood: 'happy',
        averageEnergy: 'medium',
        moodDistribution: {
          happy: 40,
          neutral: 30,
          stressed: 20,
          sad: 10,
        },
        insights: [
          'You tend to be more energetic in the mornings',
          'Weekends show higher happiness levels',
          'Your mood improves after visiting cafes',
        ],
      };
    } catch (error) {
      logger.error('Get mood trends error:', error);
      return null;
    }
  }
}

module.exports = new MoodScannerService();
