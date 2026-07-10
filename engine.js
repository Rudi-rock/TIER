/**
 * JourneyMind AI - Mobility Intelligence Engine
 * Handles Geography, Journey Classification, Transport Filtering, 
 * Travel Time, Cost, Weather adjustments, and Persona Scoring.
 */

window.JourneyMind = window.JourneyMind || {};

window.JourneyMind.Engine = (function () {

  // Continent/Landmass groupings to prevent impossible transit suggestions (like driving from Tokyo to Singapore)
  const LANDMASSES = {
    americas: ['US', 'CA', 'MX', 'BR', 'AR', 'CO', 'PE', 'VE', 'CL', 'EC', 'BO', 'PY', 'UY', 'GY', 'SR', 'GF'],
    eurasia_africa: ['IN', 'CN', 'RU', 'DE', 'FR', 'GB', 'IT', 'ES', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO', 'FI', 'PL', 'UA', 'RO', 'GR', 'TR', 'ZA', 'EG', 'NG', 'KE', 'MA', 'DZ', 'AE', 'SA', 'IR', 'IQ', 'PK', 'BD', 'NP', 'LK', 'MM', 'TH', 'VN', 'MY', 'SG', 'KH', 'LA', 'ID', 'PH'], // ID and PH are islands but can be reached from Southeast Asia Eurasian mainland only by flight. Let's handle islands carefully.
  };

  const ISLANDS = {
    'GB': 'uk', // United Kingdom has connection to France via Channel Tunnel, but let's classify it specially
    'JP': 'japan',
    'AU': 'australia',
    'NZ': 'new_zealand',
    'LK': 'sri_lanka',
    'MD': 'madagascar',
    'IS': 'iceland'
  };

  // Haversine Distance Formula (Universal fallback)
  function calculateHaversine(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Determine if land-based travel is physically possible
  function isLandConnectionPossible(loc1, loc2) {
    const c1 = loc1.countryCode ? loc1.countryCode.toUpperCase() : '';
    const c2 = loc2.countryCode ? loc2.countryCode.toUpperCase() : '';

    if (!c1 || !c2) return true; // Fail-safe: assume possible if unknown
    if (c1 === c2) return true; // Same country

    // Check islands
    if (ISLANDS[c1] && ISLANDS[c1] !== ISLANDS[c2]) {
      // Special exception for UK <-> Europe (Channel Tunnel exists, so UK <-> FR/DE is possible via train, but not cab/bus)
      if ((ISLANDS[c1] === 'uk' && ['FR', 'DE', 'NL', 'BE'].includes(c2)) || 
          (ISLANDS[c2] === 'uk' && ['FR', 'DE', 'NL', 'BE'].includes(c1))) {
        return 'rail_only';
      }
      return false; // Tokyo to Singapore, or Sri Lanka to India requires ocean crossing
    }
    if (ISLANDS[c2] && ISLANDS[c1] !== ISLANDS[c2]) {
      return false; 
    }

    // Check continent connectivity
    let group1 = null;
    let group2 = null;

    for (const [group, countries] of Object.entries(LANDMASSES)) {
      if (countries.includes(c1)) group1 = group;
      if (countries.includes(c2)) group2 = group;
    }

    if (group1 && group2 && group1 !== group2) {
      return false; // e.g. Americas to Eurasia-Africa
    }

    return true;
  }

  // Classify Journey
  function classifyJourney(distanceKm, loc1, loc2) {
    const c1 = loc1.country ? loc1.country.trim() : '';
    const c2 = loc2.country ? loc2.country.trim() : '';
    const isInternational = c1 && c2 && c1.toLowerCase() !== c2.toLowerCase();

    if (isInternational) {
      return {
        type: 'International',
        minKm: 0,
        maxKm: 40000,
        description: `Cross-border transit between ${c1} and ${c2}`
      };
    }

    if (distanceKm <= 50) {
      return { type: 'Local', minKm: 0, maxKm: 50, description: 'Short-range city commute' };
    } else if (distanceKm <= 500) {
      return { type: 'Regional', minKm: 50, maxKm: 500, description: 'Intra-state or regional travel' };
    } else if (distanceKm <= 1500) {
      return { type: 'Intercity', minKm: 500, maxKm: 1500, description: 'Inter-state express route' };
    } else {
      return { type: 'Long Distance', minKm: 1500, maxKm: 40000, description: 'Cross-country long-haul journey' };
    }
  }

  // Base configurations for transportation modes
  const TRANSIT_MODES = {
    metro: {
      name: "Metro",
      avgSpeed: 35, // km/h
      baseSafety: 9.0, baseComfort: 7.0, baseReliability: 9.5, baseSustainability: 9.5,
      costPerKmINR: 2, costBaseINR: 20,
      carbonGramsPerKm: 15,
      isLandOnly: true
    },
    bus: {
      name: "Bus",
      avgSpeed: 30,
      baseSafety: 7.5, baseComfort: 5.5, baseReliability: 7.0, baseSustainability: 8.0,
      costPerKmINR: 3, costBaseINR: 15,
      carbonGramsPerKm: 60,
      isLandOnly: true
    },
    auto: {
      name: "Auto Rickshaw",
      avgSpeed: 25, // modified slightly from cab speed for realism
      baseSafety: 5.5, baseComfort: 4.5, baseReliability: 8.0, baseSustainability: 6.0,
      costPerKmINR: 12, costBaseINR: 30,
      carbonGramsPerKm: 45,
      isLandOnly: true
    },
    cab: {
      name: "Cab / Taxi",
      avgSpeed: 40,
      baseSafety: 7.5, baseComfort: 8.0, baseReliability: 8.5, baseSustainability: 4.0,
      costPerKmINR: 18, costBaseINR: 60,
      carbonGramsPerKm: 120,
      isLandOnly: true
    },
    bike: {
      name: "E-Bike / Bicycle",
      avgSpeed: 35, // user requested 35 km/h
      baseSafety: 4.5, baseComfort: 3.0, baseReliability: 7.5, baseSustainability: 10.0,
      costPerKmINR: 2, costBaseINR: 10,
      carbonGramsPerKm: 0,
      isLandOnly: true
    },
    train: {
      name: "Express Train",
      avgSpeed: 70,
      baseSafety: 8.5, baseComfort: 7.5, baseReliability: 8.0, baseSustainability: 8.5,
      costPerKmINR: 4, costBaseINR: 150,
      carbonGramsPerKm: 25,
      isLandOnly: true
    },
    flight: {
      name: "Flight",
      avgSpeed: 700,
      baseSafety: 9.8, baseComfort: 8.5, baseReliability: 8.5, baseSustainability: 1.5,
      costPerKmINR: 6, costBaseINR: 2500,
      carbonGramsPerKm: 250,
      isLandOnly: false
    }
  };

  // Base weight profiles for user personas
  const PERSONAS = {
    student: {
      name: "Student",
      description: "Optimized for budget travel and environmental impact.",
      weights: { safety: 0.15, cost: 0.50, time: 0.10, reliability: 0.10, comfort: 0.05, sustainability: 0.10 }
    },
    woman: {
      name: "Woman Commuter",
      description: "Optimized for maximum safety and secure reliability.",
      weights: { safety: 0.50, cost: 0.10, time: 0.15, reliability: 0.15, comfort: 0.05, sustainability: 0.05 }
    },
    worker: {
      name: "Office Worker",
      description: "Optimized for reliability and time-efficiency.",
      weights: { safety: 0.10, cost: 0.10, time: 0.30, reliability: 0.35, comfort: 0.10, sustainability: 0.05 }
    },
    tourist: {
      name: "Tourist",
      description: "Optimized for exploration, comfort, and convenience.",
      weights: { safety: 0.15, cost: 0.10, time: 0.15, reliability: 0.15, comfort: 0.35, sustainability: 0.10 }
    },
    senior: {
      name: "Senior Citizen",
      description: "Optimized for maximum comfort, support, and low strain.",
      weights: { safety: 0.25, cost: 0.05, time: 0.05, reliability: 0.15, comfort: 0.45, sustainability: 0.05 }
    }
  };

  // Generate dynamic options
  function generateOptions(distanceKm, sourceWeather, destWeather, selectedPersona, loc1, loc2) {
    const journeyClass = classifyJourney(distanceKm, loc1, loc2);
    const options = [];

    // Check land connections
    const landConnection = isLandConnectionPossible(loc1, loc2);

    // Eligible modes based on classification
    let eligibleModes = [];
    if (journeyClass.type === 'Local') {
      eligibleModes = ['metro', 'bus', 'auto', 'cab', 'bike'];
    } else if (journeyClass.type === 'Regional') {
      eligibleModes = ['bus', 'train', 'cab'];
    } else if (journeyClass.type === 'Intercity') {
      eligibleModes = ['train', 'flight'];
    } else if (journeyClass.type === 'Long Distance') {
      eligibleModes = ['train', 'flight'];
    } else if (journeyClass.type === 'International') {
      // For international, show flights and hybrid modes (Flight + Cab, Flight + Metro)
      eligibleModes = ['flight', 'flight_metro', 'flight_cab'];
    }

    // Filter impossible transport options
    if (landConnection === false) {
      // Must fly if there's no landmass connection!
      eligibleModes = eligibleModes.filter(m => m === 'flight' || m === 'flight_metro' || m === 'flight_cab');
    } else if (landConnection === 'rail_only') {
      // Only flight and train are permitted (e.g. UK to France)
      eligibleModes = eligibleModes.filter(m => m === 'flight' || m === 'train');
    }

    // Build the routes
    eligibleModes.forEach(modeKey => {
      let route = null;
      if (modeKey === 'flight_metro') {
        route = buildHybridRoute('Flight + Metro', ['flight', 'metro'], distanceKm, sourceWeather, destWeather, loc1, loc2);
      } else if (modeKey === 'flight_cab') {
        route = buildHybridRoute('Flight + Cab', ['flight', 'cab'], distanceKm, sourceWeather, destWeather, loc1, loc2);
      } else {
        route = buildSingleModeRoute(modeKey, distanceKm, sourceWeather, destWeather, loc1, loc2);
      }
      
      if (route) {
        // Apply Commute Score
        calculateCommuteScore(route, selectedPersona);
        options.push(route);
      }
    });

    // Sort options by score descending
    options.sort((a, b) => b.commuteScore - a.commuteScore);

    return {
      journeyClass,
      distanceKm,
      options
    };
  }

  // Build a single transport mode route
  function buildSingleModeRoute(modeKey, distanceKm, sourceWeather, destWeather, loc1, loc2) {
    const config = TRANSIT_MODES[modeKey];
    if (!config) return null;

    // 1. Calculate travel time (with realistic boarding/traffic overheads)
    let overheadMin = 0;
    if (modeKey === 'flight') overheadMin = 180; // airport buffer
    else if (modeKey === 'train') overheadMin = 30; // train station buffer
    else if (modeKey === 'bus') overheadMin = 10;
    else if (modeKey === 'cab' || modeKey === 'auto') overheadMin = 5; // waiting for ride

    let baseDurationMin = (distanceKm / config.avgSpeed) * 60;
    let durationMin = baseDurationMin + overheadMin;

    // 2. Weather adjustments to speed/reliability/safety
    let safety = config.baseSafety;
    let comfort = config.baseComfort;
    let reliability = config.baseReliability;

    const weatherRisk = sourceWeather.isHeavyRain || destWeather.isHeavyRain;
    const rainLevel = Math.max(sourceWeather.rain || 0, destWeather.rain || 0);
    const windSpeed = Math.max(sourceWeather.windSpeed || 0, destWeather.windSpeed || 0);

    if (rainLevel > 1 || windSpeed > 25) {
      if (modeKey === 'bike') {
        safety -= 4.0; // very dangerous in rain
        comfort -= 2.0;
        reliability -= 1.5;
      } else if (modeKey === 'cab' || modeKey === 'auto' || modeKey === 'bus') {
        safety -= 1.0;
        reliability -= 2.0; // traffic jams
        durationMin *= 1.25; // 25% speed slowdown
      } else if (modeKey === 'metro') {
        reliability += 0.2; // Metro runs on rails/underground, remains highly reliable
        comfort -= 0.5; // overcrowded due to rain
      } else if (modeKey === 'flight') {
        reliability -= 1.5; // potential weather delays
        comfort -= 1.0; // turbulence
      } else if (modeKey === 'train') {
        reliability -= 0.5;
      }
    }

    // Ensure metrics stay in 0-10 bounds
    safety = Math.max(1, Math.min(10, safety));
    comfort = Math.max(1, Math.min(10, comfort));
    reliability = Math.max(1, Math.min(10, reliability));

    // 3. Dynamic Cost Calculator (scales based on country)
    const isIndia = (loc1.countryCode === 'IN' || loc2.countryCode === 'IN');
    let costBase = config.costBaseINR;
    let costPerKm = config.costPerKmINR;

    // If both source/destination are outside India and neither is India, calculate in USD equivalent
    let finalCost = costBase + (costPerKm * distanceKm);
    let currencySymbol = '₹';

    if (!isIndia) {
      // Convert standard INR pricing to USD equivalents
      // ₹83 = $1 approx.
      finalCost = finalCost / 83;
      currencySymbol = '$';
      // format to sensible amount
      if (finalCost < 1) finalCost = 1.5;
      finalCost = Math.round(finalCost * 2) / 2; // round to nearest 0.5
    } else {
      finalCost = Math.round(finalCost);
    }

    // 4. Sustainability & Carbon footprint
    const carbonImpact = config.carbonGramsPerKm * distanceKm; // grams of CO2

    return {
      mode: config.name,
      modeKey: modeKey,
      distanceKm: Math.round(distanceKm * 10) / 10,
      durationMin: Math.round(durationMin),
      cost: finalCost,
      currencySymbol: currencySymbol,
      carbonGrams: Math.round(carbonImpact),
      metrics: {
        safety: Math.round(safety * 10) / 10,
        comfort: Math.round(comfort * 10) / 10,
        reliability: Math.round(reliability * 10) / 10,
        sustainability: config.baseSustainability,
        costMetric: 10 - Math.min(10, (finalCost / (isIndia ? 2000 : 25)) * 10) // 10 is cheap, 0 is expensive
      }
    };
  }

  // Build a multi-modal route (e.g. Flight + Metro for international)
  function buildHybridRoute(name, modes, distanceKm, sourceWeather, destWeather, loc1, loc2) {
    const routeParts = modes.map(m => buildSingleModeRoute(m, distanceKm, sourceWeather, destWeather, loc1, loc2)).filter(Boolean);
    if (routeParts.length === 0) return null;

    // For hybrid (like Flight + Cab), the primary is Flight (e.g. 90% of distance), secondary is Cab (last mile, say 5km)
    const mainPart = routeParts[0]; // Flight
    const lastMilePart = routeParts[1]; // Cab/Metro

    const totalDistance = distanceKm;
    const finalCurrency = mainPart.currencySymbol;

    // Flight duration plus local transfer duration
    const localTransferMin = lastMilePart.modeKey === 'metro' ? 40 : 50;
    const totalDuration = mainPart.durationMin + localTransferMin;

    // Calculate local transfer cost dynamically for 5km using last-mile mode's cost parameters
    const isIndia = (loc1.countryCode === 'IN' || loc2.countryCode === 'IN');
    const lastMileConfig = TRANSIT_MODES[lastMilePart.modeKey];
    let localTransferCost = lastMileConfig.costBaseINR + (lastMileConfig.costPerKmINR * 5); // 5km transfer
    
    if (!isIndia) {
      // Convert to USD if needed (₹83 = $1 approx)
      localTransferCost = localTransferCost / 83;
      if (localTransferCost < 1) localTransferCost = 1.5;
      localTransferCost = Math.round(localTransferCost * 2) / 2; // round to nearest 0.5
    } else {
      localTransferCost = Math.round(localTransferCost);
    }
    
    const totalCost = Math.round(mainPart.cost + localTransferCost);

    // Carbon
    const totalCarbon = mainPart.carbonGrams + (lastMilePart.carbonGrams * 0.05); // Cab for only a short leg

    // Metrics are weighted averages
    const safety = (mainPart.metrics.safety * 0.8) + (lastMilePart.metrics.safety * 0.2);
    const comfort = (mainPart.metrics.comfort * 0.7) + (lastMilePart.metrics.comfort * 0.3);
    const reliability = (mainPart.metrics.reliability * 0.8) + (lastMilePart.metrics.reliability * 0.2);
    const sustainability = (mainPart.metrics.sustainability * 0.9) + (lastMilePart.metrics.sustainability * 0.1);

    return {
      mode: name,
      modeKey: `hybrid_${modes.join('_')}`,
      distanceKm: Math.round(totalDistance * 10) / 10,
      durationMin: totalDuration,
      cost: totalCost,
      currencySymbol: finalCurrency,
      carbonGrams: Math.round(totalCarbon),
      metrics: {
        safety: Math.round(safety * 10) / 10,
        comfort: Math.round(comfort * 10) / 10,
        reliability: Math.round(reliability * 10) / 10,
        sustainability: Math.round(sustainability * 10) / 10,
        costMetric: 10 - Math.min(10, (totalCost / (isIndia ? 2000 : 25)) * 10) // Align with single-mode cost scaling
      }
    };
  }

  // Calculate Commute Score (Dynamic scoring based on persona)
  function calculateCommuteScore(route, personaKey) {
    const profile = PERSONAS[personaKey] || PERSONAS.student;
    const w = profile.weights;
    const m = route.metrics;

    // Convert travel duration into a score out of 10 (shorter duration = higher score)
    // E.g. < 30m = 10, 12h = 1, scaling logarithmically or linearly
    let timeMetric = 10;
    if (route.durationMin > 30) {
      // 30 mins to 1440 mins (24 hours)
      timeMetric = 10 - Math.min(9, Math.log10(route.durationMin / 30) * 5);
    }

    const safetyScore = m.safety;
    const costScore = m.costMetric;
    const reliabilityScore = m.reliability;
    const comfortScore = m.comfort;
    const sustainabilityScore = m.sustainability;

    // Weighted addition
    const rawScore = 
      (safetyScore * w.safety) +
      (costScore * w.cost) +
      (timeMetric * w.time) +
      (reliabilityScore * w.reliability) +
      (comfortScore * w.comfort) +
      (sustainabilityScore * w.sustainability);

    // Scale from 1-10 to 0-100
    route.commuteScore = Math.max(0, Math.min(100, Math.round(rawScore * 10)));
    route.calculatedMetrics = {
      timeScore: Math.round(timeMetric * 10) / 10
    };
  }

  return {
    calculateHaversine,
    classifyJourney,
    generateOptions,
    PERSONAS,
    TRANSIT_MODES
  };
})();
