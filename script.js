const input = document.getElementById('city-input');
const suggestionsBox = document.getElementById('suggestions');
const getBtn = document.getElementById('get-weather-btn');
const mainBody = document.getElementById('mainbody');

let selectedCity = null;

input.addEventListener('input', async () => {
	const query = input.value.trim();

	if (query.length < 2) {
		suggestionsBox.innerHTML = '';
		return;
	}

	const res = await fetch(
		`https://geocoding-api.open-meteo.com/v1/search?name=${query}`,
	);
	const data = await res.json();

	suggestionsBox.innerHTML = '';

	(data.results || []).slice(0, 5).forEach((city) => {
		const div = document.createElement('div');
		div.className = 'suggestion';
		div.textContent = `${city.name}, ${city.country}`;

		div.onclick = () => {
			selectedCity = city;
			input.value = city.name;
			suggestionsBox.innerHTML = '';
		};

		suggestionsBox.appendChild(div);
	});
});

async function getCityCoords(cityName) {
	const res = await fetch(
		`https://geocoding-api.open-meteo.com/v1/search?name=${cityName}`,
	);
	const data = await res.json();

	if (!data.results || data.results.length === 0) {
		return null;
	}

	return data.results[0];
}

getBtn.addEventListener('click', async () => {
	let cityData = selectedCity;

	if (!cityData) {
		const typed = input.value.trim();

		if (!typed) {
			alert('Enter a city name');
			return;
		}

		cityData = await getCityCoords(typed);

		if (!cityData) {
			mainBody.innerHTML =
				'<p class="error-msg">City not found. Try another one.</p>';
			return;
		}
	}

	const { latitude, longitude, name } = cityData;

	try {
		const res = await fetch(
			`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,visibility,wind_speed_10m,wind_direction_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`,
		);

		const data = await res.json();

		display(data, name);
	} catch (err) {
		console.error(err);
		mainBody.innerHTML = '<p class="error-msg">Error loading weather</p>';
	}
});

function isDay(now, sunrise, sunset) {
	return now > sunrise && now < sunset;
}

function display(data, city) {
	const c = data.current;
	const d = data.daily;

	const sunrise = d.sunrise[0].split('T')[1];
	const sunset = d.sunset[0].split('T')[1];

	const now = c.time.split('T')[1];

	const dayState = isDay(now, sunrise, sunset) ? '🌞 Day' : '🌙 Night';

	mainBody.innerHTML = `
    <div class="weather-card">

      <h2 class="location">${city}</h2>

      <div class="temp">${Math.round(c.temperature_2m)}</div>

      <div class="day-indicator">${dayState}</div>

      <div class="grid">

        <div class="item">
          <span>Feels like</span>
          <strong>${Math.round(c.apparent_temperature)}°</strong>
        </div>

        <div class="item">
          <span>Visibility</span>
          <strong>${c.visibility ? (c.visibility / 1000).toFixed(1) : 'N/A'} km</strong>
        </div>

        <div class="item">
          <span>Low / High</span>
          <strong>${Math.round(d.temperature_2m_min[0])}° / ${Math.round(d.temperature_2m_max[0])}°</strong>
        </div>

        <div class="item">
          <span>Wind</span>
          <strong>${c.wind_speed_10m} km/h</strong>
        </div>

        <div class="item">
          <span>Direction</span>
          <strong>${c.wind_direction_10m}°</strong>
        </div>

        <div class="item">
          <span>Sunrise</span>
          <strong>${sunrise}</strong>
        </div>

        <div class="item">
          <span>Sunset</span>
          <strong>${sunset}</strong>
        </div>

      </div>

    </div>
  `;
}
