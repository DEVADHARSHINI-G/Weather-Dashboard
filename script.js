/* ============================================================
   WeatherPulse — Application Logic
   OpenWeatherMap API integration, search, rendering, animations
   ============================================================ */

(() => {
  'use strict';

  // ---- Configuration ----
  const CONFIG = {
    API_KEY: '4d8fb5b93d4af21d66a2948710284366', // Free-tier demo key
    BASE_URL: 'https://api.openweathermap.org/data/2.5',
    GEO_URL: 'https://api.openweathermap.org/geo/1.0',
    ICON_URL: 'https://openweathermap.org/img/wn',
    DEBOUNCE_MS: 400,
    PARTICLE_COUNT: 25,
  };

  // ---- State ----
  const state = {
    unit: 'metric',       // metric = °C, imperial = °F
    currentData: null,
    forecastData: null,
    lastCity: '',
  };

  // ---- DOM References ----
  const $ = (id) => document.getElementById(id);

  const DOM = {
    bgParticles:      $('bgParticles'),
    searchInput:      $('searchInput'),
    searchBtn:        $('searchBtn'),
    searchContainer:  $('searchContainer'),
    searchSuggestions:$('searchSuggestions'),
    unitToggle:       $('unitToggle'),
    unitLabel:        $('unitLabel'),
    locationBtn:      $('locationBtn'),
    welcomeState:     $('welcomeState'),
    loadingState:     $('loadingState'),
    errorState:       $('errorState'),
    errorTitle:       $('errorTitle'),
    errorMessage:     $('errorMessage'),
    retryBtn:         $('retryBtn'),
    weatherDashboard: $('weatherDashboard'),
    cityName:         $('cityName'),
    cityDatetime:     $('cityDatetime'),
    cityCountry:      $('cityCountry'),
    tempValue:        $('tempValue'),
    tempUnit:         $('tempUnit'),
    weatherDescription:$('weatherDescription'),
    tempHighVal:      $('tempHighVal'),
    tempLowVal:       $('tempLowVal'),
    feelsLike:        $('feelsLike'),
    weatherIconLarge: $('weatherIconLarge'),
    humidityValue:    $('humidityValue'),
    humidityBar:      $('humidityBar'),
    windValue:        $('windValue'),
    windArrow:        $('windArrow'),
    windDeg:          $('windDeg'),
    pressureValue:    $('pressureValue'),
    visibilityValue:  $('visibilityValue'),
    sunriseValue:     $('sunriseValue'),
    sunsetValue:      $('sunsetValue'),
    forecastCards:    $('forecastCards'),
    hourlyScroll:     $('hourlyScroll'),
  };

  // ---- Weather Icon SVGs ----
  const WEATHER_ICONS = {
    '01d': `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="18" fill="#FBBF24" opacity="0.9"/><g stroke="#FBBF24" stroke-width="3" stroke-linecap="round" opacity="0.7"><line x1="50" y1="18" x2="50" y2="26"/><line x1="50" y1="74" x2="50" y2="82"/><line x1="18" y1="50" x2="26" y2="50"/><line x1="74" y1="50" x2="82" y2="50"/><line x1="27.4" y1="27.4" x2="33" y2="33"/><line x1="67" y1="67" x2="72.6" y2="72.6"/><line x1="27.4" y1="72.6" x2="33" y2="67"/><line x1="67" y1="33" x2="72.6" y2="27.4"/></g></svg>`,
    '01n': `<svg viewBox="0 0 100 100"><path d="M55 20a25 25 0 1 0 25 25A20 20 0 0 1 55 20z" fill="#CBD5E1" opacity="0.85"/><circle cx="30" cy="30" r="1.5" fill="#E2E8F0" opacity="0.5"/><circle cx="75" cy="25" r="1" fill="#E2E8F0" opacity="0.4"/><circle cx="80" cy="60" r="1.2" fill="#E2E8F0" opacity="0.3"/></svg>`,
    '02d': `<svg viewBox="0 0 100 100"><circle cx="38" cy="38" r="14" fill="#FBBF24" opacity="0.8"/><g stroke="#FBBF24" stroke-width="2.5" stroke-linecap="round" opacity="0.5"><line x1="38" y1="16" x2="38" y2="22"/><line x1="16" y1="38" x2="22" y2="38"/><line x1="22.4" y1="22.4" x2="26.6" y2="26.6"/><line x1="22.4" y1="53.6" x2="26.6" y2="49.4"/></g><path d="M68 72c7 0 13-5.6 13-12.5S75 47 68 47c-.7 0-1.4.05-2 .14C63.8 40.6 57.5 36 50 36c-9.4 0-17 7.2-17 16 0 .7.04 1.4.1 2C28.6 55.5 25 59.5 25 64.5 25 70 29.5 72 35 72h33z" fill="#94A3B8" opacity="0.8"/></svg>`,
    '02n': `<svg viewBox="0 0 100 100"><path d="M35 25a16 16 0 1 0 16 16A13 13 0 0 1 35 25z" fill="#CBD5E1" opacity="0.6"/><path d="M68 72c7 0 13-5.6 13-12.5S75 47 68 47c-.7 0-1.4.05-2 .14C63.8 40.6 57.5 36 50 36c-9.4 0-17 7.2-17 16 0 .7.04 1.4.1 2C28.6 55.5 25 59.5 25 64.5 25 70 29.5 72 35 72h33z" fill="#94A3B8" opacity="0.7"/></svg>`,
    '03d': `<svg viewBox="0 0 100 100"><path d="M70 70c7.5 0 14-6 14-13.5S77.5 43 70 43c-.7 0-1.5.05-2.2.15C65.3 36 58.3 31 50 31c-10 0-18.5 7.8-18.5 17.5 0 .7.04 1.5.1 2.2C26.5 52.4 22 56.8 22 62.5 22 68 27 70 33 70h37z" fill="#94A3B8" opacity="0.75"/></svg>`,
    '03n': `<svg viewBox="0 0 100 100"><path d="M70 70c7.5 0 14-6 14-13.5S77.5 43 70 43c-.7 0-1.5.05-2.2.15C65.3 36 58.3 31 50 31c-10 0-18.5 7.8-18.5 17.5 0 .7.04 1.5.1 2.2C26.5 52.4 22 56.8 22 62.5 22 68 27 70 33 70h37z" fill="#94A3B8" opacity="0.65"/></svg>`,
    '04d': `<svg viewBox="0 0 100 100"><path d="M65 58c6 0 11-4.8 11-10.8S71 36 65 36c-.6 0-1.1.04-1.7.12C61.5 30.6 55.8 27 49 27c-8.3 0-15 6.4-15 14.3 0 .6.03 1.2.08 1.8C30 44.3 27 48 27 52.5 27 57.5 31 58 36 58h29z" fill="#64748B" opacity="0.7"/><path d="M73 76c7 0 13-5.2 13-11.8S80 52 73 52c-.6 0-1.3.04-1.9.13C69 46.2 63 42 55.5 42 46.3 42 39 48.7 39 57c0 .6.03 1.2.09 1.8C34.5 60.2 31 64 31 68.8 31 74 35.5 76 41 76h32z" fill="#94A3B8" opacity="0.8"/></svg>`,
    '04n': `<svg viewBox="0 0 100 100"><path d="M65 58c6 0 11-4.8 11-10.8S71 36 65 36c-.6 0-1.1.04-1.7.12C61.5 30.6 55.8 27 49 27c-8.3 0-15 6.4-15 14.3 0 .6.03 1.2.08 1.8C30 44.3 27 48 27 52.5 27 57.5 31 58 36 58h29z" fill="#475569" opacity="0.6"/><path d="M73 76c7 0 13-5.2 13-11.8S80 52 73 52c-.6 0-1.3.04-1.9.13C69 46.2 63 42 55.5 42 46.3 42 39 48.7 39 57c0 .6.03 1.2.09 1.8C34.5 60.2 31 64 31 68.8 31 74 35.5 76 41 76h32z" fill="#94A3B8" opacity="0.7"/></svg>`,
    '09d': `<svg viewBox="0 0 100 100"><path d="M68 55c6.6 0 12-5.2 12-11.6S74.6 32 68 32c-.6 0-1.2.04-1.8.12C64.2 26.4 58.2 23 51 23c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 41.4 27 45.2 27 50.2 27 55.4 31.6 55 37 55h31z" fill="#94A3B8" opacity="0.8"/><g stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity="0.7"><line x1="38" y1="62" x2="35" y2="72"/><line x1="50" y1="62" x2="47" y2="72"/><line x1="62" y1="62" x2="59" y2="72"/><line x1="44" y1="70" x2="41" y2="80"/><line x1="56" y1="70" x2="53" y2="80"/></g></svg>`,
    '09n': `<svg viewBox="0 0 100 100"><path d="M68 55c6.6 0 12-5.2 12-11.6S74.6 32 68 32c-.6 0-1.2.04-1.8.12C64.2 26.4 58.2 23 51 23c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 41.4 27 45.2 27 50.2 27 55.4 31.6 55 37 55h31z" fill="#94A3B8" opacity="0.65"/><g stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity="0.6"><line x1="38" y1="62" x2="35" y2="72"/><line x1="50" y1="62" x2="47" y2="72"/><line x1="62" y1="62" x2="59" y2="72"/><line x1="44" y1="70" x2="41" y2="80"/><line x1="56" y1="70" x2="53" y2="80"/></g></svg>`,
    '10d': `<svg viewBox="0 0 100 100"><circle cx="35" cy="35" r="12" fill="#FBBF24" opacity="0.7"/><g stroke="#FBBF24" stroke-width="2" stroke-linecap="round" opacity="0.4"><line x1="35" y1="17" x2="35" y2="21"/><line x1="17" y1="35" x2="21" y2="35"/><line x1="22.3" y1="22.3" x2="25.1" y2="25.1"/><line x1="22.3" y1="47.7" x2="25.1" y2="44.9"/></g><path d="M68 55c6.6 0 12-5.2 12-11.6S74.6 32 68 32c-.6 0-1.2.04-1.8.12C64.2 26.4 58.2 23 51 23c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 41.4 27 45.2 27 50.2 27 55.4 31.6 55 37 55h31z" fill="#94A3B8" opacity="0.8"/><g stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity="0.7"><line x1="40" y1="62" x2="37" y2="72"/><line x1="52" y1="62" x2="49" y2="72"/><line x1="64" y1="62" x2="61" y2="72"/></g></svg>`,
    '10n': `<svg viewBox="0 0 100 100"><path d="M30 22a13 13 0 1 0 13 13A10 10 0 0 1 30 22z" fill="#CBD5E1" opacity="0.5"/><path d="M68 55c6.6 0 12-5.2 12-11.6S74.6 32 68 32c-.6 0-1.2.04-1.8.12C64.2 26.4 58.2 23 51 23c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 41.4 27 45.2 27 50.2 27 55.4 31.6 55 37 55h31z" fill="#94A3B8" opacity="0.65"/><g stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity="0.6"><line x1="40" y1="62" x2="37" y2="72"/><line x1="52" y1="62" x2="49" y2="72"/><line x1="64" y1="62" x2="61" y2="72"/></g></svg>`,
    '11d': `<svg viewBox="0 0 100 100"><path d="M68 50c6.6 0 12-5.2 12-11.6S74.6 27 68 27c-.6 0-1.2.04-1.8.12C64.2 21.4 58.2 18 51 18c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 36.4 27 40.2 27 45.2 27 50.4 31.6 50 37 50h31z" fill="#64748B" opacity="0.85"/><polygon points="52,50 44,68 50,68 46,82 60,62 53,62 58,50" fill="#FBBF24" opacity="0.9"/></svg>`,
    '11n': `<svg viewBox="0 0 100 100"><path d="M68 50c6.6 0 12-5.2 12-11.6S74.6 27 68 27c-.6 0-1.2.04-1.8.12C64.2 21.4 58.2 18 51 18c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 36.4 27 40.2 27 45.2 27 50.4 31.6 50 37 50h31z" fill="#475569" opacity="0.75"/><polygon points="52,50 44,68 50,68 46,82 60,62 53,62 58,50" fill="#FBBF24" opacity="0.85"/></svg>`,
    '13d': `<svg viewBox="0 0 100 100"><path d="M68 55c6.6 0 12-5.2 12-11.6S74.6 32 68 32c-.6 0-1.2.04-1.8.12C64.2 26.4 58.2 23 51 23c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 41.4 27 45.2 27 50.2 27 55.4 31.6 55 37 55h31z" fill="#94A3B8" opacity="0.8"/><g fill="#E2E8F0" opacity="0.8"><circle cx="38" cy="66" r="3"/><circle cx="52" cy="70" r="2.5"/><circle cx="62" cy="64" r="2"/><circle cx="45" cy="78" r="2.5"/><circle cx="58" cy="80" r="2"/></g></svg>`,
    '13n': `<svg viewBox="0 0 100 100"><path d="M68 55c6.6 0 12-5.2 12-11.6S74.6 32 68 32c-.6 0-1.2.04-1.8.12C64.2 26.4 58.2 23 51 23c-8.8 0-16 6.8-16 15.2 0 .6.03 1.2.08 1.8C30.6 41.4 27 45.2 27 50.2 27 55.4 31.6 55 37 55h31z" fill="#94A3B8" opacity="0.65"/><g fill="#CBD5E1" opacity="0.7"><circle cx="38" cy="66" r="3"/><circle cx="52" cy="70" r="2.5"/><circle cx="62" cy="64" r="2"/><circle cx="45" cy="78" r="2.5"/><circle cx="58" cy="80" r="2"/></g></svg>`,
    '50d': `<svg viewBox="0 0 100 100"><g stroke="#94A3B8" stroke-width="3" stroke-linecap="round" opacity="0.5"><line x1="20" y1="35" x2="80" y2="35"/><line x1="28" y1="45" x2="72" y2="45"/><line x1="24" y1="55" x2="76" y2="55"/><line x1="30" y1="65" x2="70" y2="65"/><line x1="34" y1="75" x2="66" y2="75"/></g></svg>`,
    '50n': `<svg viewBox="0 0 100 100"><g stroke="#64748B" stroke-width="3" stroke-linecap="round" opacity="0.4"><line x1="20" y1="35" x2="80" y2="35"/><line x1="28" y1="45" x2="72" y2="45"/><line x1="24" y1="55" x2="76" y2="55"/><line x1="30" y1="65" x2="70" y2="65"/><line x1="34" y1="75" x2="66" y2="75"/></g></svg>`,
  };

  // ---- Utility Functions ----

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  function formatTemp(kelvinOrValue, fromUnit) {
    // Our API data is stored in the unit we last fetched.
    // currentData comes in the unit specified by state.unit.
    const val = Math.round(kelvinOrValue);
    return `${val}°`;
  }

  function formatTime(unix, timezoneOffset) {
    const date = new Date((unix + timezoneOffset) * 1000);
    const hours = date.getUTCHours();
    const minutes = date.getUTCMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    const m = minutes.toString().padStart(2, '0');
    return `${h}:${m} ${ampm}`;
  }

  function formatDate(unix, timezoneOffset) {
    const date = new Date((unix + timezoneOffset) * 1000);
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    // Use UTC methods since we've already applied the offset
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const dayName = days[date.getUTCDay()];
    const monthName = months[date.getUTCMonth()];
    const dayNum = date.getUTCDate();
    const hours = date.getUTCHours();
    const minutes = date.getUTCMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    return `${dayName}, ${monthName} ${dayNum} · ${h}:${minutes} ${ampm}`;
  }

  function getShortDay(unix) {
    const date = new Date(unix * 1000);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }

  function getShortDate(unix) {
    const date = new Date(unix * 1000);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function getHourLabel(unix, timezoneOffset, isFirst) {
    const date = new Date((unix + timezoneOffset) * 1000);
    const hours = date.getUTCHours();
    if (isFirst) return 'Now';
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    return `${h} ${ampm}`;
  }

  function getCountryName(code) {
    try {
      const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
      return regionNames.of(code);
    } catch {
      return code;
    }
  }

  function getWeatherIcon(iconCode) {
    return WEATHER_ICONS[iconCode] || WEATHER_ICONS['03d'];
  }

  function windDegreesToDirection(deg) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const idx = Math.round(deg / 22.5) % 16;
    return dirs[idx];
  }

  function unitSuffix() {
    return state.unit === 'metric' ? '°C' : '°F';
  }

  function windUnit() {
    return state.unit === 'metric' ? 'm/s' : 'mph';
  }

  // ---- State Management ----

  function showState(stateName) {
    DOM.welcomeState.classList.toggle('hidden', stateName !== 'welcome');
    DOM.loadingState.classList.toggle('hidden', stateName !== 'loading');
    DOM.errorState.classList.toggle('hidden', stateName !== 'error');
    DOM.weatherDashboard.classList.toggle('hidden', stateName !== 'dashboard');
  }

  // ---- API Calls ----

  async function fetchWeather(city) {
    const url = `${CONFIG.BASE_URL}/weather?q=${encodeURIComponent(city)}&units=${state.unit}&appid=${CONFIG.API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(response.status === 404 ? 'city_not_found' : 'api_error');
    }
    return response.json();
  }

  async function fetchWeatherByCoords(lat, lon) {
    const url = `${CONFIG.BASE_URL}/weather?lat=${lat}&lon=${lon}&units=${state.unit}&appid=${CONFIG.API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('api_error');
    return response.json();
  }

  async function fetchForecast(city) {
    const url = `${CONFIG.BASE_URL}/forecast?q=${encodeURIComponent(city)}&units=${state.unit}&appid=${CONFIG.API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('api_error');
    return response.json();
  }

  async function fetchForecastByCoords(lat, lon) {
    const url = `${CONFIG.BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=${state.unit}&appid=${CONFIG.API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('api_error');
    return response.json();
  }

  async function fetchGeoSuggestions(query) {
    const url = `${CONFIG.GEO_URL}/direct?q=${encodeURIComponent(query)}&limit=5&appid=${CONFIG.API_KEY}`;
    const response = await fetch(url);
    if (!response.ok) return [];
    return response.json();
  }

  // ---- Rendering ----

  function renderCurrentWeather(data) {
    state.currentData = data;
    const tz = data.timezone;

    DOM.cityName.textContent = data.name;
    DOM.cityCountry.textContent = getCountryName(data.sys.country);
    DOM.cityDatetime.textContent = formatDate(data.dt, tz);
    DOM.tempValue.textContent = Math.round(data.main.temp);
    DOM.tempUnit.textContent = unitSuffix();
    DOM.weatherDescription.textContent = data.weather[0].description;
    DOM.tempHighVal.textContent = `${Math.round(data.main.temp_max)}°`;
    DOM.tempLowVal.textContent = `${Math.round(data.main.temp_min)}°`;
    DOM.feelsLike.textContent = `${Math.round(data.main.feels_like)}°`;

    // Weather Icon
    DOM.weatherIconLarge.innerHTML = getWeatherIcon(data.weather[0].icon);

    // Metrics
    DOM.humidityValue.textContent = `${data.main.humidity}%`;
    setTimeout(() => {
      DOM.humidityBar.style.width = `${data.main.humidity}%`;
    }, 100);

    DOM.windValue.textContent = `${data.wind.speed} ${windUnit()}`;
    DOM.windArrow.style.transform = `rotate(${data.wind.deg}deg)`;
    DOM.windDeg.textContent = `${windDegreesToDirection(data.wind.deg)} · ${data.wind.deg}°`;

    DOM.pressureValue.textContent = `${data.main.pressure} hPa`;
    DOM.visibilityValue.textContent = `${(data.visibility / 1000).toFixed(1)} km`;

    DOM.sunriseValue.textContent = formatTime(data.sys.sunrise, tz);
    DOM.sunsetValue.textContent = formatTime(data.sys.sunset, tz);
  }

  function renderForecast(data) {
    state.forecastData = data;
    const tz = data.city.timezone;

    // 5-Day Forecast — pick one entry per day (around noon)
    const dailyMap = {};
    data.list.forEach((item) => {
      const date = new Date((item.dt + tz) * 1000);
      const dateKey = `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = { items: [], key: dateKey };
      }
      dailyMap[dateKey].items.push(item);
    });

    const dailyEntries = Object.values(dailyMap).slice(1, 6); // skip today

    DOM.forecastCards.innerHTML = dailyEntries.map((dayGroup, i) => {
      // Find the entry closest to noon
      let bestItem = dayGroup.items[0];
      let bestDiff = Infinity;
      dayGroup.items.forEach(item => {
        const date = new Date((item.dt + tz) * 1000);
        const hour = date.getUTCHours();
        const diff = Math.abs(hour - 12);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestItem = item;
        }
      });

      // Compute day high/low from all items
      const high = Math.max(...dayGroup.items.map(it => it.main.temp_max));
      const low = Math.min(...dayGroup.items.map(it => it.main.temp_min));

      return `
        <div class="forecast-card" style="animation-delay: ${0.15 + i * 0.1}s">
          <div class="forecast-day">${getShortDay(bestItem.dt)}</div>
          <div class="forecast-date">${getShortDate(bestItem.dt)}</div>
          <div class="forecast-icon">${getWeatherIcon(bestItem.weather[0].icon)}</div>
          <div class="forecast-temps">
            <span class="forecast-temp-high">${Math.round(high)}°</span>
            <span class="forecast-temp-low">${Math.round(low)}°</span>
          </div>
          <div class="forecast-desc">${bestItem.weather[0].description}</div>
        </div>
      `;
    }).join('');

    // Hourly Forecast — next 8 entries (24 hours in 3-hour intervals)
    const hourlyEntries = data.list.slice(0, 8);

    DOM.hourlyScroll.innerHTML = hourlyEntries.map((item, i) => `
      <div class="hourly-item ${i === 0 ? 'now' : ''}" style="animation-delay: ${i * 0.06}s">
        <div class="hourly-time">${getHourLabel(item.dt, tz, i === 0)}</div>
        <div class="hourly-icon">${getWeatherIcon(item.weather[0].icon)}</div>
        <div class="hourly-temp">${Math.round(item.main.temp)}°</div>
      </div>
    `).join('');
  }

  // ---- Search Logic ----

  async function performSearch(city) {
    if (!city.trim()) return;
    state.lastCity = city.trim();
    showState('loading');
    DOM.searchSuggestions.classList.remove('active');

    try {
      const [weather, forecast] = await Promise.all([
        fetchWeather(city),
        fetchForecast(city),
      ]);
      renderCurrentWeather(weather);
      renderForecast(forecast);
      showState('dashboard');
    } catch (err) {
      if (err.message === 'city_not_found') {
        DOM.errorTitle.textContent = 'City Not Found';
        DOM.errorMessage.textContent = `We couldn't find weather data for "${city}". Please check the spelling and try again.`;
      } else {
        DOM.errorTitle.textContent = 'Something Went Wrong';
        DOM.errorMessage.textContent = 'Unable to fetch weather data. Please check your internet connection and try again.';
      }
      showState('error');
    }
  }

  async function performSearchByCoords(lat, lon) {
    showState('loading');

    try {
      const [weather, forecast] = await Promise.all([
        fetchWeatherByCoords(lat, lon),
        fetchForecastByCoords(lat, lon),
      ]);
      state.lastCity = weather.name;
      renderCurrentWeather(weather);
      renderForecast(forecast);
      showState('dashboard');
    } catch {
      DOM.errorTitle.textContent = 'Location Error';
      DOM.errorMessage.textContent = 'Unable to fetch weather data for your location. Please try searching for a city instead.';
      showState('error');
    }
  }

  // ---- Search Suggestions ----

  const handleSearchInput = debounce(async (query) => {
    if (query.length < 2) {
      DOM.searchSuggestions.classList.remove('active');
      return;
    }

    try {
      const suggestions = await fetchGeoSuggestions(query);
      if (suggestions.length === 0) {
        DOM.searchSuggestions.classList.remove('active');
        return;
      }

      DOM.searchSuggestions.innerHTML = suggestions.map(s => {
        const stateStr = s.state ? `, ${s.state}` : '';
        return `
          <div class="suggestion-item" data-city="${s.name}" data-lat="${s.lat}" data-lon="${s.lon}">
            <svg viewBox="0 0 24 24" fill="none"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="3" stroke="currentColor" stroke-width="2"/></svg>
            <span>${s.name}${stateStr}, ${getCountryName(s.country)}</span>
          </div>
        `;
      }).join('');

      DOM.searchSuggestions.classList.add('active');
    } catch {
      DOM.searchSuggestions.classList.remove('active');
    }
  }, CONFIG.DEBOUNCE_MS);

  // ---- Unit Toggle ----

  async function toggleUnit() {
    state.unit = state.unit === 'metric' ? 'imperial' : 'metric';
    DOM.unitLabel.textContent = state.unit === 'metric' ? '°C' : '°F';

    // Re-fetch if we have data
    if (state.lastCity) {
      await performSearch(state.lastCity);
    }
  }

  // ---- Geolocation ----

  function handleGeolocation() {
    if (!navigator.geolocation) {
      DOM.errorTitle.textContent = 'Geolocation Unavailable';
      DOM.errorMessage.textContent = 'Your browser does not support geolocation. Please search for a city manually.';
      showState('error');
      return;
    }

    showState('loading');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        performSearchByCoords(position.coords.latitude, position.coords.longitude);
      },
      () => {
        DOM.errorTitle.textContent = 'Location Access Denied';
        DOM.errorMessage.textContent = 'Please allow location access in your browser settings, or search for a city manually.';
        showState('error');
      },
      { timeout: 10000 }
    );
  }

  // ---- Background Particles ----

  function createParticles() {
    const colors = [
      'rgba(96, 165, 250, 0.15)',
      'rgba(167, 139, 250, 0.12)',
      'rgba(34, 211, 238, 0.10)',
      'rgba(244, 114, 182, 0.08)',
    ];

    for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
      const particle = document.createElement('div');
      particle.classList.add('particle');
      const size = Math.random() * 6 + 2;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const left = Math.random() * 100;
      const duration = Math.random() * 20 + 15;
      const delay = Math.random() * 20;

      particle.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        left: ${left}%;
        animation-duration: ${duration}s;
        animation-delay: ${delay}s;
        box-shadow: 0 0 ${size * 2}px ${color};
      `;

      DOM.bgParticles.appendChild(particle);
    }
  }

  // ---- Event Listeners ----

  function setupEventListeners() {
    // Search
    DOM.searchBtn.addEventListener('click', () => {
      performSearch(DOM.searchInput.value);
    });

    DOM.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        performSearch(DOM.searchInput.value);
      }
    });

    DOM.searchInput.addEventListener('input', (e) => {
      handleSearchInput(e.target.value);
    });

    // Suggestions click
    DOM.searchSuggestions.addEventListener('click', (e) => {
      const item = e.target.closest('.suggestion-item');
      if (item) {
        const city = item.dataset.city;
        DOM.searchInput.value = city;
        DOM.searchSuggestions.classList.remove('active');
        performSearch(city);
      }
    });

    // Close suggestions on outside click
    document.addEventListener('click', (e) => {
      if (!DOM.searchContainer.contains(e.target)) {
        DOM.searchSuggestions.classList.remove('active');
      }
    });

    // Unit toggle
    DOM.unitToggle.addEventListener('click', toggleUnit);

    // Geolocation
    DOM.locationBtn.addEventListener('click', handleGeolocation);

    // Quick cities
    document.querySelectorAll('.quick-city').forEach((btn) => {
      btn.addEventListener('click', () => {
        const city = btn.dataset.city;
        DOM.searchInput.value = city;
        performSearch(city);
      });
    });

    // Retry
    DOM.retryBtn.addEventListener('click', () => {
      if (state.lastCity) {
        performSearch(state.lastCity);
      } else {
        showState('welcome');
      }
    });
  }

  // ---- Initialize ----

  function init() {
    createParticles();
    setupEventListeners();
    showState('welcome');
  }

  // Boot
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
