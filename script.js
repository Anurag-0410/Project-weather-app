const ddlUnits = document.querySelector("#ddlUnits");
const ddlDay = document.querySelector("#ddlDay");
const txtSearch = document.querySelector("#txtSearch");
const btnSearch = document.querySelector("#btnSearch");
const dvCityCountry = document.querySelector("#dvCityCountry");
const dvCurrDate = document.querySelector("#dvCurrDate");
const dvCurrTemp = document.querySelector("#dvCurrTemp");
const pFeelsLike = document.querySelector("#pFeelsLike");
const pHumidity = document.querySelector("#pHumidity");
const pWind = document.querySelector("#pWind");
const pPrecipitation = document.querySelector("#pPrecipitation");
const btnSave = document.querySelector("#btnSave");
const btnFavoritesToggle = document.querySelector("#btnFavoritesToggle");
const favoritesPanel = document.querySelector("#favoritesPanel");
const dvAlerts = document.querySelector("#dvAlerts");
const btnToggleMap = document.querySelector("#btnToggleMap");
const mapContainer = document.querySelector("#mapContainer");

let map, marker;

let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

let cityName, countryName, weatherData;

async function getGeoData() {
  let search = txtSearch.value;

  const url = `https://nominatim.openstreetmap.org/search?q=${search}&format=jsonv2&addressdetails=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    const result = await response.json();
    //console.log(result);

    let lat = result[0].lat;
    let lon = result[0].lon;

    loadLocationData(result);
    getWeatherData(lat, lon);
    initMap(lat, lon); // update map
    marker.setLatLng([lat, lon]);
  } catch (error) {
    console.error(error.message);
  }
}

function loadLocationData(locationData) {
  let location = locationData[0].address;
  cityName = location.city;
  countryName = location.country_code.toUpperCase();

  let dateOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    weekday: "long",
  };

  let currDate = new Intl.DateTimeFormat("en-US", dateOptions).format(new Date());

  //console.log(cityName, countryName, date);

  dvCityCountry.textContent = `${cityName}, ${countryName}`;
  dvCurrDate.textContent = currDate;
}

function initMap(lat = 52.52, lon = 13.405) { // default Berlin
  if (map) {
    map.setView([lat, lon], 8);
    return;
  }

  map = L.map("map").setView([lat, lon], 8);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  marker = L.marker([lat, lon]).addTo(map);

  // Click to select new location
  map.on("click", function (e) {
    const { lat, lng } = e.latlng;
    marker.setLatLng([lat, lng]);
    getWeatherData(lat, lng);
    reverseGeoLookup(lat, lng);
  });
}

async function reverseGeoLookup(lat, lon) {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
  try {
    const response = await fetch(url);
    const result = await response.json();
    if (result.address) {
      cityName = result.address.city || result.address.town || result.address.village || "Unknown";
      countryName = result.address.country_code.toUpperCase();
      dvCityCountry.textContent = `${cityName}, ${countryName}`;
    }
  } catch (err) {
    console.error("Reverse geocode failed:", err);
  }
}


async function getWeatherData(lat, lon) {
  let tempUnit = "celsius";
  let windUnit = "kmh";
  let precipUnit = "mm";

  // if toggle value = F
  if (ddlUnits.value === "F") {
    tempUnit = "fahrenheit";
    windUnit = "mph";
    precipUnit = "inch";
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&wind_speed_unit=${windUnit}&temperature_unit=${tempUnit}&precipitation_unit=${precipUnit}`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    weatherData = await response.json();
    console.log(weatherData);

    loadCurrentWeather(weatherData);
    loadDailyForecast(weatherData);
    loadHourlyForecast(weatherData);
  } catch (error) {
    console.error(error.message);
  }
}

function showWeatherAlerts(code) {
  let alertMsg = "No alerts at the moment 🌤️";
  let alertClass = "safe";

  if ([95, 96, 99].includes(code)) {
    alertMsg = "⛈️ Severe Thunderstorm Alert! Stay indoors.";
    alertClass = "danger";
  } else if ([65, 66, 67, 80, 81, 82].includes(code)) {
    alertMsg = "🌧️ Heavy Rain Warning! Carry an umbrella.";
    alertClass = "warning";
  } else if ([71, 73, 75, 77, 85, 86].includes(code)) {
    alertMsg = "❄️ Snowfall Alert! Roads may be slippery.";
    alertClass = "warning";
  } else if ([45, 48].includes(code)) {
    alertMsg = "🌫️ Fog Alert! Drive carefully.";
    alertClass = "warning";
  } else if ([0, 1].includes(code)) {
    alertMsg = "☀️ Clear and safe weather.";
    alertClass = "safe";
  }

  dvAlerts.textContent = alertMsg;
  dvAlerts.className = `alerts__content ${alertClass}`;
}

