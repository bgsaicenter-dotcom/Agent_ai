import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User, Wifi, WifiOff } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';
import { getEnvironmentConfig } from '../../config/environment';
import { useBackendHealth } from '../../hooks/useBackendHealth';
import { AUTH_ENDPOINTS, authApi } from '../../services/api/authApi';
import { useAuthStore } from '../../stores/useAuthStore';
import { DEFAULT_POPUP_DURATION_MS, useNotificationStore } from '../../stores/useNotificationStore';
import { ENV } from '../../utils/env';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isOnline } = useBackendHealth();
  const { setAuthenticatedUser, enterPreviewMode } = useAuthStore();
  const envConfig = getEnvironmentConfig();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && !displayName.trim()) {
      setError('Enter your display name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!isOnline) {
      setError('Authentication requires a connected backend server. Use Local Preview Mode below to explore the frontend.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await authApi.login({ email: email.trim(), password })
          : await authApi.register({
            displayName: displayName.trim(),
            email: email.trim(),
            phoneNumber: phoneNumber.trim() || undefined,
            password,
          });
      if (res.authenticated && res.user) {
        setAuthenticatedUser(res.user);
        const userLabel = res.user.displayName || res.user.email;
        const contactSummary = res.user.phoneNumber
          ? `Notifications active for ${res.user.email} & ${res.user.phoneNumber}.`
          : `Signed in as ${res.user.email}.`;
        useNotificationStore.getState().pushNotification({
          id: `auth-${mode}-${res.user.id}-${Date.now()}`,
          title: mode === 'login' ? `Welcome back, ${userLabel}` : `Account created for ${userLabel}`,
          body: mode === 'login' ? `Signed in to ${ENV.APP_NAME}.` : contactSummary,
          category: 'system',
          variant: 'success',
          durationMs: DEFAULT_POPUP_DURATION_MS,
          timestamp: new Date().toISOString(),
        });
        navigate(redirectTo, { replace: true });
      } else {
        setError('Unable to verify your session. Please try again.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePreviewEnter = () => {
    enterPreviewMode();
    useNotificationStore.getState().pushNotification({
      id: `auth-preview-${Date.now()}`,
      title: 'Local Preview Mode',
      body: `Exploring ${ENV.APP_NAME} locally while backend is offline.`,
      category: 'system',
      variant: 'info',
      durationMs: DEFAULT_POPUP_DURATION_MS,
      timestamp: new Date().toISOString(),
    });
    navigate(redirectTo, { replace: true });
  };

  const handleOAuth = (provider: 'google' | 'github') => {
    if (!isOnline) return;
    window.location.href = `${envConfig.API_BASE_URL}${AUTH_ENDPOINTS.oauthStart(provider)}`;
  };

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-background px-4 py-8 text-foreground bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_60%)]">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <BrandLogo className="h-12 w-12 rounded-2xl shadow-lg" />
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {mode === 'login' ? `Sign in to ${ENV.APP_NAME}` : `Create your ${ENV.APP_NAME} account`}
            </h1>
            <p className="text-xs text-muted-foreground">
              Voice-first Agentic AI with centralized MCP integrations.
            </p>
          </div>
          <Badge variant={isOnline ? 'success' : 'secondary'} className="gap-1.5">
            {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {isOnline ? 'Backend Auth Online' : 'Backend Offline · Preview Available'}
          </Badge>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-border bg-card/85 p-6 shadow-xl backdrop-blur-xl space-y-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${mode === 'login'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${mode === 'register'
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              Create Account
            </button>
          </div>

          {error ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-500">
              {error}
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5 text-xs">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="font-medium text-foreground">
                  Display Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="pl-9"
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="font-medium text-foreground">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-9"
                  autoComplete="email"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-phone" className="font-medium text-foreground">
                  Mobile Number <span className="text-muted-foreground font-normal">(for notifications)</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    id="auth-phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="pl-9"
                    autoComplete="tel"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="font-medium text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="pl-9 pr-9"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting || !isOnline}>
              {isSubmitting
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </Button>
          </form>

          {/* OAuth Providers (Backend-Gated) */}
          <div className="space-y-2.5">
            <div className="relative flex items-center justify-center text-[11px] text-muted-foreground">
              <span className="border-t border-border w-full" />
              <span className="bg-card px-2.5 shrink-0">or continue with</span>
              <span className="border-t border-border w-full" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!isOnline}
                onClick={() => handleOAuth('google')}
                className="gap-2"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Google</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!isOnline}
                onClick={() => handleOAuth('github')}
                className="gap-2"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
                  />
                </svg>
                <span>GitHub</span>
              </Button>
            </div>
          </div>

          {/* Local Preview Mode Entry (Frontend-Only Phase) */}
          {!isOnline && (
            <div className="border-t border-border pt-4 space-y-2">
              <Button
                type="button"
                variant="secondary"
                className="w-full justify-between"
                onClick={handlePreviewEnter}
              >
                <span>Continue in Local Preview Mode</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <p className="text-[11px] text-center text-muted-foreground">
                No backend server is connected yet. Preview mode runs locally without storing credentials.
              </p>
            </div>
          )}
        </div>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          <span>Credentials and OAuth tokens are managed exclusively by the backend.</span>
        </p>
      </div>
    </div>
  );
}
