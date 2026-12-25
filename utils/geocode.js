
const request = require("request");

const geocode = (address, callback) => {

    const url =
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(address) +
        "&count=5&language=en&format=json";

    request({ url, json: true }, (error, response, body) => {

        if (error) {
            return callback("Unable to connect to location service.", []);
        }

        if (!response || response.statusCode !== 200) {
            return callback("Unable to find location.", []);
        }

        if (!body.results || body.results.length === 0) {
            return callback("Location not found.", []);
        }

        const locations = body.results.map((place) => ({
            name: place.name,
            country: place.country || "",
            admin1: place.admin1 || "",
            latitude: place.latitude,
            longitude: place.longitude
        }));

        callback(undefined, locations);
    });
};

module.exports = geocode;
