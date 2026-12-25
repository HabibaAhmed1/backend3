
const http = require("http");
const fs = require("fs");
const path = require("path");
const Handlebars = require("handlebars");

const geocode = require("./utils/geocode");
const forecast = require("./utils/forecast");

const PORT = 3000;

const publicDirectory = path.join(__dirname, "public");
const viewsDirectory = path.join(__dirname, "templates", "views");
const partialsDirectory = path.join(__dirname, "templates", "partials");

// Register Handlebars partials
["header", "footer"].forEach((name) => {
    const content = fs.readFileSync(
        path.join(partialsDirectory, `${name}.hbs`),
        "utf8"
    );

    Handlebars.registerPartial(name, content);
});

// Send JSON response
const sendJSON = (res, statusCode, data) => {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8"
    });

    res.end(JSON.stringify(data));
};

// Render HBS pages
const renderPage = (res, fileName, statusCode = 200, data = {}) => {
    const filePath = path.join(viewsDirectory, fileName);

    fs.readFile(filePath, "utf8", (error, content) => {
        if (error) {
            res.writeHead(500);
            return res.end("Unable to load page.");
        }

        const template = Handlebars.compile(content);
        const html = template(data);

        res.writeHead(statusCode, {
            "Content-Type": "text/html; charset=utf-8"
        });

        res.end(html);
    });
};

// Serve CSS and JavaScript
const serveStatic = (pathname, res) => {
    const filePath = path.resolve(
        publicDirectory,
        "." + pathname
    );

    if (!filePath.startsWith(publicDirectory + path.sep)) {
        res.writeHead(403);
        return res.end("Forbidden");
    }

    const contentTypes = {
        ".css": "text/css",
        ".js": "text/javascript"
    };

    const extension = path.extname(filePath);

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(404);
            return res.end("File not found.");
        }

        res.writeHead(200, {
            "Content-Type": contentTypes[extension] || "text/plain"
        });

        res.end(content);
    });
};

// Create server
const server = http.createServer((req, res) => {

    const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
    const pathname = parsedUrl.pathname;

    // Home page
    if (pathname === "/" && req.method === "GET") {
        return renderPage(res, "index.hbs", 200, {
            title: "Weather App"
        });
    }

    // Suggestions
    if (pathname === "/suggest" && req.method === "GET") {
        const address = parsedUrl.searchParams.get("address");

        if (!address || address.trim().length < 2) {
            return sendJSON(res, 400, {
                error: "Please enter a valid city name."
            });
        }

        return geocode(address.trim(), (error, locations) => {
            if (error) {
                return sendJSON(res, 200, []);
            }

            sendJSON(res, 200, locations);
        });
    }

    // Weather
    if (pathname === "/weather" && req.method === "GET") {
        const address = parsedUrl.searchParams.get("address");
        const latitude = parsedUrl.searchParams.get("latitude");
        const longitude = parsedUrl.searchParams.get("longitude");

        const getWeather = (lat, lon, location) => {
            forecast(lat, lon, (error, weather) => {
                if (error) {
                    return sendJSON(res, 502, {
                        error
                    });
                }

                sendJSON(res, 200, {
                    location,
                    weather
                });
            });
        };

        // Selected suggestion: use its coordinates directly
        if (latitude !== null && longitude !== null) {
            const lat = Number(latitude);
            const lon = Number(longitude);

            if (
                !Number.isFinite(lat) ||
                !Number.isFinite(lon) ||
                lat < -90 || lat > 90 ||
                lon < -180 || lon > 180
            ) {
                return sendJSON(res, 400, {
                    error: "Invalid location coordinates."
                });
            }

            const location = {
                name: address || "Selected location",
                country: parsedUrl.searchParams.get("country") || "",
                admin1: parsedUrl.searchParams.get("admin1") || ""
            };

            return getWeather(lat, lon, location);
        }

        // Manually typed city
        if (!address || !address.trim()) {
            return sendJSON(res, 400, {
                error: "Please enter a city name."
            });
        }

        return geocode(address.trim(), (error, locations) => {
            if (error || !locations.length) {
                return sendJSON(res, 404, {
                    error: "Location not found. Please check the city name and try again."
                });
            }

            const location = locations[0];

            getWeather(
                location.latitude,
                location.longitude,
                {
                    name: location.name,
                    country: location.country,
                    admin1: location.admin1
                }
            );
        });
    }

    // Static files
    if (
        pathname.startsWith("/css/") ||
        pathname.startsWith("/js/")
    ) {
        return serveStatic(pathname, res);
    }

    // 404
    return renderPage(res, "404.hbs", 404, {
        title: "404",
        message: "Page not found"
    });
});

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
