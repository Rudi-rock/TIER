/**
 * JourneyMind AI - API Integration Module
 * Exposes methods for Nominatim, OpenRouteService, Open-Meteo, and Gemini.
 */

window.JourneyMind = window.JourneyMind || {};

window.JourneyMind.API = (function () {
  
  // Nominatim Autocomplete & Geocoding
  async function searchLocation(query) {
    if (!query || query.trim().length < 3) return [];
    
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=5`;
    
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Geocoding search failed');
      const data = await response.json();
      
      return data.map(item => {
        const addr = item.address || {};
        const city = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || '';
        const state = addr.state || addr.region || '';
        const country = addr.country || '';
        
        return {
          displayName: item.display_name,
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon),
          city: city,
          state: state,
          country: country,
          importance: item.importance || 0,
          raw: item
        };
      });
    } catch (error) {
      console.error('Nominatim Geocoding Error:', error);
      return [];
    }
  }

  // Open-Meteo Weather Retrieval
  async function fetchWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,snowfall,weather_code,wind_speed_10m&timezone=auto`;
    
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Weather fetching failed');
      const data = await response.json();
      
      const current = data.current || {};
      const weatherCode = current.weather_code || 0;
      
      // Map WMO Weather Codes to human descriptions & risk assessments
      let weatherDesc = "Clear";
      let rainIntensity = current.rain || 0; // mm
      let isHeavyRain = false;
      
      if (weatherCode >= 1 && weatherCode <= 3) weatherDesc = "Partly Cloudy";
      else if (weatherCode >= 45 && weatherCode <= 48) weatherDesc = "Foggy";
      else if (weatherCode >= 51 && weatherCode <= 55) weatherDesc = "Drizzle";
      else if (weatherCode >= 61 && weatherCode <= 65) {
        weatherDesc = "Rainy";
        if (weatherCode === 65) isHeavyRain = true;
      }
      else if (weatherCode >= 71 && weatherCode <= 77) weatherDesc = "Snowy";
      else if (weatherCode >= 80 && weatherCode <= 82) {
        weatherDesc = "Rain Showers";
        if (weatherCode === 82) isHeavyRain = true;
      }
      else if (weatherCode >= 95 && weatherCode <= 99) {
        weatherDesc = "Thunderstorms";
        isHeavyRain = true;
      }

      return {
        temperature: current.temperature_2m || 0,
        apparentTemperature: current.apparent_temperature || 0,
        humidity: current.relative_humidity_2m || 0,
        windSpeed: current.wind_speed_10m || 0,
        precipitation: current.precipitation || 0,
        rain: rainIntensity,
        description: weatherDesc,
        code: weatherCode,
        isHeavyRain: isHeavyRain || rainIntensity > 2.5 || current.wind_speed_10m > 40
      };
    } catch (error) {
      console.error('Open-Meteo Weather Error:', error);
      // Fail-safe default weather
      return {
        temperature: 24,
        apparentTemperature: 24,
        humidity: 60,
        windSpeed: 10,
        precipitation: 0,
        rain: 0,
        description: "Clear (Simulated)",
        code: 0,
        isHeavyRain: false
      };
    }
  }

  // OpenRouteService API (Dynamic Driving/Cycling Routes when possible)
  async function fetchRouteORS(startLon, startLat, endLon, endLat, orsKey) {
    if (!orsKey) {
      // Return null to signify no key, triggering high-fidelity Haversine simulation
      return null;
    }
    
    // ORS Driving-Car routing endpoint
    const url = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${orsKey}&start=${startLon},${startLat}&end=${endLon},${endLat}`;
    
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('ORS Routing request failed');
      const data = await response.json();
      
      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const properties = feature.properties || {};
        const summary = properties.summary || {};
        const coordinates = feature.geometry.coordinates || [];
        
        return {
          distanceKm: summary.distance ? (summary.distance / 1000) : null,
          durationMin: summary.duration ? (summary.duration / 60) : null,
          coordinates: coordinates // array of [lon, lat]
        };
      }
      return null;
    } catch (error) {
      console.error('OpenRouteService API Error:', error);
      return null;
    }
  }

  // Gemini API client
  async function generateAIContent(apiKey, systemPrompt, userMessage) {
    if (!apiKey) {
      // Return null, script.js will fall back to local rule-based intelligence
      return null;
    }
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const payload = {
      contents: [
        {
          role: "user",
          parts: [{ text: userMessage }]
        }
      ],
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1000
      }
    };
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || 'Gemini API call failed');
      }
      
      const data = await response.json();
      if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      }
      throw new Error('Empty response from Gemini');
    } catch (error) {
      console.error('Gemini API Error:', error);
      throw error;
    }
  }

  return {
    searchLocation,
    fetchWeather,
    fetchRouteORS,
    generateAIContent
  };
})();
