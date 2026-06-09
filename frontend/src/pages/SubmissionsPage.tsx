import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/services/api';
import { FareSubmission } from '@/types';
import { ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';

export function SubmissionsPage() {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<FareSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSubmissions();
  }, []);

  async function loadSubmissions() {
    try {
      const response = await apiClient.getUserSubmissions();
      if (response.error) {
        setError(response.error);
      } else {
        setSubmissions((response.submissions as FareSubmission[]) || []);
      }
    } catch (err: any) {
      setError('Failed to load submissions');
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

        <h1 className="text-3xl font-bold mb-6">My Submissions</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex gap-2">
            <AlertCircle size={20} className="text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {loading ? (
          <p className="text-gray-400">Loading...</p>
        ) : submissions.length === 0 ? (
          <div className="card text-center p-8">
            <p className="text-gray-400">No submissions yet. Start by submitting a fare!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((submission) => (
              <div key={submission.id} className="card">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {submission.originName} → {submission.destinationName}
                    </h3>
                    <p className="text-gray-400 text-sm">
                      {new Date(submission.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  {submission.isFlagged ? (
                    <div className="flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/50 px-3 py-1 rounded">
                      <AlertCircle size={16} className="text-yellow-500" />
                      <span className="text-yellow-400 text-sm">Flagged</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/50 px-3 py-1 rounded">
                      <CheckCircle size={16} className="text-green-500" />
                      <span className="text-green-400 text-sm">Confirmed</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Vehicle Type</p>
                    <p className="text-lg font-semibold capitalize">{submission.vehicleType}</p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Fare Amount</p>
                    <p className="text-lg font-semibold text-green-400">₹{submission.amountInr.toFixed(2)}</p>
                  </div>
                  {submission.flagReason && (
                    <div>
                      <p className="text-gray-400 text-sm">Flag Reason</p>
                      <p className="text-sm text-yellow-400">{submission.flagReason}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