function saveCurrentLocation() {
  if (!cityName || !countryName) return;

  const location = { city: cityName, country: countryName };

  if (!favorites.some(fav => fav.city === location.city && fav.country === location.country)) {
    favorites.push(location);
    localStorage.setItem("favorites", JSON.stringify(favorites));
    renderFavoritesPanel();
  }
}

function renderFavoritesPanel() {
  favoritesPanel.innerHTML = "";

  if (favorites.length === 0) {
    favoritesPanel.innerHTML = "<p style='padding:6px;'>No saved locations</p>";
    return;
  }

  favorites.forEach((fav, index) => {
    const div = document.createElement("div");
    div.className = "favorite__item";

    const span = document.createElement("span");
    span.className = "favorite__city";
    span.textContent = `${fav.city}, ${fav.country}`;
    span.addEventListener("click", () => {
      txtSearch.value = fav.city;
      getGeoData();
      favoritesPanel.classList.add("hidden"); // auto-close after selecting
    });

    const removeBtn = document.createElement("button");
    removeBtn.className = "favorite__remove";
    removeBtn.textContent = "✕";
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation(); // prevent triggering city load
      favorites.splice(index, 1);
      localStorage.setItem("favorites", JSON.stringify(favorites));
      renderFavoritesPanel();
    });

    div.appendChild(span);
    div.appendChild(removeBtn);
    favoritesPanel.appendChild(div);
  });
}


function renderFavoritesDropdown() {
  ddlFavorites.innerHTML = `<option value="">Saved Locations</option>`;

  favorites.forEach((fav, index) => {
    const option = document.createElement("option");
    option.value = index;
    option.textContent = `${fav.city}, ${fav.country}`;
    ddlFavorites.appendChild(option);
  });
}

function setDynamicBackground(code) {
  const weatherType = getWeatherCodeName(code); // already returns sunny, rain, snow, storm, etc.

  // remove previous bg classes
  document.body.classList.remove("sunny", "cloudy", "rain", "snow", "storm", "fog");

  switch (weatherType) {
    case "sunny":
      document.body.classList.add("sunny");
      break;
    case "partly-cloudy":
    case "overcast":
      document.body.classList.add("cloudy");
      break;
    case "rain":
      document.body.classList.add("rain");
      break;
    case "snow":
      document.body.classList.add("snow");
      break;
    case "storm":
      document.body.classList.add("storm");
      break;
    case "fog":
      document.body.classList.add("fog");
      break;
    default:
      document.body.classList.add("cloudy");
  }
}


function loadCurrentWeather() {
  dvCurrTemp.textContent = Math.round(weatherData.current.temperature_2m);
  pFeelsLike.textContent = Math.round(weatherData.current.apparent_temperature);
  pHumidity.textContent = weatherData.current.relative_humidity_2m;
  pWind.textContent = `${weatherData.current.wind_speed_10m} ${weatherData.current_units.wind_speed_10m.replace("mp/h", "mph")}`;
  pPrecipitation.textContent = `${weatherData.current.precipitation} ${weatherData.current_units.precipitation.replace("inch", "in")}`;

  // NEW: change background dynamically
  setDynamicBackground(weatherData.current.weather_code);

  showWeatherAlerts(weatherData.current.weather_code);
}

function loadDailyForecast() {
  let daily = weatherData.daily;

  for (let i = 0; i < 7; i++) {
    let date = new Date(daily.time[i]);
    let dayOfWeek = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date);
    let dvForecastDay = document.querySelector(`#dvForecastDay${i + 1}`);
    let weatherCodeName = getWeatherCodeName(daily.weather_code[i]);
    let dailyHigh = Math.round(daily.temperature_2m_max[i]) + "°";
    let dailyLow = Math.round(daily.temperature_2m_min[i]) + "°";

    while (dvForecastDay.firstChild) {
      dvForecastDay.removeChild(dvForecastDay.firstChild);
    }

    addDailyElement("p", "daily__day-title", dayOfWeek, "", dvForecastDay, "afterbegin");
    addDailyElement("img", "daily__day-icon", "", weatherCodeName, dvForecastDay, "beforeend");
    addDailyElement("div", "daily__day-temps", "", "", dvForecastDay, "beforeend");

    let dvDailyTemps = document.querySelector(`#dvForecastDay${i + 1} .daily__day-temps`);
    addDailyElement("p", "daily__day-high", dailyHigh, "", dvDailyTemps, "afterbegin");
    addDailyElement("p", "daily__day-low", dailyLow, "", dvDailyTemps, "beforeend");
  }
}

