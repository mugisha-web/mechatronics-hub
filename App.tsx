
import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, CheckCircle, ArrowRight, AlertTriangle, Chrome, Clock, Settings } from 'lucide-react';
import { UserProfile, UserRole, UserStatus } from './types';
import { auth, db } from './services/firebase';
import { hubService } from './services/hubService';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';

type ViewState = 'landing' | 'login' | 'register' | 'pending' | 'app';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('landing');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = auth.onAuthStateChanged(async (user) => {
      if (user) {
        // Set up real-time listener for the user's profile
        unsubProfile = db.collection('users').doc(user.uid).onSnapshot((doc) => {
          if (doc.exists) {
            const profile = doc.data() as UserProfile;
            const updatedProfile = { ...profile, emailVerified: user.emailVerified };
            setCurrentUser(updatedProfile);
            
            // Check status for view switching
            if (updatedProfile.status === UserStatus.ACTIVE && updatedProfile.approved) {
              setView('app');
            } else {
              setView('pending');
            }
          } else {
            // Handle edge case where profile might not exist yet
            if (view !== 'register') {
               setError("User profile not initialized in cluster.");
            }
          }
          setLoading(false);
        }, (err) => {
          console.error("Profile sync error:", err);
          setError("Access denied by Hub security protocols.");
          setLoading(false);
        });
      } else {
        if (unsubProfile) unsubProfile();
        setCurrentUser(null);
        if (view !== 'login' && view !== 'register') setView('landing');
        setLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, [view]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setError(null);
    try {
      const emailInput = (e.target as any).email.value;
      const passInput = (e.target as any).password.value;
      await hubService.login(emailInput, passInput);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setError(null);
    try {
      const nameInput = (e.target as any).fullName.value;
      const emailInput = (e.target as any).email.value;
      const passInput = (e.target as any).password.value;
      await hubService.register(nameInput, emailInput, passInput);
      // view logic is handled by onSnapshot
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setError(null);
    try {
      await hubService.googleSignIn();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="flex flex-col items-center space-y-6">
        <Settings className="w-16 h-16 text-blue-500 animate-spin opacity-50" />
        <div className="text-center">
          <p className="text-blue-400 font-bold tracking-[0.4em] text-xs uppercase animate-pulse">Syncing Hub Nodes...</p>
        </div>
      </div>
    </div>
  );

  if (view === 'landing') return <LandingPage onLogin={() => setView('login')} onRegister={() => setView('register')} />;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-500/30">
      <div className="fixed inset-0 pointer-events-none">
         <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]"></div>
         <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px]"></div>
      </div>

      {(view === 'login' || view === 'register') && (
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="max-w-md w-full glass p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden">
            <header className="mb-10 text-center relative z-10">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl mx-auto mb-6 flex items-center justify-center rotate-3 shadow-xl">
                 <Lock className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-3xl font-bold font-heading mb-2">
                {view === 'login' ? 'System Access' : 'Create Credentials'}
              </h2>
              <p className="text-slate-400">Initialize your mechatronics profile</p>
            </header>

            {error && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center space-x-3 text-red-400 text-sm">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={view === 'login' ? handleLogin : handleRegister} className="space-y-6 text-left">
              {view === 'register' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Identity</label>
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input name="fullName" type="text" required placeholder="e.g. MUGISHA Emmy" className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all" />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Email Port</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                  <input name="email" type="email" required placeholder="engineer@mechatronics.com" className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Secure Key</label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                  <input name="password" type="password" required placeholder="••••••••" className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all" />
                </div>
              </div>

              <button type="submit" disabled={authLoading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 py-4 rounded-2xl font-bold text-white shadow-lg transition-all flex items-center justify-center group">
                {authLoading ? 'Initializing...' : (view === 'login' ? 'Authorize Login' : 'Begin Registration')}
                {!authLoading && <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />}
              </button>
            </form>

            <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
               <button onClick={handleGoogleSignIn} disabled={authLoading} className="w-full py-4 glass rounded-2xl flex items-center justify-center space-x-3 hover:bg-white/5 transition-all text-sm font-medium">
                 <Chrome className="w-5 h-5 text-blue-400" />
                 <span>Continue with Google Sign-In</span>
               </button>
               <p className="text-center text-slate-500 text-sm mt-6">
                 {view === 'login' ? "New operative?" : "Already active?"} 
                 <button onClick={() => setView(view === 'login' ? 'register' : 'login')} className="ml-2 text-blue-400 font-bold hover:underline">
                    {view === 'login' ? 'Register Account' : 'Login instead'}
                 </button>
               </p>
            </div>
          </div>
        </div>
      )}

      {view === 'pending' && currentUser && (
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="max-w-xl w-full glass p-12 rounded-[2.5rem] text-center border-2 border-blue-500/10">
            <div className="relative inline-block mb-10">
              <div className="w-24 h-24 bg-blue-500/10 rounded-full flex items-center justify-center">
                 <Clock className="w-12 h-12 text-blue-500 animate-pulse" />
              </div>
            </div>
            <h2 className="text-4xl font-bold font-heading mb-4">Pending Authorization</h2>
            <p className="text-slate-400 text-lg mb-8 leading-relaxed">
              Welcome, <span className="text-white font-bold">{currentUser.fullName}</span>. Your profile is synced. An administrator must now authorize your access to the mechatronics terminal.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-10">
               <div className={`p-5 rounded-[1.5rem] border transition-all ${currentUser.emailVerified ? 'bg-green-500/10 border-green-500/20' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center space-x-3 mb-3">
                    <CheckCircle className={`w-5 h-5 ${currentUser.emailVerified ? 'text-green-400' : 'text-slate-700'}`} />
                    <span className="font-bold text-xs uppercase tracking-widest text-slate-200">Email Sync</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium tracking-tight leading-relaxed">{currentUser.emailVerified ? 'Verification protocol successful.' : 'Protocol pending. Please check your secure email port for a link.'}</p>
               </div>
               <div className={`p-5 rounded-[1.5rem] border transition-all ${currentUser.approved ? 'bg-green-500/10 border-green-500/20' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center space-x-3 mb-3">
                    <CheckCircle className={`w-5 h-5 ${currentUser.approved ? 'text-green-400' : 'text-slate-700'}`} />
                    <span className="font-bold text-xs uppercase tracking-widest text-slate-200">Admin Approval</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium tracking-tight leading-relaxed">Awaiting manual clearance from a Hub Administrator.</p>
               </div>
            </div>
            <button onClick={() => hubService.logout()} className="px-10 py-3.5 bg-white/5 hover:bg-red-500/10 text-slate-400 hover:text-red-400 rounded-xl font-bold text-xs uppercase tracking-[0.2em] transition-all border border-white/5">
              Disconnect Terminal
            </button>
          </div>
        </div>
      )}

      {view === 'app' && currentUser && (
        <div className="flex-1 overflow-hidden">
          <Dashboard 
            user={currentUser} 
          />
        </div>
      )}
    </div>
  );
};

export default App;
