import AuthLayout from '../components/layout/AuthLayout';

export default function LoginPage() {
  return (
    <div data-page="login-page" className="min-h-dvh bg-surface text-ink">
      <AuthLayout
        title="Welcome Back"
        subtitle="Login to n8nSync"
        actionLabel="Continue with Google"
        switchText="Don't have an account?"
        switchLabel="Sign up here"
        switchTo="/signup"
      />
    </div>
  );
}
