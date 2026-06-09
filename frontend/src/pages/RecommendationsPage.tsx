import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/services/api';
import { Recommendation } from '@/types';
import { ArrowLeft, AlertCircle, TrendingUp, AlertTriangle } from 'lucide-react';

const DEMO_ROUTES = [
  { id: 'route-1', name: 'Varanasi Cantt → Lanka (BHU)', vehicles: ['auto', 'e-rickshaw', 'tempo'] },
  { id: 'route-2', name: 'Varanasi Cantt → Godaulia Chauraha', vehicles: ['auto', 'e-rickshaw'] },
  { id: 'route-3', name: 'Varanasi Cantt → Assi Ghat Terminal', vehicles: ['auto', 'tempo'] },
];

export function RecommendationsPage() {
  const navigate = useNavigate();
  const [selectedRoute, setSelectedRoute] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('auto');
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [personalizedRecs, setPersonalizedRecs] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPersonalized, setShowPersonalized] = useState(false);

  useEffect(() => {
    if (showPersonalized) {
      loadPersonalizedRecs();
    }
  }, [showPersonalized]);

  async function loadRecommendation() {
    if (!selectedRoute) return;

    setLoading(true);
    setError('');
    try {
      const response = await apiClient.getRecommendation(selectedRoute, selectedVehicle);
      if (response.error) {
        setError(response.error);
      } else {
        setRecommendation(response as Recommendation);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load recommendation');
    } finally {
      setLoading(false);
    }
  }

  async function loadPersonalizedRecs() {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.getPersonalizedRecommendations();
      if (response.error) {
        setError(response.error);
      } else {
        setPersonalizedRecs((response.recommendations as Recommendation[]) || []);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  }

  const availableVehicles = DEMO_ROUTES.find((r) => r.id === selectedRoute)?.vehicles || [];

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Fare Recommendations</h1>
          <button
            onClick={() => {
              setShowPersonalized(!showPersonalized);
              setRecommendation(null);
            }}
            className="btn-secondary py-2 px-4 w-auto"
          >
            {showPersonalized ? 'Browse Routes' : 'My Routes'}
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex gap-2">
            <AlertCircle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Browse Routes Mode */}
        {!showPersonalized && (
          <div className="card mb-6">
            <label className="label">Select Route</label>
            <div className="space-y-2 mb-4">
              {DEMO_ROUTES.map((route) => (
                <label
                  key={route.id}
                  className="flex items-center gap-3 p-3 border border-gray-700 rounded-lg cursor-pointer hover:border-brand transition"
                >
                  <input
                    type="radio"
                    name="route"
                    value={route.id}
                    checked={selectedRoute === route.id}
                    onChange={(e) => {
                      setSelectedRoute(e.target.value);
                      setSelectedVehicle('auto');
                      setRecommendation(null);
                    }}
                    className="w-4 h-4"
                  />
                  <p className="font-semibold">{route.name}</p>
                </label>
              ))}
            </div>

            {selectedRoute && availableVehicles.length > 0 && (
              <div className="mb-4">
                <label className="label">Vehicle Type</label>
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {availableVehicles.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setSelectedVehicle(type);
                        setRecommendation(null);
                      }}
                      className={`py-2 px-4 rounded-lg font-semibold capitalize transition ${
                        selectedVehicle === type
                          ? 'bg-brand text-white'
                          : 'bg-surface border border-gray-700 text-gray-300 hover:border-brand'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={loadRecommendation}
              disabled={!selectedRoute || loading}
              className="btn-primary disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Get Recommendation'}
            </button>
          </div>
        )}

        {/* Personalized Recommendations */}
        {showPersonalized && personalizedRecs.length > 0 && (
          <div className="space-y-4">
            {personalizedRecs.map((rec) => (
              <RecommendationCard key={rec.routeId + rec.vehicleType} recommendation={rec} />
            ))}
          </div>
        )}

        {/* Single Recommendation */}
        {recommendation && !showPersonalized && (
          <RecommendationCard recommendation={recommendation} />
        )}

        {personalizedRecs.length === 0 && showPersonalized && !loading && (
          <div className="card text-center p-8">
            <p className="text-gray-400">No recommendations yet. Submit some fares first!</p>
          </div>
        )}
      </div>
    </div>
  );
}

function RecommendationCard({ recommendation }: { recommendation: Recommendation }) {
  if (!recommendation.recommendation) {
    return (
      <div className="card p-6 border-yellow-500/50 bg-yellow-500/5">
        <div className="flex items-start gap-3">
          <AlertTriangle size={24} className="text-yellow-500 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-lg mb-1">Insufficient Data</h3>
            <p className="text-gray-400">No recommendations available for this route yet.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-xl font-bold">
            {recommendation.originName || recommendation.routeId}
          </h3>
          <p className="text-gray-400 capitalize">
            {recommendation.destinationName} • {recommendation.vehicleType}
          </p>
        </div>
        <div className="flex items-center gap-2 bg-brand/20 px-3 py-1 rounded">
          <TrendingUp size={16} className="text-brand" />
          <span className="text-brand font-semibold">{Math.round(recommendation.recommendation.confidence * 100)}%</span>
        </div>
      </div>

      {recommendation.warning && (
        <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/50 rounded-lg flex gap-2">
          <AlertTriangle size={16} className="text-yellow-500 flex-shrink-0 mt-0.5" />
          <p className="text-yellow-400 text-sm">{recommendation.warning}</p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <p className="text-gray-400 text-sm">Expected Fare</p>
          <p className="text-2xl font-semibold text-green-400">
            ₹{recommendation.recommendation.expectedFare.toFixed(2)}
          </p>
        </div>

        <div>
          <p className="text-gray-400 text-sm">Fair Range</p>
          <p className="text-sm font-semibold">
            ₹{recommendation.recommendation.fairRange.min.toFixed(2)} - ₹
            {recommendation.recommendation.fairRange.max.toFixed(2)}
          </p>
        </div>

        <div>
          <p className="text-gray-400 text-sm">Overcharge Threshold</p>
          <p className="text-xl font-semibold text-red-400">
            ₹{recommendation.recommendation.overchargeThreshold.toFixed(2)}
          </p>
        </div>

        <div>
          <p className="text-gray-400 text-sm">Based on Samples</p>
          <p className="text-2xl font-semibold">{recommendation.recommendation.basedOnSamples}</p>
        </div>
      </div>
    </div>
  );
}
