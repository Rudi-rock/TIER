# JourneyMind AI — Mobility Intelligence Platform

> **"We don't optimize destinations. We optimize people."**

JourneyMind AI is an advanced, client-side mobility intelligence platform designed to calibrate and engineer optimal transit vectors for any journey on Earth. Rather than serving as a standard point-to-point route planner, it acts as a cognitive mobility engine, aligning real-world meteorological data, geographic constraints, international barriers, and user-profile priorities.

---

## 🚀 Key Architectural Pillars

### 1. Geography & Validation Engine
- **Spatial Resolution**: Integrates the public, free-tier **OpenStreetMap Nominatim API** to resolve locations globally.
- **Disambiguation UI**: Implements spatial validation loops. If search queries match multiple regions (e.g. *Dubai, UAE* vs. *Dubai, USA*), the interface prompts the user for clarification, preventing silent routing failures.
- **Distance Resolution**: Fallbacks onto high-fidelity geodesical calculations (Haversine formula) and integrates **OpenRouteService API** (when an ORS key is configured) for exact driving path mapping.

### 2. Journey Classification & Transport Engines
- **Dynamic Routing Eligibility**: Calibrates routes based on distance and geo-political thresholds:
  - `Local` (0-50 km): Metro, Bus, Auto Rickshaw, Cab, E-Bike.
  - `Regional` (50-500 km): Bus, Express Train, Cab.
  - `Intercity` (500-1500 km): Express Train, Flight.
  - `Long Distance` (1500-3000 km): Flight, Express Train.
  - `International` (Cross-border transit): Flight, Hybrid (Flight + Metro, Flight + Cab).
- **Physical Barrier Prevention**: Checks island locations (e.g. Japan, Sri Lanka, UK) and landmass groupings. Prevents impossible recommendations (e.g., suggesting a Cab from Tokyo to Singapore, or London to New York) and isolates flight/ferry combinations.

### 3. Meteorological Calibration Engine
- **Open-Meteo Integration**: Fetches real-time wind speed, temperature, and precipitation data for the source and destination.
- **Dynamic Metric Scaling**:
  - *Rain (>1mm/h) / Storms*: Degrades Bike safety (-40%), Cab/Bus reliability (-20%), and slows road travel speeds. Simultaneously boosts Metro/Rail preference weights.
  - *High Winds (>30km/h)*: Marks open highway and two-wheeler travel as high-risk.

### 4. Persona Priority & Commute Score Engines
- **Multivariable Evaluation**: Scores transit options across six distinct vectors: *Safety*, *Comfort*, *Reliability*, *Sustainability*, *Speed*, and *Cost*.
- **Persona Weights**:
  - **Student**: Cost Priority (50% weight).
  - **Woman Commuter**: Safety Priority (50% weight).
  - **Office Worker**: Reliability (35% weight) and Speed (30% weight).
  - **Tourist**: Comfort & Exploration (35% weight).
  - **Senior Citizen**: Comfort & low physical strain (45% weight).
- **Instant Recalibration**: Toggling personas instantly re-sorts and updates scores client-side without refetching API data, offering immediate feedback.

### 5. Generative AI Engine & Floating Assistant
- **Gemini 2.5 Flash Integration**: Powers cognitive reasoning on why specific routes are selected, providing custom paragraphs summarizing weather, persona weights, and transit performance.
- **Floating Chat Assistant**: Interactive window answers custom prompts (e.g., *"What if it rains?"*, *"How is safety calculated?"*).
- **Simulated Fallback**: Standardizes a high-fidelity local rules simulator when no API key is configured.

---

## 🛠️ API & Service Summary

All integrations are built using **free, public API services**:
1. **OpenStreetMap Nominatim**: Geocoding, location autocomplete, and boundaries.
2. **Open-Meteo API**: Live weather variables (rain, wind, temperature) per coordinate.
3. **OpenRouteService (ORS) API**: Road network routing and mapping vectors (Optional).
4. **Google Gemini API**: Cognitive route analysis and agent chat responses (Optional).

---

## 📂 Project Structure

```text
/
├── index.html          # HTML5 semantic structure, SVG assets, and modal wrappers
├── style.css           # Custom glassmorphic dark design sheets & Leaflet integrations
├── script.js           # Core state controller, event handlers, and coordinate mappings
├── api.js              # External fetch managers (OSM, Open-Meteo, ORS, Gemini)
├── engine.js           # Scoring algorithms, distance mathematics, and persona matrices
├── README.md           # General overview and technical specifications
└── DEPLOYMENT.md       # Target deployment instructions
```

---

## 💻 Local Setup & Execution

Since the project uses vanilla HTML, CSS, and JS, there are no build steps:

1. **Clone/Download the repository** to your local drive.
2. **Double-click `index.html`** to run immediately via the `file://` protocol, or serve it using a local dev server:
   ```bash
   # Using python
   python -m http.server 8000
   
   # Using Node (npx)
   npx serve .
   ```
3. Open your browser and navigate to `http://localhost:8000`.
4. Click the **Keys** button in the top bar to input your Gemini or OpenRouteService API keys for real-time generative capabilities.
