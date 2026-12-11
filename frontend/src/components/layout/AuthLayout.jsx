import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { turnstileSiteKey } from '../../services/api';

let turnstilePromise = null;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (turnstilePromise) return turnstilePromise;

  turnstilePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.turnstile = '';
    script.onload = () => resolve();
    script.onerror = () => {
      turnstilePromise = null;
      reject(new Error('Unable to load CAPTCHA. Please refresh the page.'));
    };
    document.head.appendChild(script);
  });

  return turnstilePromise;
}

export default function AuthLayout({ title, subtitle, actionLabel, switchText, switchLabel, switchTo }) {
  const widgetRef = useRef(null);
  const { login } = useAuth();
  const [token, setToken] = useState(() => localStorage.getItem('turnstileToken'));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let widgetId = null;

    loadTurnstile()
      .then(() => {
        if (cancelled || !widgetRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(widgetRef.current, {
          sitekey: turnstileSiteKey,
          theme: 'dark',
          size: 'normal',
          callback: (value) => {
            localStorage.setItem('turnstileToken', value);
            setToken(value);
            setError('');
          },
          'error-callback': () => {
            localStorage.removeItem('turnstileToken');
            setToken(null);
          },
          'expired-callback': () => {
            localStorage.removeItem('turnstileToken');
            setToken(null);
          },
        });
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message);
      });

    return () => {
      cancelled = true;
      if (widgetId !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // widget already removed
        }
      }
    };
  }, []);

  const handleSubmit = () => {
    if (!token) {
      setError('Please complete the CAPTCHA.');
      return;
    }
    setSubmitting(true);
    login(token);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-[400px]">
        <Card className="p-8">
          <div className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
            <p className="mt-1 text-sm text-muted">{subtitle}</p>
          </div>

          <div ref={widgetRef} className="my-6 flex justify-center" />

          {error && (
            <p role="alert" className="mb-4 text-center text-sm text-danger">
              {error}
            </p>
          )}

          <Button fullWidth onClick={handleSubmit} disabled={!token} loading={submitting}>
            {actionLabel}
          </Button>

          <p className="mt-6 text-center text-sm text-muted">
            {switchText}{' '}
            <Link to={switchTo} className="text-ink underline-offset-4 hover:underline">
              {switchLabel}
            </Link>
          </p>
        </Card>

        <p className="mt-6 text-center text-xs text-muted">
          n8nSync — Conversational Workflow Automation
        </p>
      </div>
    </main>
  );
}