function addDailyElement(tag, className, content, weatherCodeName, parentElement, position) {
  const newElement = document.createElement(tag);
  newElement.setAttribute("class", className);
  if (content !== "") {
    const newContent = document.createTextNode(content);
    newElement.appendChild(newContent);
  }
  if (tag === "img") {
    newElement.setAttribute("src", `/assets/images/icon-${weatherCodeName}.webp`);
    newElement.setAttribute("alt", weatherCodeName);
    newElement.setAttribute("width", "320");
    newElement.setAttribute("height", "320");
  }
  parentElement.insertAdjacentElement(position, newElement);
}

function addHourlyElement(tag, className, content, weatherCodeName, parentElement, position) {
  const newElement = document.createElement(tag);
  newElement.setAttribute("class", className);
  if (content !== "") {
    const newContent = document.createTextNode(content);
    newElement.appendChild(newContent);
  }
  if (tag === "img") {
    newElement.setAttribute("src", `/assets/images/icon-${weatherCodeName}.webp`);
    newElement.setAttribute("alt", weatherCodeName);
    newElement.setAttribute("width", "320");
    newElement.setAttribute("height", "320");
  }
  parentElement.insertAdjacentElement(position, newElement);
}

function loadHourlyForecast() {
  console.log("loadHourlyForecast()");
  let dayIndex = parseInt(ddlDay.value, 10);

  console.log(`Day ${dayIndex + 1}`);
  let firstHour = 24 * dayIndex;
  let lastHour = 24 * (dayIndex + 1) - 1;
  let weatherCodes = weatherData.hourly.weather_code;
  let temps = weatherData.hourly.temperature_2m;
  let hours = weatherData.hourly.time;
  let id = 1;

  for (let h = firstHour; h <= lastHour; h++) {
    // console.log(`hour = ${h}`);
    let weatherCodeName = getWeatherCodeName(weatherCodes[h]);
    let temp = Math.round(temps[h]) + "°";
    let hour = new Date(hours[h]).toLocaleString("en-US", { hour: "numeric", hour12: true });
    let dvForecastHour = document.querySelector(`#dvForecastHour${id}`);

    while (dvForecastHour.firstChild) {
      dvForecastHour.removeChild(dvForecastHour.firstChild);
    }

    // console.log(hour, weatherCodeName, temp);

    // console.log(`#dvForecastHour${id}`);
    addDailyElement("img", "hourly__hour-icon", "", weatherCodeName, dvForecastHour, "afterbegin");
    addDailyElement("p", "hourly__hour-time", hour, "", dvForecastHour, "beforeend");
    addDailyElement("p", "hourly__hour-temp", temp, "", dvForecastHour, "beforeend");

    id++;
  }
}

function getHours() {
  for (let h = 0; h <= 23; h++) {
    console.log(h);
  }
}

function getWeatherCodeName(code) {
  const weatherCodes = {
    0: "sunny",
    1: "partly-cloudy",
    2: "partly-cloudy",
    3: "overcast",
    45: "fog",
    48: "fog",
    51: "drizzle",
    53: "drizzle",
    55: "drizzle",
    56: "drizzle",
    57: "drizzle",
    61: "rain",
    63: "rain",
    65: "rain",
    66: "rain",
    67: "rain",
    80: "rain",
    81: "rain",
    82: "rain",
    71: "snow",
    73: "snow",
    75: "snow",
    77: "snow",
    85: "snow",
    86: "snow",
    95: "storm",
    96: "storm",
    99: "storm",
  };

  return weatherCodes[code];
}

function populateDayOfWeek() {
  let currDate = new Date();
  let currDay;

  for (i = 0; i < 7; i++) {
    currDay = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(currDate);
    const newOption = document.createElement("option");
    const dayOfWeek = document.createTextNode(currDay);

    newOption.setAttribute("class", "hourly__select-day");
    newOption.setAttribute("value", i);
    newOption.appendChild(dayOfWeek);

    ddlDay.insertAdjacentElement("beforeend", newOption);

    currDate.setDate(currDate.getDate() + 1);
  }

  console.log(ddlDay);
}

populateDayOfWeek();
getGeoData();
renderFavoritesPanel();
initMap(); // initialize map with default location

btnToggleMap.addEventListener("click", () => {
  mapContainer.classList.toggle("hidden");

  if (!mapContainer.classList.contains("hidden")) {
    // Ensure map resizes correctly when shown
    setTimeout(() => {
      map.invalidateSize();
    }, 200);
  }
});

btnFavoritesToggle.addEventListener("click", () => {
  favoritesPanel.classList.toggle("hidden");
});

btnSave.addEventListener("click", saveCurrentLocation);
btnSearch.addEventListener("click", getGeoData);
ddlUnits.addEventListener("change", getGeoData);
ddlDay.addEventListener("change", loadHourlyForecast);
txtSearch.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    btnSearch.click();
  }
});


