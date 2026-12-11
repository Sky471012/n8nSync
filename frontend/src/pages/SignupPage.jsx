import AuthLayout from '../components/layout/AuthLayout';

export default function SignupPage() {
  return (
    <div data-page="signup-page" className="min-h-dvh bg-surface text-ink">
      <AuthLayout
        title="Join Us"
        subtitle="Create your n8nSync account"
        actionLabel="Sign up with Google"
        switchText="Already have an account?"
        switchLabel="Log in here"
        switchTo="/login"
      />
    </div>
  );
}
