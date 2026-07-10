/**
 * JourneyMind AI - Coordinator & Event Controller
 * Manages UI state, location disambiguation, map plotting, 
 * details drawer, and Gemini AI integrations.
 */

window.JourneyMind = window.JourneyMind || {};

(function () {
  const API = window.JourneyMind.API;
  const Engine = window.JourneyMind.Engine;

  // Safe localStorage helper
  function getStorageItem(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch (e) {
      console.warn("Storage access restricted:", e);
      return '';
    }
  }

  function setStorageItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("Storage write restricted:", e);
    }
  }

  function removeStorageItem(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage remove restricted:", e);
    }
  }

  // Application State
  const state = {
    selectedPersona: 'student',
    sourceLoc: null, // { displayName, lat, lon, city, state, country, countryCode }
    destLoc: null,
    distanceKm: 0,
    weather: {
      source: null,
      dest: null
    },
    optionsData: null, // output from Engine.generateOptions
    map: null,
    mapMarkers: [],
    mapPolyline: null,
    keys: {
      gemini: getStorageItem('jm_gemini_key'),
      ors: getStorageItem('jm_ors_key')
    }
  };

  // DOM Elements
  const els = {
    sourceInput: document.getElementById('source-input'),
    destinationInput: document.getElementById('destination-input'),
    clearSource: document.getElementById('clear-source'),
    clearDest: document.getElementById('clear-dest'),
    sourceDropdown: document.getElementById('source-dropdown'),
    destDropdown: document.getElementById('dest-dropdown'),
    personaContainer: document.getElementById('persona-container'),
    personaDesc: document.getElementById('persona-desc-box'),
    calculateBtn: document.getElementById('calculate-journey-btn'),
    
    // Slates & Results
    welcomeSlate: document.getElementById('welcome-slate'),
    resultsDashboard: document.getElementById('results-dashboard'),
    
    // Header Panel
    geoDistance: document.getElementById('geo-distance'),
    geoClassification: document.getElementById('geo-classification'),
    geoSourceText: document.getElementById('geo-source-text'),
    geoDestText: document.getElementById('geo-dest-text'),
    weatherSrcCity: document.getElementById('weather-src-city'),
    weatherSrcTemp: document.getElementById('weather-src-temp'),
    weatherSrcDesc: document.getElementById('weather-src-desc'),
    weatherDstCity: document.getElementById('weather-dst-city'),
    weatherDstTemp: document.getElementById('weather-dst-temp'),
    weatherDstDesc: document.getElementById('weather-dst-desc'),
    
    // Cards
    cityInsightsList: document.getElementById('city-insights-list'),
    transitOptionsList: document.getElementById('transit-options-list'),
    
    // Details Drawer
    detailsDrawer: document.getElementById('details-drawer'),
    closeDrawerBtn: document.getElementById('close-drawer-btn'),
    drawerPrimaryIcon: document.getElementById('drawer-primary-icon'),
    drawerRouteTitle: document.getElementById('drawer-route-title'),
    drawerScoreVal: document.getElementById('drawer-score-val'),
    metricBarSafety: document.getElementById('metric-bar-safety'),
    metricValSafety: document.getElementById('metric-val-safety'),
    metricBarComfort: document.getElementById('metric-bar-comfort'),
    metricValComfort: document.getElementById('metric-val-comfort'),
    metricBarReliability: document.getElementById('metric-bar-reliability'),
    metricValReliability: document.getElementById('metric-val-reliability'),
    metricBarSustainability: document.getElementById('metric-bar-sustainability'),
    metricValSustainability: document.getElementById('metric-val-sustainability'),
    metricBarTime: document.getElementById('metric-bar-time'),
    metricValTime: document.getElementById('metric-val-time'),
    metricBarCost: document.getElementById('metric-bar-cost'),
    metricValCost: document.getElementById('metric-val-cost'),
    drawerStatDist: document.getElementById('drawer-stat-dist'),
    drawerStatTime: document.getElementById('drawer-stat-time'),
    drawerStatCost: document.getElementById('drawer-stat-cost'),
    drawerStatCarbon: document.getElementById('drawer-stat-carbon'),
    drawerAiLoading: document.getElementById('drawer-ai-loading'),
    drawerAiExplanation: document.getElementById('drawer-ai-explanation'),
    
    // Floating Assistant
    assistantTrigger: document.getElementById('assistant-trigger'),
    assistantPanel: document.getElementById('assistant-panel'),
    closeAssistantBtn: document.getElementById('close-assistant-btn'),
    chatBody: document.getElementById('chat-body'),
    assistantInput: document.getElementById('assistant-input'),
    sendAssistantMsg: document.getElementById('send-assistant-msg'),
    
    // Settings Modal
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    closeSettingsModal: document.getElementById('close-settings-modal'),
    geminiKeyInput: document.getElementById('gemini-key-input'),
    orsKeyInput: document.getElementById('ors-key-input'),
    saveKeysBtn: document.getElementById('save-keys-btn'),
    clearKeysBtn: document.getElementById('clear-keys-btn'),
    
    // Disambiguation Modal
    disambigModal: document.getElementById('disambig-modal'),
    closeDisambigModal: document.getElementById('close-disambig-modal'),
    disambigTitle: document.getElementById('disambig-title'),
    disambigOptionsList: document.getElementById('disambig-options-list'),
    
    // Debug Panel
    toggleDebugBtn: document.getElementById('toggle-debug-btn'),
    debugDrawer: document.getElementById('debug-drawer'),
    closeDebugBtn: document.getElementById('close-debug-btn'),
    debugGeo: document.getElementById('debug-geo'),
    debugWeather: document.getElementById('debug-weather'),
    debugCalculations: document.getElementById('debug-calculations'),

    // Mobile navigation
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileNavBackdrop: document.getElementById('mobile-nav-backdrop'),
    primaryNav: document.getElementById('primary-nav')
  };

  // Initialize UI
  function init() {
    setupPersonaSelector();
    setupEventListeners();
    setupMobileNav();
    setupDemoPills();
    initializeMap();
    
    // Pre-fill keys in inputs
    els.geminiKeyInput.value = state.keys.gemini;
    els.orsKeyInput.value = state.keys.ors;
  }

  // Set up the Persona buttons dynamically
  function setupPersonaSelector() {
    els.personaContainer.innerHTML = '';
    
    const icons = {
      student: '🎓',
      woman: '👩',
      worker: '💼',
      tourist: '✈️',
      senior: '👴'
    };

    Object.entries(Engine.PERSONAS).forEach(([key, profile]) => {
      const btn = document.createElement('button');
      btn.className = `persona-btn ${key === state.selectedPersona ? 'active' : ''}`;
      btn.dataset.persona = key;
      
      btn.innerHTML = `
        <span class="icon">${icons[key] || '👤'}</span>
        <span class="label">${profile.name}</span>
      `;
      
      btn.addEventListener('click', () => {
        // Switch persona
        document.querySelectorAll('.persona-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.selectedPersona = key;
        els.personaDesc.textContent = profile.description;
        
        // Instant re-evaluation if results already exist
        if (state.optionsData) {
          recalculateAndRenderOptions();
        }
      });
      
      els.personaContainer.appendChild(btn);
    });

    // Initial description
    els.personaDesc.textContent = Engine.PERSONAS[state.selectedPersona].description;
  }

  // Setup Autocomplete on location search fields
  function setupAutocomplete(inputEl, dropdownEl, stateProperty) {
    let timeout = null;
    
    inputEl.addEventListener('input', (e) => {
      const query = e.target.value;
      
      clearTimeout(timeout);
      if (query.trim().length < 3) {
        dropdownEl.innerHTML = '';
        dropdownEl.style.display = 'none';
        return;
      }
      
      // Debounce API calls
      timeout = setTimeout(async () => {
        const results = await API.searchLocation(query);
        renderDropdown(results, dropdownEl, inputEl, stateProperty);
      }, 400);
    });

    // Hide dropdown on click outside
    document.addEventListener('click', (e) => {
      if (!inputEl.contains(e.target) && !dropdownEl.contains(e.target)) {
        dropdownEl.style.display = 'none';
      }
    });
  }

  function renderDropdown(results, dropdownEl, inputEl, stateProperty) {
    dropdownEl.innerHTML = '';
    if (results.length === 0) {
      dropdownEl.style.display = 'none';
      return;
    }
    
    results.forEach(item => {
      const option = document.createElement('div');
      option.className = 'autocomplete-item';
      option.textContent = item.displayName;
      option.addEventListener('click', () => {
        inputEl.value = item.displayName;
        dropdownEl.style.display = 'none';
        
        // Extract country code from Nominatim address block
        const cc = item.raw.address?.country_code ? item.raw.address.country_code.toUpperCase() : '';
        state[stateProperty] = {
          displayName: item.displayName,
          lat: item.lat,
          lon: item.lon,
          city: item.city || item.state || 'Unknown',
          state: item.state,
          country: item.country,
          countryCode: cc
        };
        
        updateDebugGeo();
      });
      dropdownEl.appendChild(option);
    });
    
    dropdownEl.style.display = 'block';
  }

  // Location search clear helpers
  els.clearSource.addEventListener('click', () => {
    els.sourceInput.value = '';
    state.sourceLoc = null;
    els.sourceDropdown.style.display = 'none';
  });

  els.clearDest.addEventListener('click', () => {
    els.destinationInput.value = '';
    state.destLoc = null;
    els.destDropdown.style.display = 'none';
  });

  // Setup Event Listeners
  function setupEventListeners() {
    setupAutocomplete(els.sourceInput, els.sourceDropdown, 'sourceLoc');
    setupAutocomplete(els.destinationInput, els.destDropdown, 'destLoc');
    
    // Search Submit Button
    els.calculateBtn.addEventListener('click', () => triggerJourneyCalculation());

    // Settings Modal toggles
    els.settingsBtn.addEventListener('click', () => els.settingsModal.style.display = 'flex');
    els.closeSettingsModal.addEventListener('click', () => els.settingsModal.style.display = 'none');
    
    // Save API configs
    els.saveKeysBtn.addEventListener('click', () => {
      state.keys.gemini = els.geminiKeyInput.value.trim();
      state.keys.ors = els.orsKeyInput.value.trim();
      
      setStorageItem('jm_gemini_key', state.keys.gemini);
      setStorageItem('jm_ors_key', state.keys.ors);
      
      els.settingsModal.style.display = 'none';
      appendSystemMessage("API configurations updated. JourneyMind AI is ready.");
    });

    els.clearKeysBtn.addEventListener('click', () => {
      state.keys.gemini = '';
      state.keys.ors = '';
      els.geminiKeyInput.value = '';
      els.orsKeyInput.value = '';
      removeStorageItem('jm_gemini_key');
      removeStorageItem('jm_ors_key');
      els.settingsModal.style.display = 'none';
      appendSystemMessage("Keys cleared. Falling back to local simulations.");
    });

    // Close details drawer
    els.closeDrawerBtn.addEventListener('click', () => els.detailsDrawer.classList.remove('open'));

    // Floating Assistant Toggle
    els.assistantTrigger.addEventListener('click', () => {
      const show = els.assistantPanel.style.display === 'none';
      els.assistantPanel.style.display = show ? 'flex' : 'none';
    });
    
    els.closeAssistantBtn.addEventListener('click', () => {
      els.assistantPanel.style.display = 'none';
    });

    // Send chat message
    els.sendAssistantMsg.addEventListener('click', () => handleAssistantSend());
    els.assistantInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAssistantSend();
    });

    // Quick prompts in chat assistant
    document.querySelectorAll('.quick-prompt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = btn.textContent;
        els.assistantInput.value = text;
        handleAssistantSend();
      });
    });

    // Debug drawer
    els.toggleDebugBtn.addEventListener('click', () => {
      els.debugDrawer.classList.add('open');
    });
    els.closeDebugBtn.addEventListener('click', () => {
      els.debugDrawer.classList.remove('open');
    });
    
    els.closeDisambigModal.addEventListener('click', () => {
      els.disambigModal.style.display = 'none';
    });
  }

  function setMobileNavOpen(isOpen) {
    document.body.classList.toggle('nav-open', isOpen);
    if (els.mobileMenuBtn) {
      els.mobileMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      els.mobileMenuBtn.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    }
    if (els.mobileNavBackdrop) {
      els.mobileNavBackdrop.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    }
  }

  function setupMobileNav() {
    if (!els.mobileMenuBtn || !els.primaryNav) return;

    els.mobileMenuBtn.addEventListener('click', () => {
      setMobileNavOpen(!document.body.classList.contains('nav-open'));
    });

    if (els.mobileNavBackdrop) {
      els.mobileNavBackdrop.addEventListener('click', () => setMobileNavOpen(false));
    }

    els.primaryNav.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.matchMedia('(max-width: 767px)').matches) {
          setMobileNavOpen(false);
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        setMobileNavOpen(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 767 && document.body.classList.contains('nav-open')) {
        setMobileNavOpen(false);
      }
      if (state.map) {
        try {
          state.map.invalidateSize();
        } catch (e) {
          console.warn("Map resize skipped:", e);
        }
      }
    });
  }

  // Pre-configured Quick Trial Pills
  function setupDemoPills() {
    document.querySelectorAll('.demo-pill').forEach(pill => {
      pill.addEventListener('click', async () => {
        const src = pill.dataset.src;
        const dst = pill.dataset.dst;
        
        els.sourceInput.value = src;
        els.destinationInput.value = dst;
        
        // Animate button pulse
        els.calculateBtn.classList.add('pulse');
        
        // Search geocodes dynamically
        const srcResults = await API.searchLocation(src);
        const dstResults = await API.searchLocation(dst);
        
        if (srcResults.length > 0) {
          const item = srcResults[0];
          const cc = item.raw.address?.country_code ? item.raw.address.country_code.toUpperCase() : '';
          state.sourceLoc = { displayName: item.displayName, lat: item.lat, lon: item.lon, city: item.city || item.state, country: item.country, countryCode: cc };
        }
        
        if (dstResults.length > 0) {
          const item = dstResults[0];
          const cc = item.raw.address?.country_code ? item.raw.address.country_code.toUpperCase() : '';
          state.destLoc = { displayName: item.displayName, lat: item.lat, lon: item.lon, city: item.city || item.state, country: item.country, countryCode: cc };
        }
        
        updateDebugGeo();
        els.calculateBtn.classList.remove('pulse');
        triggerJourneyCalculation();
      });
    });
  }

  // Initialize Leaflet Map
  function initializeMap() {
    if (typeof L === 'undefined') {
      console.warn("Leaflet map library is not loaded.");
      return;
    }
    try {
      // Standard initial center: global equator view
      state.map = L.map('map', {
        zoomControl: false
      }).setView([20, 0], 2);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(state.map);

      L.control.zoom({ position: 'bottomright' }).addTo(state.map);
    } catch (e) {
      console.error("Leaflet map initialization failed:", e);
    }
  }

  // Draw pins and routes on Map
  function drawMapFeatures(routeCoords) {
    if (typeof L === 'undefined' || !state.map) return;
    
    try {
      // Clean existing
      state.mapMarkers.forEach(m => state.map.removeLayer(m));
      state.mapMarkers = [];
      if (state.mapPolyline) state.map.removeLayer(state.mapPolyline);

      if (!state.sourceLoc || !state.destLoc) return;

      // Pin markers
      const sourcePin = L.marker([state.sourceLoc.lat, state.sourceLoc.lon]).addTo(state.map)
        .bindPopup(`<b>Start</b>: ${state.sourceLoc.city}`);
      const destPin = L.marker([state.destLoc.lat, state.destLoc.lon]).addTo(state.map)
        .bindPopup(`<b>Destination</b>: ${state.destLoc.city}`);

      state.mapMarkers.push(sourcePin, destPin);

      const latlngs = [];
      if (routeCoords && routeCoords.length > 0) {
        // Draw actual coordinates resolved from ORS
        routeCoords.forEach(c => latlngs.push([c[1], c[0]]));
        state.mapPolyline = L.polyline(latlngs, { color: '#0071e3', weight: 4, opacity: 0.85 }).addTo(state.map);
      } else {
        // Fallback: draw curved/dashed line representing geodesical path
        const start = [state.sourceLoc.lat, state.sourceLoc.lon];
        const end = [state.destLoc.lat, state.destLoc.lon];
        
        state.mapPolyline = L.polyline([start, end], { 
          color: '#86868b', 
          weight: 3, 
          dashArray: '8, 8', 
          opacity: 0.75 
        }).addTo(state.map);
      }

      // Fit map bounds to view both pins
      const group = new L.featureGroup(state.mapMarkers);
      state.map.fitBounds(group.getBounds().pad(0.15));
    } catch (e) {
      console.error("Failed drawing map features:", e);
    }
  }

  // Core Journey Calculation Workflow (Location Disambiguation -> Weather -> Scoring -> Render)
  async function triggerJourneyCalculation() {
    let srcQuery = els.sourceInput.value.trim();
    let dstQuery = els.destinationInput.value.trim();

    if (!srcQuery || !dstQuery) {
      alert("Please enter both starting location and destination.");
      return;
    }

    els.calculateBtn.disabled = true;
    els.calculateBtn.querySelector('span').textContent = "Geocoding coordinates...";

    // 1. Resolve source location if not already selected from autocomplete
    if (!state.sourceLoc) {
      const res = await API.searchLocation(srcQuery);
      if (res.length === 0) {
        alert(`Could not resolve location: "${srcQuery}". Try another spelling.`);
        resetBtn();
        return;
      }
      
      if (res.length > 1) {
        // Prompt disambiguation
        openDisambigModal("Starting Location Ambiguity", res, (selected) => {
          state.sourceLoc = {
            displayName: selected.displayName,
            lat: selected.lat,
            lon: selected.lon,
            city: selected.city || selected.state,
            country: selected.country,
            countryCode: selected.raw.address?.country_code?.toUpperCase() || ''
          };
          els.sourceInput.value = selected.displayName;
          updateDebugGeo();
          triggerJourneyCalculation(); // re-trigger
        });
        resetBtn();
        return;
      }
      const selected = res[0];
      state.sourceLoc = {
        displayName: selected.displayName,
        lat: selected.lat,
        lon: selected.lon,
        city: selected.city || selected.state,
        country: selected.country,
        countryCode: selected.raw.address?.country_code?.toUpperCase() || ''
      };
      els.sourceInput.value = selected.displayName;
    }

    // 2. Resolve destination location if not already selected from autocomplete
    if (!state.destLoc) {
      const res = await API.searchLocation(dstQuery);
      if (res.length === 0) {
        alert(`Could not resolve location: "${dstQuery}". Try another spelling.`);
        resetBtn();
        return;
      }
      
      if (res.length > 1) {
        // Prompt disambiguation
        openDisambigModal("Destination Location Ambiguity", res, (selected) => {
          state.destLoc = {
            displayName: selected.displayName,
            lat: selected.lat,
            lon: selected.lon,
            city: selected.city || selected.state,
            country: selected.country,
            countryCode: selected.raw.address?.country_code?.toUpperCase() || ''
          };
          els.destinationInput.value = selected.displayName;
          updateDebugGeo();
          triggerJourneyCalculation(); // re-trigger
        });
        resetBtn();
        return;
      }
      const selected = res[0];
      state.destLoc = {
        displayName: selected.displayName,
        lat: selected.lat,
        lon: selected.lon,
        city: selected.city || selected.state,
        country: selected.country,
        countryCode: selected.raw.address?.country_code?.toUpperCase() || ''
      };
      els.destinationInput.value = selected.displayName;
    }

    updateDebugGeo();
    els.calculateBtn.querySelector('span').textContent = "Fetching meteorological data...";

    // 3. Fetch Weather from Open-Meteo
    state.weather.source = await API.fetchWeather(state.sourceLoc.lat, state.sourceLoc.lon);
    state.weather.dest = await API.fetchWeather(state.destLoc.lat, state.destLoc.lon);
    
    updateDebugWeather();

    els.calculateBtn.querySelector('span').textContent = "Analyzing routing matrices...";

    // 4. Calculate Distance
    state.distanceKm = Engine.calculateHaversine(
      state.sourceLoc.lat, state.sourceLoc.lon,
      state.destLoc.lat, state.destLoc.lon
    );

    // 5. Query OpenRouteService if ORS API key is available
    let routeCoords = null;
    if (state.keys.ors && state.distanceKm < 1000) {
      // ORS works best for < 1000km road journeys
      const routeData = await API.fetchRouteORS(
        state.sourceLoc.lon, state.sourceLoc.lat,
        state.destLoc.lon, state.destLoc.lat,
        state.keys.ors
      );
      if (routeData) {
        if (routeData.distanceKm) state.distanceKm = routeData.distanceKm;
        routeCoords = routeData.coordinates;
      }
    }

    // 6. Generate transit options through Engine
    state.optionsData = Engine.generateOptions(
      state.distanceKm,
      state.weather.source,
      state.weather.dest,
      state.selectedPersona,
      state.sourceLoc,
      state.destLoc
    );

    updateDebugCalculations();

    // 7. Render Everything
    renderResults(routeCoords);
    resetBtn();
  }

  function resetBtn() {
    els.calculateBtn.disabled = false;
    els.calculateBtn.querySelector('span').textContent = "Analyze Mobility Matrix";
  }

  // Open Location Clarification Dialog (Disambiguation)
  function openDisambigModal(title, locations, callback) {
    els.disambigTitle.textContent = title;
    els.disambigOptionsList.innerHTML = '';
    
    locations.forEach(loc => {
      const btn = document.createElement('button');
      btn.className = 'disambig-option-btn';
      btn.innerHTML = `
        <strong>${loc.displayName}</strong><br>
        <span style="font-size:0.75rem; color:var(--text-muted);">Coordinates: [${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}]</span>
      `;
      btn.addEventListener('click', () => {
        els.disambigModal.style.display = 'none';
        callback(loc);
      });
      els.disambigOptionsList.appendChild(btn);
    });

    els.disambigModal.style.display = 'flex';
  }

  // Render calculated results to Dashboard
  function renderResults(routeCoords) {
    els.welcomeSlate.style.display = 'none';
    els.resultsDashboard.style.display = 'flex';

    const info = state.optionsData;

    // Header geo updates
    els.geoDistance.textContent = `${info.distanceKm.toFixed(1)} km`;
    els.geoClassification.textContent = `${info.journeyClass.type} Journey — ${info.journeyClass.description}`;
    
    // Clean names for display
    const cleanSrc = state.sourceLoc.displayName.split(',')[0] + (state.sourceLoc.country ? ', ' + state.sourceLoc.country : '');
    const cleanDst = state.destLoc.displayName.split(',')[0] + (state.destLoc.country ? ', ' + state.destLoc.country : '');
    els.geoSourceText.textContent = cleanSrc;
    els.geoDestText.textContent = cleanDst;

    // Weather nodes
    els.weatherSrcCity.textContent = state.sourceLoc.city;
    els.weatherSrcTemp.textContent = `${state.weather.source.temperature}°C`;
    els.weatherSrcDesc.textContent = `${state.weather.source.description} (${state.weather.source.windSpeed} km/h wind)`;

    els.weatherDstCity.textContent = state.destLoc.city;
    els.weatherDstTemp.textContent = `${state.weather.dest.temperature}°C`;
    els.weatherDstDesc.textContent = `${state.weather.dest.description}`;

    // Render maps
    if (state.map) {
      setTimeout(() => {
        try {
          state.map.invalidateSize();
          drawMapFeatures(routeCoords);
        } catch (e) {
          console.error("Map resize failed:", e);
        }
      }, 100);
    }

    // City Intelligence Insights
    renderCityInsights(info);

    // Render recommendations
    renderTransitCards(info.options);
  }

  // Quick switch persona recalculates scores instantly without hitting APIs
  function recalculateAndRenderOptions() {
    if (!state.optionsData) return;
    
    // Re-score each option
    state.optionsData.options.forEach(opt => {
      // In hybrid cases, persona weights are applied to combined scores
      const profile = Engine.PERSONAS[state.selectedPersona];
      const w = profile.weights;
      const m = opt.metrics;

      let timeMetric = opt.calculatedMetrics?.timeScore || 5;

      const rawScore = 
        (m.safety * w.safety) +
        (m.costMetric * w.cost) +
        (timeMetric * w.time) +
        (m.reliability * w.reliability) +
        (m.comfort * w.comfort) +
        (m.sustainability * w.sustainability);

      opt.commuteScore = Math.max(0, Math.min(100, Math.round(rawScore * 10)));
    });

    // Re-sort
    state.optionsData.options.sort((a, b) => b.commuteScore - a.commuteScore);

    // Re-render
    renderTransitCards(state.optionsData.options);
    updateDebugCalculations();
  }

  // Populate dynamic cards
  function renderTransitCards(options) {
    els.transitOptionsList.innerHTML = '';
    
    if (options.length === 0) {
      els.transitOptionsList.innerHTML = `
        <div class="transit-card">
          <div class="transit-info-block">
            <h4 class="mode-title">No Commute Vectors Found</h4>
            <p class="mode-desc">Physical constraints or ocean boundaries prevent transit matching.</p>
          </div>
        </div>
      `;
      return;
    }

    const emojiMap = {
      metro: '🚇',
      bus: '🚌',
      auto: '🛺',
      cab: '🚖',
      bike: '🚲',
      train: '🚂',
      flight: '✈️',
      hybrid_flight_metro: '✈️🚇',
      hybrid_flight_cab: '✈️🚖'
    };

    options.forEach((opt, idx) => {
      const isTop = idx === 0;
      
      const card = document.createElement('div');
      card.className = `transit-card ${isTop ? 'top-ranked' : ''}`;
      
      // Map score ranges to design tokens
      let badgeClass = 'score-amber';
      if (opt.commuteScore >= 80) badgeClass = 'score-green';
      else if (opt.commuteScore < 50) badgeClass = 'score-red';
      if (isTop) badgeClass = 'score-top';

      const formattedCarbon = opt.carbonGrams >= 1000 
        ? `${(opt.carbonGrams / 1000).toFixed(1)} kg` 
        : `${opt.carbonGrams} g`;

      const formattedHours = opt.durationMin >= 60 
        ? `${Math.floor(opt.durationMin / 60)}h ${opt.durationMin % 60}m` 
        : `${opt.durationMin} min`;

      card.innerHTML = `
        <div class="transit-icon-wrapper">
          ${emojiMap[opt.modeKey] || '✨'}
        </div>
        <div class="transit-info-block">
          <h4 class="mode-title">${opt.mode}</h4>
          <p class="mode-desc">Dynamic route recommendation</p>
        </div>
        <div class="transit-stat">
          <span class="label">Time</span>
          <span class="val">${formattedHours}</span>
        </div>
        <div class="transit-stat">
          <span class="label">Est. Cost</span>
          <span class="val">${opt.currencySymbol}${opt.cost}</span>
        </div>
        <div class="transit-stat">
          <span class="label">Carbon</span>
          <span class="val">${formattedCarbon}</span>
        </div>
        <div style="display:flex; align-items:center; gap: 12px;">
          <div class="score-badge ${badgeClass}">
            <span>${opt.commuteScore}</span>
          </div>
          <button class="secondary-btn inspect-btn">Details</button>
        </div>
      `;

      card.querySelector('.inspect-btn').addEventListener('click', () => openDetailsDrawer(opt));
      els.transitOptionsList.appendChild(card);
    });
  }

  // Populate City Insights
  function renderCityInsights(info) {
    els.cityInsightsList.innerHTML = '';
    
    // Insight 1: Weather alert
    const srcHeavy = state.weather.source.isHeavyRain;
    const dstHeavy = state.weather.dest.isHeavyRain;
    if (srcHeavy || dstHeavy) {
      const label = srcHeavy && dstHeavy ? 'Heavy Precipitation at Source & Destination' : (srcHeavy ? `Precipitation at ${state.sourceLoc.city}` : `Precipitation at ${state.destLoc.city}`);
      addInsightItem('risk-high', '🌧️', label, 'Road travel speeds reduced. Bike safety ratings degraded. Underground metro systems optimized.');
    } else {
      addInsightItem('risk-low', '☀️', 'Stable Meteorology', 'No active severe weather alarms. Standard dispatch weights apply.');
    }

    // Insight 2: Carbon Footprint Assessment
    const flightOption = info.options.find(o => o.modeKey === 'flight');
    const greenOption = info.options.find(o => o.modeKey === 'bike' || o.modeKey === 'metro' || o.modeKey === 'train');
    if (flightOption && greenOption) {
      const savings = Math.round((flightOption.carbonGrams - greenOption.carbonGrams) / 1000);
      addInsightItem('risk-med', '🌱', 'Carbon Delta Warning', `Choosing ${greenOption.mode} instead of flight offsets approx ${savings} kg CO₂ on this route.`);
    }

    // Insight 3: Complexity
    if (info.journeyClass.type === 'International') {
      addInsightItem('risk-med', '🛂', 'Cross-border Complexity', 'International borders detected. Visas, transfers, and custom check-in cycles required.');
    } else if (info.journeyClass.type === 'Long Distance') {
      addInsightItem('risk-med', '😴', 'Fatigue Index', 'Long range intercity travel. Regular rest stops and hydration advised for road transits.');
    }

    // Insight 4: General Traffic Risks
    if (state.weather.source.windSpeed > 30) {
      addInsightItem('risk-high', '💨', 'High Wind Alert', 'Wind speeds exceeding 30 km/h. Open highway crosswinds and bike stabilization risk.');
    }
  }

  function addInsightItem(riskClass, icon, label, text) {
    const item = document.createElement('div');
    item.className = `insight-item ${riskClass}`;
    item.innerHTML = `
      <div class="icon">${icon}</div>
      <div>
        <span class="label">${label}</span>
        <span class="text">${text}</span>
      </div>
    `;
    els.cityInsightsList.appendChild(item);
  }

  // Slide Open Details Drawer
  async function openDetailsDrawer(route) {
    els.detailsDrawer.classList.add('open');

    // Fill structural elements
    els.drawerRouteTitle.textContent = route.mode;
    els.drawerScoreVal.textContent = route.commuteScore;
    els.drawerStatDist.textContent = `${route.distanceKm} km`;
    
    const formattedHours = route.durationMin >= 60 
      ? `${Math.floor(route.durationMin / 60)}h ${route.durationMin % 60}m` 
      : `${route.durationMin} min`;
    els.drawerStatTime.textContent = formattedHours;
    els.drawerStatCost.textContent = `${route.currencySymbol}${route.cost}`;
    els.drawerStatCarbon.textContent = `${(route.carbonGrams / 1000).toFixed(2)} kg`;

    // Emoji icon
    const emojiMap = { metro: '🚇', bus: '🚌', auto: '🛺', cab: '🚖', bike: '🚲', train: '🚂', flight: '✈️' };
    els.drawerPrimaryIcon.textContent = emojiMap[route.modeKey] || '✨';

    // Slide bars
    animateDrawerMetricBar(els.metricBarSafety, els.metricValSafety, route.metrics.safety);
    animateDrawerMetricBar(els.metricBarComfort, els.metricValComfort, route.metrics.comfort);
    animateDrawerMetricBar(els.metricBarReliability, els.metricValReliability, route.metrics.reliability);
    animateDrawerMetricBar(els.metricBarSustainability, els.metricValSustainability, route.metrics.sustainability);
    animateDrawerMetricBar(els.metricBarTime, els.metricValTime, route.calculatedMetrics?.timeScore || 5);
    animateDrawerMetricBar(els.metricBarCost, els.metricValCost, route.metrics.costMetric);

    // Call Gemini AI explanation
    await renderAIExplanation(route);
  }

  function animateDrawerMetricBar(barEl, valEl, rating) {
    valEl.textContent = rating.toFixed(1);
    const percentage = rating * 10; // 0-10 rating to 0-100%
    barEl.style.width = '0%';
    setTimeout(() => {
      barEl.style.width = `${percentage}%`;
    }, 100);
  }

  // AI Route Explanations
  async function renderAIExplanation(route) {
    els.drawerAiLoading.style.display = 'flex';
    els.drawerAiExplanation.style.display = 'none';

    const systemPrompt = `You are JourneyMind AI, a cognitive mobility intelligence agent. Explain why a specific route was recommended or scored. Analyze the inputs: Source, Destination, Distance, Weather, Persona, and the metrics of the selected route. Keep your explanation to a single short, professional paragraph. Direct your response to the user.`;
    
    const userMessage = `
      Source: ${state.sourceLoc.city} (${state.weather.source.description}, Temp: ${state.weather.source.temperature}°C)
      Destination: ${state.destLoc.city} (${state.weather.dest.description}, Temp: ${state.weather.dest.temperature}°C)
      Distance: ${state.distanceKm} km
      Selected Persona: ${state.selectedPersona}
      Route Selected: ${route.mode}
      Route Score: ${route.commuteScore}/100
      Safety Metric: ${route.metrics.safety}/10
      Cost Metric: ${route.metrics.costMetric}/10
      Comfort Metric: ${route.metrics.comfort}/10
      Reliability Metric: ${route.metrics.reliability}/10
    `;

    try {
      let explanationText = null;
      if (state.keys.gemini) {
        explanationText = await API.generateAIContent(state.keys.gemini, systemPrompt, userMessage);
      }
      
      if (!explanationText) {
        // Run smart local rules simulator
        explanationText = simulateExplanation(route);
      }

      els.drawerAiExplanation.textContent = explanationText;
    } catch (err) {
      els.drawerAiExplanation.textContent = `Error compiling AI insight: ${err.message}. Showing local backup description: ${simulateExplanation(route)}`;
    } finally {
      els.drawerAiLoading.style.display = 'none';
      els.drawerAiExplanation.style.display = 'block';
    }
  }

  // Simulated AI Reasoning Engine (Rules fallback)
  function simulateExplanation(route) {
    const profile = Engine.PERSONAS[state.selectedPersona];
    const sourceWeatherDesc = state.weather.source.description.toLowerCase();
    const destWeatherDesc = state.weather.dest.description.toLowerCase();
    
    let text = `For a ${state.selectedPersona} commute, the ${route.mode} scores ${route.commuteScore}/100. `;
    
    if (state.selectedPersona === 'student') {
      text += `Due to your budget focus, cost is heavily weighted (50%). Since ${route.mode} costs only ${route.currencySymbol}${route.cost}, it satisfies this condition. `;
    } else if (state.selectedPersona === 'woman') {
      text += `Given the safety priority (50%), ${route.mode} is chosen due to its high safety score of ${route.metrics.safety}/10. `;
    } else if (state.selectedPersona === 'worker') {
      text += `Optimized for reliability (35%) and time-efficiency (30%), ${route.mode} balances speed and predictability for a tight work schedule. `;
    } else if (state.selectedPersona === 'senior') {
      text += `Comfort (45%) and safety (25%) weights drive this priority. The ${route.mode} provides a high comfort rating (${route.metrics.comfort}/10) with minimal physical effort. `;
    } else {
      text += `Convenience and comfort are prioritized on this travel path. `;
    }

    if (sourceWeatherDesc.includes('rain') || destWeatherDesc.includes('rain')) {
      text += `Meteorological intelligence shows active precipitation. Underground rails or enclosed vehicles are favored, while open air modes like E-Bikes have safety deductions.`;
    } else {
      text += `Favorable weather conditions at the source and destination maintain standard transit performance.`;
    }

    return text;
  }

  // Floating Chat Assistant Response Coordination
  async function handleAssistantSend() {
    const query = els.assistantInput.value.trim();
    if (!query) return;

    // Echo user message
    appendChatMessage('user', query);
    els.assistantInput.value = '';

    // Scroll chat down
    els.chatBody.scrollTop = els.chatBody.scrollHeight;

    // Show typing state
    const loadingBubble = document.createElement('div');
    loadingBubble.className = 'message system-msg typing-msg';
    loadingBubble.textContent = "Analyzing context...";
    els.chatBody.appendChild(loadingBubble);
    els.chatBody.scrollTop = els.chatBody.scrollHeight;

    const systemPrompt = `You are JourneyMind AI, a cognitive floating mobility assistant. You help users optimize their trips based on weather, safety, comfort, and persona profiles. Use the current query context if it exists: Source: ${state.sourceLoc ? state.sourceLoc.city : 'Not set'}, Destination: ${state.destLoc ? state.destLoc.city : 'Not set'}, Distance: ${state.distanceKm.toFixed(1)} km, Persona: ${state.selectedPersona}. Answer in 1-3 professional sentences.`;

    try {
      let reply = null;
      if (state.keys.gemini) {
        reply = await API.generateAIContent(state.keys.gemini, systemPrompt, query);
      }
      
      if (!reply) {
        // Local rules-based assistant simulator
        reply = simulateAssistantReply(query);
      }

      els.chatBody.removeChild(loadingBubble);
      appendChatMessage('system', reply);
    } catch (err) {
      els.chatBody.removeChild(loadingBubble);
      appendChatMessage('system', `Error contacting AI assistant: ${err.message}. Fallback answer: ${simulateAssistantReply(query)}`);
    } finally {
      els.chatBody.scrollTop = els.chatBody.scrollHeight;
    }
  }

  function simulateAssistantReply(query) {
    const q = query.toLowerCase();
    
    if (q.includes('rain') || q.includes('weather')) {
      if (state.weather.source) {
        const isRain = state.weather.source.isHeavyRain || state.weather.dest.isHeavyRain;
        return `We currently fetch weather via Open-Meteo. ${isRain ? 'Active precipitation has degraded road transport reliability by 20% and bike safety by 40%.' : 'Weather is currently clear, preserving standard commute metrics.'}`;
      }
      return "When it rains, our weather engine automatically increases the safety weight of underground rail options while downgrading e-bikes, and adds traffic delays of 25% to cabs and buses.";
    }

    if (q.includes('safest') || q.includes('safety')) {
      if (state.optionsData && state.optionsData.options.length > 0) {
        const safest = [...state.optionsData.options].sort((a,b) => b.metrics.safety - a.metrics.safety)[0];
        return `Based on safety scoring, the safest commute vector is the **${safest.mode}** (Safety rating: ${safest.metrics.safety}/10). You can choose the Woman Commuter persona to prioritize safety in rankings.`;
      }
      return "The Woman Commuter persona puts a 50% score weight on safety. Flights and Metros consistently rank highest for physical safety and reliability.";
    }

    if (q.includes('cheap') || q.includes('cost') || q.includes('reduce')) {
      if (state.optionsData && state.optionsData.options.length > 0) {
        const cheapest = [...state.optionsData.options].sort((a,b) => a.cost - b.cost)[0];
        return `To reduce expense on this trip, choose the **${cheapest.mode}** which costs only ${cheapest.currencySymbol}${cheapest.cost}. Switch to the Student persona to rank cheaper routes highest automatically.`;
      }
      return "Switching to the Student persona gives cost a 50% score weighting, prioritizing e-bikes, trains, or metro routes over cab and air transit.";
    }

    if (q.includes('change') || q.includes('why')) {
      return `Journey rankings represent a multi-layered equation: Commute Score = (Safety × Weight) + (Cost × Weight) + ... Weather alerts, distance thresholds, and selected personas dynamically recalibrate these scores in real time.`;
    }

    return "I am your mobility coordinator. I analyze real-world constraints (OpenStreetMap geocoding, Open-Meteo rain and wind models) and weight configurations (Persona Engine) to find your perfect transit match.";
  }

  function appendChatMessage(sender, text) {
    const bubble = document.createElement('div');
    bubble.className = `message ${sender === 'user' ? 'user-msg' : 'system-msg'}`;
    bubble.textContent = text;
    els.chatBody.appendChild(bubble);
  }

  function appendSystemMessage(text) {
    appendChatMessage('system', text);
    els.chatBody.scrollTop = els.chatBody.scrollHeight;
  }

  // Telemetry updates
  function updateDebugGeo() {
    els.debugGeo.textContent = JSON.stringify({
      source: state.sourceLoc,
      destination: state.destLoc
    }, null, 2);
  }

  function updateDebugWeather() {
    els.debugWeather.textContent = JSON.stringify(state.weather, null, 2);
  }

  function updateDebugCalculations() {
    if (!state.optionsData) return;
    
    // Extract raw weights for active persona
    const profile = Engine.PERSONAS[state.selectedPersona];
    
    els.debugCalculations.textContent = JSON.stringify({
      distance: `${state.distanceKm.toFixed(2)} km`,
      classification: state.optionsData.journeyClass,
      activePersona: state.selectedPersona,
      personaWeights: profile.weights,
      scoresTelemetry: state.optionsData.options.map(o => ({
        mode: o.mode,
        key: o.modeKey,
        rawCost: o.cost,
        carbonGrams: o.carbonGrams,
        metrics: o.metrics,
        scoreCalculated: o.commuteScore
      }))
    }, null, 2);
  }

  // Run initial setup on load
  init();
})();
