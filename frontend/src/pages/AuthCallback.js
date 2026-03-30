import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Cube } from '@phosphor-icons/react';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { updateUser } = useAuth();
  const hasProcessed = useRef(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Prevent double processing in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processOAuth = async () => {
      const code = searchParams.get('code');
      
      if (!code) {
        setError('No authorization code received');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }

      try {
        const redirectUri = `${window.location.origin}/auth/callback`;
        const { data } = await axios.post(
          `${API}/api/auth/discord/callback`,
          { code, redirect_uri: redirectUri },
          { withCredentials: true }
        );
        
        updateUser(data);
        
        // Navigate to dashboard
        navigate('/dashboard', { state: { user: data }, replace: true });
      } catch (error) {
        console.error('OAuth error:', error);
        setError(error.response?.data?.detail || 'Authentication failed');
        setTimeout(() => navigate('/login'), 2000);
      }
    };

    processOAuth();
  }, [navigate, updateUser, searchParams]);

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 bg-violet-600 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
          <Cube size={28} weight="duotone" className="text-white" />
        </div>
        {error ? (
          <div>
            <p className="text-rose-400 mb-2">{error}</p>
            <p className="text-zinc-500">Redirecting to login...</p>
          </div>
        ) : (
          <p className="text-zinc-400">Signing you in with Discord...</p>
        )}
      </div>
    </div>
  );
}
