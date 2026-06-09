import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/services/api';
import { RouteAnalytics } from '@/types';
import { ArrowLeft, AlertCircle, BarChart3 } from 'lucide-react';

const DEMO_ROUTES = [
  { id: 'route-1', name: 'Varanasi Cantt → Lanka (BHU)' },
  { id: 'route-2', name: 'Varanasi Cantt → Godaulia Chauraha' },
  { id: 'route-3', name: 'Varanasi Cantt → Assi Ghat Terminal' },
];

export function AnalyticsPage() {
  const navigate = useNavigate();
  const [selectedRoute, setSelectedRoute] = useState('');
  const [analytics, setAnalytics] = useState<RouteAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadAnalytics() {
    if (!selectedRoute) return;

    setLoading(true);
    setError('');
    try {
      const response = await apiClient.getRouteAnalytics(selectedRoute);
      if (response.error) {
        setError(response.error);
      } else {
        setAnalytics(response as RouteAnalytics);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }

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

        <h1 className="text-3xl font-bold mb-6">Route Analytics</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex gap-2">
            <AlertCircle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Route Selector */}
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
                    setAnalytics(null);
                  }}
                  className="w-4 h-4"
                />
                <p className="font-semibold">{route.name}</p>
              </label>
            ))}
          </div>
          <button
            onClick={loadAnalytics}
            disabled={!selectedRoute || loading}
            className="btn-primary disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'View Analytics'}
          </button>
        </div>

        {/* Analytics Display */}
        {analytics && (
          <div className="space-y-6">
            {/* Route Info */}
            <div className="card">
              <div className="flex items-center gap-3 mb-4">
                <BarChart3 size={24} className="text-brand" />
                <div>
                  <h2 className="text-2xl font-bold">{analytics.originName}</h2>
                  <p className="text-gray-400">→ {analytics.destinationName}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-400 text-sm">Distance</p>
                  <p className="text-2xl font-semibold">{analytics.distanceKm.toFixed(1)} km</p>
                </div>
              </div>
            </div>

            {/* Vehicle Breakdown */}
            {Object.entries(analytics.vehicleBreakdown).map(([vehicleType, data]) => (
              <div key={vehicleType} className="card">
                <h3 className="text-xl font-bold capitalize mb-4 text-brand">{vehicleType}</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Median Fare</p>
                    <p className="text-2xl font-semibold text-green-400">₹{data.medianFare.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Mean Fare</p>
                    <p className="text-2xl font-semibold">₹{data.meanFare.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Std Dev</p>
                    <p className="text-2xl font-semibold">₹{data.stdDev.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Min Fare</p>
                    <p className="text-xl font-semibold">₹{data.minFare.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Max Fare</p>
                    <p className="text-xl font-semibold">₹{data.maxFare.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Sample Size</p>
                    <p className="text-2xl font-semibold">{data.sampleSize}</p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <div className="flex items-center justify-between">
                    <p className="text-gray-400">Data Confidence</p>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand transition-all"
                          style={{ width: `${data.confidence * 100}%` }}
                        />
                      </div>
                      <p className="text-brand font-semibold">{Math.round(data.confidence * 100)}%</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
