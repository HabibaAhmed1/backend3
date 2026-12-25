
const request = require("request");

const forecast = (latitude, longitude, callback) => {

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}` +
        `&longitude=${longitude}` +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,snowfall,weather_code,wind_speed_10m&timezone=auto";

    request({
    url,
    json: true,
    timeout: 10000
}, (error, response, body) => {

        if (error) {
            return callback("Unable to connect to weather service.");
        }

        if (!response || response.statusCode !== 200) {
            return callback("Unable to get weather data.");
        }

        if (!body.current) {
            return callback("Weather data is unavailable.");
        }

        const current = body.current;

       const weatherCodes = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Light freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snowfall",
    73: "Moderate snowfall",
    75: "Heavy snowfall",
    77: "Snow grains",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    97: "Heavy thunderstorm",
    99: "Heavy thunderstorm with hail"
};
        const weatherCode = current.weather_code;

        const weather = {
            temperature: current.temperature_2m,
            feelsLike: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            precipitation: current.precipitation,
            snowfall: current.snowfall,
            description: weatherCodes[weatherCode] || "Unknown",
            isDay: current.is_day,
            code: weatherCode
        };

        callback(undefined, weather);
    });
};

module.exports = forecast;
