import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import AuthScreen from './AuthScreen.jsx';
import { supabase } from './lib/supabase.js';

function CampusNexaRoot() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!supabase) return <AuthScreen configurationMissing />;
  if (loading) return <main className="auth-page"><p>Loading Campus Nexa…</p></main>;
  if (!session) return <AuthScreen supabase={supabase} />;

  return (
    <App
      session={session}
      onSignOut={() => supabase.auth.signOut()}
    />
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <CampusNexaRoot />
  </StrictMode>,
);
