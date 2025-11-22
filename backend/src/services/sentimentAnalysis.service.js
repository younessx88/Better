const OpenAI = require('openai');
const logger = require('../config/logger');
const { cache } = require('../config/redis');
const { Review, Place } = require('../models');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

class SentimentAnalysisService {
  /**
   * Analyze sentiment of a single review
   */
  async analyzeReview(reviewText) {
    try {
      if (!reviewText || reviewText.length < 10) {
        return {
          sentiment: 'neutral',
          score: 0,
          emotions: [],
        };
      }

      const cacheKey = `sentiment:${this.hashText(reviewText)}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const prompt = `Analyze the sentiment of this review and extract key information:

Review: "${reviewText}"

Provide a JSON response with:
1. sentiment: positive/negative/neutral/mixed
2. score: -1 to 1 (negative to positive)
3. emotions: array of detected emotions (happy, disappointed, angry, excited, etc.)
4. themes: key themes mentioned (food, service, atmosphere, price, etc.)
5. pros: array of positive aspects mentioned
6. cons: array of negative aspects mentioned

Respond with ONLY valid JSON, no additional text.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a sentiment analysis expert. Always respond with valid JSON only.',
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

      // Cache for 24 hours
      await cache.set(cacheKey, analysis, 86400);

      return analysis;
    } catch (error) {
      logger.error('Analyze review error:', error);
      return {
        sentiment: 'neutral',
        score: 0,
        emotions: [],
        themes: [],
        pros: [],
        cons: [],
      };
    }
  }

