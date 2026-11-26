const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const locationButton = document.getElementById("locationButton");
const unitToggle = document.getElementById("unitToggle");
const statusMessage = document.getElementById("statusMessage");


const cityName = document.getElementById("cityName");
const currentDate = document.getElementById("currentDate");
const temperature = document.getElementById("temperature");
const unit = document.getElementById("unit");
const weatherDescription = document.getElementById("weatherDescription");
const feelsLike = document.getElementById("feelsLike");
const weatherIcon = document.getElementById("weatherIcon");

const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const uvIndex = document.getElementById("uvIndex");
const visibility = document.getElementById("visibility");

const hourlyForecast = document.getElementById("hourlyForecast");
const dailyForecast = document.getElementById("dailyForecast");


let isFahrenheit = false;
let latestForecast = null;
let currentCity = "";


function getWeatherInfo(code){

    if (code === 0) {
        return {
            description: "Clear sky",
            icon: "☀️",
            theme: "sunny"
        };
    }

    if (code === 1) {
        return {
            description: "Mainly clear",
            icon: "🌤️",
            theme: "sunny"
        };
    }

    if (code === 2) {
        return {
            description: "Partly cloudy",
            icon: "⛅",
            theme: "cloudy"
        };
    }

    if (code === 3) {
        return {
            description: "Overcast",
            icon: "☁️",
            theme: "cloudy"
        }
    };
    
    if ([45,48].includes(code)) {
        return {
            description: "Foggy",
            icon: "🌫️",
            theme: "cloudy"
        };
    }

    if ([51,53,55,56,57].includes(code)) {
        return {
            description: "Drizzle",
            icon: "🌦️",
            theme: "rainy"
        };
    }

    if ([61,63,65,66,67,80,81,82].includes(code)) {
        return {
            description: "Rain",
            icon: "🌧️",
            theme: "rainy"
        };
    }

    if ([71,73,75,77,85,88].includes(code)) {
        return {
            description: "Snow",
            icon: "❄️",
            theme: "cloudy"
        };
    }

    if ([95,96,99].includes(code)) {
        return {
            description: "Thunderstorm",
            icon: "⛈️",
            theme: "stormy"
        };
    }
    return {
        description: "Unknown conditions",
        icon: "🌡️",
        theme: "cloudy"
    };

}


function updateWeatherTheme(weather){

    const info = getWeatherInfo(weather.weather_code);

    document.body.classList.remove(
        "sunny",
        "cloudy",
        "rainy",
        "stormy",
        "night"
    );

    if (weather.is_day === 0) {
        document.body.classList.add("night");
    } else {
        document.body.classList.add(info.theme)
    }
}


searchForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const city = cityInput.value. trim();

    if (!city) {
        showStatus("Please enter a city name.");
        return;
    }

    await fetchWeatherByCity(city);
});




