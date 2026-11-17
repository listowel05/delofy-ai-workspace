import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api, { baseURL } from '../api';
import { Code2, Loader2, Library } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const REGISTER_STATUSES = [
  "Creating account...",
  "Encrypting credentials...",
  "Provisioning workspace...",
  "Allocating resources...",
  "Finalizing setup..."
];

const Register: React.FC = () => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);
  const navigate = useNavigate();
  const { theme } = useTheme();

  // 1. Pre-Wake "Ninja" Ping (Wakes up Render immediately on page load)
  useEffect(() => {
    fetch(`${baseURL}/health`).catch(() => {});
  }, []);

  // 2. Rotating Message Engine (Cycles text every 3.5s while loading)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isLoading) {
      interval = setInterval(() => {
        setStatusIndex((prevIndex) => 
          prevIndex < REGISTER_STATUSES.length - 1 ? prevIndex + 1 : prevIndex
        );
      }, 3500); 
    } else {
      setStatusIndex(0); 
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  // If user is already logged in, or if we just bounced back from Google OAuth
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    
    if (urlToken) {
      localStorage.setItem('token', urlToken);
      window.location.href = '/workspace'; 
    } else if (localStorage.getItem('token')) {
      navigate('/workspace');
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    try {
      await api.post('/register', { 
        first_name: firstName, 
        last_name: lastName || null, 
        email, 
        password 
      });
      // After registration, log them in automatically or redirect to login
      navigate('/login');
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.detail) {
        setError(err.response.data.detail);
      } else {
        setError('An unexpected error occurred during registration.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setIsLoading(true); // Triggers the exact same rotating messages before redirect
    window.location.href = `${baseURL}/auth/google`;
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-primary)] transition-colors duration-300">
      
      {/* LEFT SIDE - AUTH FORM */}
      <div className="w-full lg:w-[45%] flex flex-col justify-center px-8 sm:px-16 md:px-24 xl:px-32 relative z-10 overflow-y-auto py-12">
        
        <div className="max-w-sm w-full mx-auto mt-8 lg:mt-0 fade-in">
          <h1 className="text-4xl font-serif text-[var(--text-primary)] mb-3 tracking-tight">Create account</h1>
          <p className="text-sm text-[var(--text-secondary)] mb-8">Join Delofy AI to unlock your autonomous workspace.</p>
          
          <div className="space-y-3 mb-6">
            <button 
              onClick={handleGoogleLogin} 
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-50 text-gray-900 border border-gray-200 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin text-gray-500" />
                  <span>{REGISTER_STATUSES[statusIndex]}</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Sign up with Google
                </>
              )}
            </button>
          </div>

          <div className="relative flex items-center py-4 mb-2">
            <div className="flex-grow border-t border-[var(--border-color)]"></div>
            <span className="flex-shrink-0 mx-4 text-xs text-[var(--text-secondary)] uppercase tracking-wider font-semibold">Or</span>
            <div className="flex-grow border-t border-[var(--border-color)]"></div>
          </div>

          {error && <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 text-red-600 dark:text-red-400 text-xs rounded-xl flex items-center gap-2 font-medium">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div>
                  <input 
                    type="text" 
                    value={firstName} 
                    onChange={(e) => setFirstName(e.target.value)} 
                    placeholder="First Name"
                    required 
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-[var(--text-secondary)]"
                  />
                </div>
                <div>
                  <input 
                    type="text" 
                    value={lastName} 
                    onChange={(e) => setLastName(e.target.value)} 
                    placeholder="Last (Optional)"
                    className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-[var(--text-secondary)]"
                  />
                </div>
            </div>
            <div>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="Email address"
                required 
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-[var(--text-secondary)]"
              />
            </div>
            <div>
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Secure Password"
                required 
                className="w-full bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-[var(--text-secondary)]"
              />
            </div>
            
            <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> 
                  <span>{REGISTER_STATUSES[statusIndex]}</span>
                </>
              ) : 'Create Account'}
            </button>
            <p className="text-[10px] text-[var(--text-secondary)] text-center px-4 pt-2">
                By continuing, you acknowledge Delofy's <a href="/learn-more#terms" target="_blank" rel="noopener noreferrer" className="hover:underline text-[var(--text-primary)]">Terms of Service</a> and <a href="/learn-more#privacy" target="_blank" rel="noopener noreferrer" className="hover:underline text-[var(--text-primary)]">Privacy Policy</a>.
            </p>
          </form>

          <p className="mt-8 text-center text-xs text-[var(--text-secondary)]">
            Already have an account? <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Log in</Link>
          </p>
        </div>
      </div>

      {/* RIGHT SIDE - VISUAL/HERO */}
      <div className="hidden lg:flex w-[55%] bg-[var(--bg-primary)] relative items-center justify-center p-6 border-l border-[var(--border-color)]">
         <div className="w-full h-full relative rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center bg-black">
             {/* THE VIDEO BACKGROUND */}
             <video 
                src="/techsyle.mp4" 
                autoPlay 
                loop 
                muted 
                playsInline 
                className="absolute inset-0 w-full h-full object-cover opacity-60"
             />
             
             {/* TEXT CONTENT OVERLAY */}
             <div className="relative z-10 max-w-lg p-12 fade-in flex flex-col items-center text-center">
                 <div className="mb-6 flex items-center justify-center bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-xl">
                     <img src={theme === 'dark' ? '/logo darkmode.png' : '/logo whitemode.png'} alt="Delofy AI" className="h-8 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<span class="font-serif tracking-wide text-2xl font-bold text-white">Delofy AI</span>'; }} />
                 </div>
                 <h2 className="text-4xl font-serif text-white mb-4 leading-tight drop-shadow-md">Build the future.</h2>
                 <p className="text-lg text-gray-200 leading-relaxed mb-8 drop-shadow">
                     Unlock an elite intelligence engine designed for complex codebases, document extraction, and rapid execution.
                 </p>
                 <div className="flex flex-col gap-3 w-full max-w-xs mx-auto">
                     <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md border border-white/10 p-3 rounded-xl shadow-sm text-left">
                         <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-blue-400"><Code2 size={16}/></div>
                         <div className="flex flex-col"><span className="text-sm font-semibold text-white">Secure Sandboxes</span><span className="text-[10px] text-gray-300">Run code securely in the cloud.</span></div>
                     </div>
                     <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md border border-white/10 p-3 rounded-xl shadow-sm text-left">
                         <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-purple-400"><Library size={16}/></div>
                         <div className="flex flex-col"><span className="text-sm font-semibold text-white">Project Memory</span><span className="text-[10px] text-gray-300">Infinite contextual awareness.</span></div>
                     </div>
                 </div>
             </div>
         </div>
      </div>
    </div>
  );
};

export default Register;