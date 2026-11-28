// External API demo: current weather in Platteville, Wisconsin, from Open-Meteo.
// Open-Meteo needs no API key for non-commercial use.
const button = document.querySelector('#weather-button');
const output = document.querySelector('#weather-output');

const url = 'https://api.open-meteo.com/v1/forecast'
  + '?latitude=42.73&longitude=-90.48'
  + '&current=temperature_2m,wind_speed_10m'
  + '&temperature_unit=fahrenheit&wind_speed_unit=mph';

button.addEventListener('click', async () => {
  button.disabled = true;
  output.textContent = 'Loading...';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    output.textContent = `Platteville right now: ${data.current.temperature_2m} °F, wind ${data.current.wind_speed_10m} mph.`
      + ` (Open-Meteo answered ${res.status} at ${new Date().toLocaleTimeString()}.)`;
  } catch (err) {
    output.textContent = `Error: could not get the weather (${err.message}). Try again in a moment.`;
  } finally {
    button.disabled = false;
  }
});
