const axios = require('axios');
const logger = require('../config/logger');
const { cache } = require('../config/redis');

const WEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;
const WEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';

class WeatherService {
  /**
   * Get current weather for a location
   */
  async getCurrentWeather(latitude, longitude) {
    try {
      const cacheKey = `weather:current:${latitude}:${longitude}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        logger.info('Returning cached weather data');
        return cached;
      }

      const response = await axios.get(`${WEATHER_BASE_URL}/weather`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: WEATHER_API_KEY,
          units: 'metric',
        },
      });

      const weather = {
        temperature: response.data.main.temp,
        feelsLike: response.data.main.feels_like,
        humidity: response.data.main.humidity,
        description: response.data.weather[0].description,
        main: response.data.weather[0].main,
        icon: response.data.weather[0].icon,
        windSpeed: response.data.wind.speed,
        clouds: response.data.clouds.all,
      };

      await cache.set(cacheKey, weather, 1800); // Cache for 30 minutes
      return weather;
    } catch (error) {
      logger.error('Weather getCurrentWeather error:', error.message);
      throw error;
    }
  }

  /**
   * Get weather forecast
   */
  async getForecast(latitude, longitude, days = 5) {
    try {
      const cacheKey = `weather:forecast:${latitude}:${longitude}:${days}`;
      const cached = await cache.get(cacheKey);

      if (cached) {
        return cached;
      }

      const response = await axios.get(`${WEATHER_BASE_URL}/forecast`, {
        params: {
          lat: latitude,
          lon: longitude,
          appid: WEATHER_API_KEY,
          units: 'metric',
          cnt: days * 8, // 8 forecasts per day (3-hour intervals)
        },
      });

      const forecast = response.data.list.map((item) => ({
        timestamp: item.dt,
        date: new Date(item.dt * 1000),
        temperature: item.main.temp,
        description: item.weather[0].description,
        main: item.weather[0].main,
        icon: item.weather[0].icon,
      }));

      await cache.set(cacheKey, forecast, 1800);
      return forecast;
    } catch (error) {
      logger.error('Weather getForecast error:', error.message);
      throw error;
    }
  }

  /**
   * Check if weather is good for outdoor activities
   */
  isGoodForOutdoor(weather) {
    const badWeatherConditions = ['Rain', 'Snow', 'Thunderstorm', 'Drizzle'];
    return !badWeatherConditions.includes(weather.main);
  }

  /**
   * Get weather-based recommendation type
   */
  getRecommendationType(weather) {
    if (this.isGoodForOutdoor(weather)) {
      if (weather.temperature > 20 && weather.temperature < 30) {
        return 'outdoor'; // Perfect for outdoor activities
      } else if (weather.temperature >= 30) {
        return 'shaded'; // Suggest places with shade/AC
      } else if (weather.temperature < 20) {
        return 'cozy'; // Suggest cozy indoor places
      }
    } else {
      return 'indoor'; // Bad weather, stay indoors
    }
    return 'any';
  }
}

module.exports = new WeatherService();