  /**
   * Analyze all reviews for a place and generate summary
   */
  async analyzePlaceReviews(placeId) {
    try {
      const cacheKey = `sentiment:place:${placeId}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const reviews = await Review.findAll({
        where: { placeId, isActive: true },
        order: [['createdAt', 'DESC']],
        limit: 100,
      });

      if (reviews.length === 0) {
        return {
          overallSentiment: 'neutral',
          averageScore: 0,
          totalReviews: 0,
          sentimentDistribution: {},
          topThemes: [],
          commonPros: [],
          commonCons: [],
        };
      }

      // Analyze each review
      const analyses = await Promise.all(
        reviews.map(async (review) => {
          if (!review.content) return null;
          return await this.analyzeReview(review.content);
        })
      );

      const validAnalyses = analyses.filter((a) => a !== null);

      // Aggregate results
      const summary = this.aggregateAnalyses(validAnalyses);

      // Generate AI summary
      const aiSummary = await this.generatePlaceSummary(placeId, summary, reviews);

      const result = {
        ...summary,
        aiSummary,
        totalReviews: reviews.length,
        analyzedReviews: validAnalyses.length,
      };

      // Cache for 1 hour
      await cache.set(cacheKey, result, 3600);

      // Update place with AI summary
      await Place.update(
        { aiSummary },
        { where: { id: placeId } }
      );

      return result;
    } catch (error) {
      logger.error('Analyze place reviews error:', error);
      throw error;
    }
  }

  /**
   * Aggregate multiple review analyses
   */
  aggregateAnalyses(analyses) {
    const sentiments = {
      positive: 0,
      negative: 0,
      neutral: 0,
      mixed: 0,
    };

    const allEmotions = {};
    const allThemes = {};
    const allPros = [];
    const allCons = [];
    let totalScore = 0;

    analyses.forEach((analysis) => {
      // Count sentiments
      sentiments[analysis.sentiment]++;

      // Sum scores
      totalScore += analysis.score || 0;

      // Count emotions
      (analysis.emotions || []).forEach((emotion) => {
        allEmotions[emotion] = (allEmotions[emotion] || 0) + 1;
      });

      // Count themes
      (analysis.themes || []).forEach((theme) => {
        allThemes[theme] = (allThemes[theme] || 0) + 1;
      });

      // Collect pros and cons
      if (analysis.pros) allPros.push(...analysis.pros);
      if (analysis.cons) allCons.push(...analysis.cons);
    });

    // Calculate overall sentiment
    const totalAnalyses = analyses.length;
    const positivePercentage = (sentiments.positive / totalAnalyses) * 100;
    const negativePercentage = (sentiments.negative / totalAnalyses) * 100;

    let overallSentiment;
    if (positivePercentage > 60) overallSentiment = 'positive';
    else if (negativePercentage > 40) overallSentiment = 'negative';
    else if (positivePercentage > 40) overallSentiment = 'mixed';
    else overallSentiment = 'neutral';

    // Get top items
    const topEmotions = this.getTopItems(allEmotions, 5);
    const topThemes = this.getTopItems(allThemes, 10);
    const topPros = this.getMostCommon(allPros, 5);
    const topCons = this.getMostCommon(allCons, 5);

    return {
      overallSentiment,
      averageScore: totalScore / totalAnalyses,
      sentimentDistribution: {
        positive: Math.round(positivePercentage),
        negative: Math.round(negativePercentage),
        neutral: Math.round((sentiments.neutral / totalAnalyses) * 100),
        mixed: Math.round((sentiments.mixed / totalAnalyses) * 100),
      },
      topEmotions,
      topThemes,
      commonPros: topPros,
      commonCons: topCons,
    };
  }

  /**
   * Generate AI summary of place based on reviews
   */
  async generatePlaceSummary(placeId, analysis, reviews) {
    try {
      const place = await Place.findByPk(placeId);

      const recentReviews = reviews.slice(0, 10).map((r) => r.content).join('\n\n');

      const prompt = `Based on the following reviews and analysis, write a concise 2-3 sentence summary of this place:

Place: ${place.name}
Category: ${place.category}
Average Rating: ${place.averageRating}/5

Top Pros: ${analysis.commonPros.join(', ')}
Top Cons: ${analysis.commonCons.join(', ')}
Overall Sentiment: ${analysis.overallSentiment}

Recent Reviews:
${recentReviews}

Write a friendly, honest summary that captures the essence of what people think about this place.`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful city guide that summarizes places based on reviews.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 150,
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      logger.error('Generate place summary error:', error);
      return `${place.name} has an average rating of ${place.averageRating}/5 stars.`;
    }
  }

  /**
   * Enhance user review with AI
   */
  async enhanceReview(reviewText) {
    try {
      if (!reviewText || reviewText.length < 10) {
        return reviewText;
      }

      const prompt = `Enhance this review to make it more helpful and well-written, while maintaining the original sentiment and key points:

Original Review: "${reviewText}"

Guidelines:
- Keep the same sentiment and rating
- Fix grammar and spelling
- Make it more descriptive
- Keep it concise (2-4 sentences)
- Maintain the reviewer's voice

Enhanced Review:`;

      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful writing assistant that enhances reviews.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 200,
      });

      return completion.choices[0].message.content.trim();
    } catch (error) {
      logger.error('Enhance review error:', error);
      return reviewText;
    }
  }

  /**
   * Detect review quality issues
   */
  async detectReviewIssues(reviewText) {
    try {
      const issues = [];

      // Check length
      if (reviewText.length < 20) {
        issues.push({
          type: 'too_short',
          message: 'Review is very short. Consider adding more details.',
        });
      }

      // Check for spam keywords
      const spamKeywords = ['buy now', 'click here', 'discount code', 'promo', 'http'];
      const hasSpam = spamKeywords.some((keyword) =>
        reviewText.toLowerCase().includes(keyword)
      );

      if (hasSpam) {
        issues.push({
          type: 'potential_spam',
          message: 'Review may contain promotional content.',
        });
      }

      // Check for profanity (basic check)
      const profanityWords = ['fuck', 'shit', 'damn', 'hell', 'ass', 'bitch'];
      const hasProfanity = profanityWords.some((word) =>
        reviewText.toLowerCase().includes(word)
      );

      if (hasProfanity) {
        issues.push({
          type: 'profanity',
          message: 'Review contains profanity.',
        });
      }

      return issues;
    } catch (error) {
      logger.error('Detect review issues error:', error);
      return [];
    }
  }

  /**
   * Helper: Get top items from object
   */
  getTopItems(obj, limit) {
    return Object.entries(obj)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([item, count]) => ({ item, count }));
  }

  /**
   * Helper: Get most common items from array
   */
  getMostCommon(arr, limit) {
    const counts = {};
    arr.forEach((item) => {
      counts[item] = (counts[item] || 0) + 1;
    });

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([item]) => item);
  }

  /**
   * Helper: Hash text for caching
   */
  hashText(text) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return hash.toString();
  }
}

module.exports = new SentimentAnalysisService();
