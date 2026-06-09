import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '@/services/api';
import { User } from '@/types';
import { LogOut, Plus } from 'lucide-react';

export function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  function handleLogout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    navigate('/login');
  }

  if (loading) {
    return <div className="min-h-screen bg-dark flex items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-dark">
      <header className="border-b border-gray-700 bg-surface">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">TIER</h1>
            <p className="text-gray-400 text-sm">Welcome, {user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-500/10 border border-red-500/50 text-red-400 px-4 py-2 rounded-lg hover:bg-red-500/20 transition"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Submit Fare Card */}
          <div
            onClick={() => navigate('/submit-fare')}
            className="card cursor-pointer hover:border-brand transition p-8"
          >
            <div className="flex items-center gap-4">
              <div className="bg-brand/20 p-4 rounded-lg">
                <Plus size={32} className="text-brand" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Submit Fare</h2>
                <p className="text-gray-400">Report your transit fare</p>
              </div>
            </div>
          </div>

          {/* Analytics Card */}
          <div
            onClick={() => navigate('/analytics')}
            className="card cursor-pointer hover:border-brand transition p-8"
          >
            <div className="flex items-center gap-4">
              <div className="bg-brand/20 p-4 rounded-lg">
                <Plus size={32} className="text-brand" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Analytics</h2>
                <p className="text-gray-400">View fare data & trends</p>
              </div>
            </div>
          </div>

          {/* My Submissions Card */}
          <div
            onClick={() => navigate('/submissions')}
            className="card cursor-pointer hover:border-brand transition p-8"
          >
            <div className="flex items-center gap-4">
              <div className="bg-brand/20 p-4 rounded-lg">
                <Plus size={32} className="text-brand" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">My Submissions</h2>
                <p className="text-gray-400">View your fare history</p>
              </div>
            </div>
          </div>

          {/* Recommendations Card */}
          <div
            onClick={() => navigate('/recommendations')}
            className="card cursor-pointer hover:border-brand transition p-8"
          >
            <div className="flex items-center gap-4">
              <div className="bg-brand/20 p-4 rounded-lg">
                <Plus size={32} className="text-brand" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Recommendations</h2>
                <p className="text-gray-400">Smart fare guidance</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
