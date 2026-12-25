
const weatherForm = document.querySelector("#weatherForm");
const cityInput = document.querySelector("#cityInput");
const searchButton = document.querySelector("#searchButton");
const suggestions = document.querySelector("#suggestions");
const message = document.querySelector("#message");
const weatherResult = document.querySelector("#weatherResult");

let selectedLocation = null;
let searchTimer;

// Weather icons
function getWeatherIcon(code, isDay) {
    if (code === 0) return isDay ? "☀️" : "🌙";

    if ([1, 2].includes(code)) {
        return isDay ? "🌤️" : "☁️";
    }

    if ([3, 45, 48].includes(code)) return "☁️";

    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
        return "🌧️";
    }

    if ([71, 73, 75, 77, 85, 86].includes(code)) {
        return "❄️";
    }

    if ([95, 96, 97, 99].includes(code)) return "⛈️";

    return "🌡️";
}

// Change background according to weather
function changeBackground(code, isDay, snowfall = 0) {
    document.body.className = "weather-page";

    // Snow has priority, even at night
    if (snowfall > 0 || [71, 73, 75, 77, 85, 86].includes(code)) {
        document.body.classList.add("snowy");
        return;
    }

    if (!isDay) {
        document.body.classList.add("night");
        return;
    }

    if ([0, 1].includes(code)) {
        document.body.classList.add("sunny");
    } else if ([2, 3, 45, 48].includes(code)) {
        document.body.classList.add("cloudy");
    } else if (
        [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99].includes(code)
    ) {
        document.body.classList.add("rainy");
    } else {
        document.body.classList.add("cloudy");
    }
}

// Search suggestions
cityInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    selectedLocation = null;
    suggestions.innerHTML = "";

    const address = cityInput.value.trim();

    if (address.length < 2) return;

    searchTimer = setTimeout(async () => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);

        try {
            const response = await fetch(
                `/suggest?address=${encodeURIComponent(address)}`,
                { signal: controller.signal }
            );

            if (!response.ok) {
                throw new Error("Unable to search for this location.");
            }

            const locations = await response.json();
            suggestions.innerHTML = "";

            if (!locations.length) {
                suggestions.innerHTML =
                    '<div class="suggestion-item">No locations found.</div>';
                return;
            }

            locations.forEach((location) => {
                const item = document.createElement("div");
                item.className = "suggestion-item";

                item.textContent = [
                    location.name,
                    location.admin1,
                    location.country
                ].filter(Boolean).join(", ");

                item.addEventListener("click", () => {
                    selectedLocation = location;
                    cityInput.value = `${location.name}, ${location.country}`;
                    suggestions.innerHTML = "";
                });

                suggestions.appendChild(item);
            });

        } catch (error) {
            suggestions.innerHTML = "";

            if (error.name === "AbortError") {
                message.textContent = "Location search timed out. Please try again.";
            } else {
                message.textContent = error.message;
            }
        } finally {
            clearTimeout(timeout);
        }
    }, 350);
});

// Get weather
weatherForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const address = cityInput.value.trim();

    if (!address) {
        message.textContent = "Please enter a city name.";
        return;
    }

    clearTimeout(searchTimer);
    suggestions.innerHTML = "";

    searchButton.disabled = true;
    searchButton.textContent = "Loading...";
    message.textContent = "Getting weather information...";
    message.classList.remove("error-message");
    weatherResult.classList.add("hidden");

    const params = new URLSearchParams();

    // Send selected coordinates directly
    if (selectedLocation) {
        params.set("latitude", selectedLocation.latitude);
        params.set("longitude", selectedLocation.longitude);
        params.set("address", selectedLocation.name);
        params.set("country", selectedLocation.country || "");
        params.set("admin1", selectedLocation.admin1 || "");
    } else {
        // Send manually typed city
        params.set("address", address);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
        const response = await fetch(`/weather?${params.toString()}`, {
            signal: controller.signal
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to get weather.");
        }

        displayWeather(data);
        message.textContent = "";

    } catch (error) {
        message.classList.add("error-message");

        if (error.name === "AbortError") {
            message.textContent = "The request took too long. Please try again.";
        } else {
            message.textContent = error.message;
        }
    } finally {
        clearTimeout(timeout);
        searchButton.disabled = false;
        searchButton.textContent = "Get Weather";
    }
});

// Display weather
function displayWeather(data) {
    const location = data.location;
    const weather = data.weather;

    document.querySelector("#cityName").textContent = location.name;

    document.querySelector("#countryName").textContent =
        `${location.admin1 ? location.admin1 + ", " : ""}${location.country}`;

    document.querySelector("#description").textContent =
        weather.description;

    document.querySelector("#temperature").textContent =
        Math.round(weather.temperature);

    document.querySelector("#feelsLike").textContent =
        `${Math.round(weather.feelsLike)}°C`;

    document.querySelector("#humidity").textContent =
        `${weather.humidity}%`;

    document.querySelector("#windSpeed").textContent =
        `${weather.windSpeed} km/h`;

    document.querySelector("#precipitation").textContent =
        `${weather.precipitation} mm`;

    document.querySelector("#weatherIcon").textContent =
        getWeatherIcon(weather.code, weather.isDay);

    changeBackground(weather.code, weather.isDay, weather.snowfall);

    weatherResult.classList.remove("hidden");
}

// Hide suggestions when clicking outside
document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-box")) {
        suggestions.innerHTML = "";
    }
});