async function fetchWeatherByCity(city) {
    setLoading(true);

    showStatus("Searching for city");

    try{
        const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=10&language=en&format=json`;

        const geoResponse = await fetch(geoURL);

        if (!geoResponse.ok) {
            throw new Error("City search failed. Please try again.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Check the spelling and try again!");
        }


        const place = geoData.results[0];

        currentCity = [
            place.name,
            place.admin1,
            place.country
        ]

        .filter(Boolean)
        .filter((value,index,array) => array.indexOf(value) === index)
        .join(", ");

        await fetchWeather(place.latitude,place.longitude);
}

catch(error){
    console.error("City search error:", error);

    showStatus(error.message || "Something went wrong while searching for the city.");
}

finally{
    setLoading(false);
}
}


async function fetchWeather(latitude,longitude) {
    
    showStatus("Getting the latest Weather.....");

    const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
        `&hourly=temperature_2m,weather_code,uv_index,visibility` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset` +
        `&timezone=auto&forecast_days=7`;

        const response = await fetch(weatherURL);

        if (!response.ok) {
            throw new Error("Weather data could not be loaded. Please try again.");
        }
        const data = await response.json();

        if (!data.current || !data.hourly || !data.daily) {
            throw new Error("Weather data is incomplete. Please try another city");
        }

        latestForecast = data;
        displayWeather(data);
        showStatus("");

}


function displayWeather(data){

    const weather = data.current;

    const info = getWeatherInfo(weather.weather_code);

    cityName.textContent = currentCity || "Your Location";

    currentDate.textContent = formatFullDate(weather.time);

    temperature.textContent = formatTemperature(weather.temperature_2m);

    unit.textContent = isFahrenheit ? "°F" : "°C";

    weatherDescription.textContent = info.description;

    weatherIcon.textContent = info.icon;

    feelsLike.textContent = `Feels like: ${formatTemperature(weather.apparent_temperature)}°${isFahrenheit ? "F" : "C"}`;

    
    humidity.textContent = weather.relative_humidity_2m ?? "--";

    windSpeed.textContent = weather.wind_speed_10m !== null && weather.wind_speed_10m !== undefined ? Math.round(weather.wind_speed_10m) : "--";

    updateWeatherTheme(weather);
    displayExtraDetails(data);
    displayHourlyForecast(data);
    displayDailyForecast(data);

}


function formatTemperature(celsius){

    if (celsius === null || celsius === undefined) {
        return "--";
    }
    const value = isFahrenheit ? (celsius * 9 / 5) + 32 : celsius;
    return Math.round(value);
}

function formatFullDate(dateTime){
    const datePart = dateTime.split("T")[0];

    const date = new Date(`${datePart}T12:00:00`);

    return date.toLocaleDateString("en-US" , {
        weekday: "long",
        month: "long",
        day: "numeric"
    });

}

function formatHour(dateTime){
    const timePart = dateTime.split("T")[1];
    if (!timePart) {
        return "--";
    }

    const [hours,minutes] = timePart.split(":").map(Number);
    const date = new Date(2000, 0, 1, hours, minutes);
    return date.toLocaleTimeString("en-US",{
        hour: "numeric",
        hour12: true
    });

}


function getCurrentHourIndex(data){

    const times = data.hourly.time;
    const currentTime = data.current.time;
    
    let index = times.indexOf(currentTime);

    if (index === -1) {
        index = times.findIndex(time => time >= currentTime);
    }

    return index === -1 ? 0 : index;
}


function displayExtraDetails(data){

    const index = getCurrentHourIndex(data);

    const uv = data.hourly.uv_index[index];

    const visible = data.hourly.visibility[index];

    uvIndex.textContent = 
    uv !== null && uv !== undefined
    ? uv.toFixed(1)
    : "--";

    visibility.textContent = 
    visible !== null && visible !== undefined
    ? (visible / 1000).toFixed(1)
    : "--";
}


function displayHourlyForecast(data) {

    hourlyForecast.replaceChildren();

    const times = data.hourly.time;
    const startIndex = getCurrentHourIndex(data);
    const endIndex = Math.min(startIndex + 8, times.length);
    for (let i = startIndex; i < endIndex; i++) {
        const info = getWeatherInfo(data.hourly.weather_code[i]);

        const card = document.createElement("article");
        card.className = "forecast-card";



        const time = document.createElement("p");

        time.textContent = i === startIndex ? "Now" : formatHour(times[i]);

        const icon = document.createElement("p");
        icon.className = "forecast-icon";


        icon.textContent = info.icon;


        const temp = document.createElement("p");
        temp.textContent = `${formatTemperature(data.hourly.temperature_2m[i])}°${isFahrenheit ? "F" : "C"}`;

        card.append(time, icon, temp);
        hourlyForecast.appendChild(card);
    }
}

function displayDailyForecast(data){
    dailyForecast.replaceChildren();
    const days = data.daily;
    for(let i = 0; i < days.time.length; i++){
        const info = getWeatherInfo(days.weather_code[i]);
        const card = document.createElement("article");
        card.className = "forecast-card";
        const day = document.createElement("p");
       if (i=== 0) {
        day.textContent = "Today";
       } else {
        const date = new Date(`${days.time[i]}T12:00:00`);
        day.textContent = date.toLocaleDateString("en-US", {
            weekday: "short"
        });
       }

       const icon = document.createElement("p");
       icon.className = "forecast-icon";
       icon.textContent = info.icon;

       const high = document.createElement("p");
       high.textContent =  `High: ${formatTemperature(days.temperature_2m_max[i])}°${isFahrenheit ? "F" : "C"}`;

       const low = document.createElement("p");
       low.textContent =  `Low: ${formatTemperature(days.temperature_2m_min[i])}°${isFahrenheit ? "F" : "C"}`;
       card.append(day,icon,high,low);
       dailyForecast.appendChild(card);
    }  

}

unitToggle.addEventListener("click", function(){
    isFahrenheit = !isFahrenheit;
    if (latestForecast) {
        displayWeather(latestForecast);
    }
});

locationButton.addEventListener("click",function(){
    if (!navigator.geolocation) {
        showStatus("Location is not supported by this browser.");
        return;
    }
    setLoading(true);
    showStatus("Finding your location...");
    navigator.geolocation.getCurrentPosition(
        async function (position) {
            try{
                currentCity = "Your Location";
                await fetchWeather(
                    position.coords.latitude,
                    position.coords.longitude);
            }

            catch(error){
                console.error("Location weather error:",error);
                showStatus(
                    error.message || "Could not load weather of your location.");
            }
            finally{
                setLoading(false);
            }
        },
          function (error){
            setLoading(false);
            if (error.code === error.PERMISSION_DENIED) {
                showStatus("Location permission was denied. Please allow location access.");
            } else if (error.code === error.TIMEOUT) {
                showStatus("Location request timed out. Please try again.");

            } else{
                showStatus("Your location is currently unavailable");
            }
          },

          {
            enableHighAccuracy: false,
            timeout: 10000
          }
    );
});

function setLoading(isLoading){
searchButton.disabled = isLoading;
locationButton.disabled = isLoading;

searchButton.textContent = isLoading ? "Loading..." : "Search";
}
function showStatus(message){
    statusMessage.textContent = message;

}

fetchWeatherByCity("Bahawalpur")

