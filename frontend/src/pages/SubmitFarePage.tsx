import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/services/api';
import { Route } from '@/types';
import { ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';

// Mock routes - in production, fetch from backend
const DEMO_ROUTES: Route[] = [
  {
    id: 'route-1',
    originName: 'Varanasi Cantt Station',
    originLat: 25.3284,
    originLon: 82.974,
    destinationName: 'Lanka (BHU)',
    destinationLat: 25.2677,
    destinationLon: 82.9995,
    distanceKm: 7.2,
  },
  {
    id: 'route-2',
    originName: 'Varanasi Cantt Station',
    originLat: 25.3284,
    originLon: 82.974,
    destinationName: 'Godaulia Chauraha',
    destinationLat: 25.3106,
    destinationLon: 83.0062,
    distanceKm: 3.2,
  },
  {
    id: 'route-3',
    originName: 'Varanasi Cantt Station',
    originLat: 25.3284,
    originLon: 82.974,
    destinationName: 'Assi Ghat Terminal',
    destinationLat: 25.2889,
    destinationLon: 83.0083,
    distanceKm: 5.8,
  },
];

export function SubmitFarePage() {
  const navigate = useNavigate();
  const [selectedRoute, setSelectedRoute] = useState('');
  const [vehicleType, setVehicleType] = useState('auto');
  const [fare, setFare] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedRoute) {
      setError('Please select a route');
      return;
    }

    if (!fare || parseFloat(fare) <= 0) {
      setError('Please enter a valid fare amount');
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.submitFare(
        selectedRoute,
        vehicleType,
        parseFloat(fare),
        notes || undefined
      );

      if (response.error) {
        setError(response.error);
      } else {
        setSuccess('Fare submitted successfully!');
        setSelectedRoute('');
        setVehicleType('auto');
        setFare('');
        setNotes('');

        setTimeout(() => {
          navigate('/submissions');
        }, 2000);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit fare');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        <h1 className="text-3xl font-bold mb-6">Submit Fare</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex gap-2">
            <AlertCircle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-green-500/10 border border-green-500/50 rounded-lg flex gap-2">
            <CheckCircle size={20} className="text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-green-400">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="card">
          {/* Route Selection */}
          <div className="mb-6">
            <label className="label">Select Route</label>
            <div className="space-y-2">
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
                    onChange={(e) => setSelectedRoute(e.target.value)}
                    className="w-4 h-4"
                  />
                  <div>
                    <p className="font-semibold">{route.destinationName}</p>
                    <p className="text-sm text-gray-400">{route.distanceKm} km</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Vehicle Type */}
          <div className="mb-6">
            <label className="label">Vehicle Type</label>
            <div className="grid grid-cols-3 gap-2">
              {['auto', 'e-rickshaw', 'tempo'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVehicleType(type)}
                  className={`py-2 px-4 rounded-lg font-semibold capitalize transition ${
                    vehicleType === type
                      ? 'bg-brand text-white'
                      : 'bg-surface border border-gray-700 text-gray-300 hover:border-brand'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Fare Amount */}
          <div className="mb-6">
            <label className="label">Fare Amount (₹)</label>
            <input
              type="number"
              value={fare}
              onChange={(e) => setFare(e.target.value)}
              placeholder="Enter fare amount"
              step="0.50"
              min="1"
              max="500"
              className="input-field"
              required
            />
            <p className="text-gray-400 text-sm mt-2">Valid range: ₹1 - ₹500</p>
          </div>

          {/* Notes */}
          <div className="mb-6">
            <label className="label">Additional Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any details about the journey..."
              className="input-field resize-none h-24"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Fare'}
          </button>
        </form>
      </div>
    </div>
  );
}
