import { Link } from 'react-router-dom';
import { Activity, History, KeyRound, MessageSquare } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';

const FEATURES = [
  {
    icon: MessageSquare,
    title: 'Workflow Automation',
    body: 'Create, modify, and manage complex n8n workflows through simple conversation. Build sophisticated automations that connect your favorite apps and services.',
  },
  {
    icon: Activity,
    title: 'Agentic Intelligence',
    body: 'Leverage AI agents powered by Gemini to analyze your workflows and provide actionable insights, with real-time suggestions for optimization.',
  },
  {
    icon: History,
    title: 'Natural Conversation',
    body: 'Ask questions, request modifications, and receive instant feedback. Workflow management feels as natural as talking to a colleague.',
  },
  {
    icon: KeyRound,
    title: 'Secure by Design',
    body: 'Your API keys are stored locally in your browser and never transmitted to our servers. Authenticate securely with Google OAuth.',
  },
];

export default function LandingPage() {
  return (
    <div data-page="landing-page" className="min-h-dvh bg-canvas text-ink">
      <Navbar />

      {/* Hero */}
      <section className="mx-auto max-w-4xl px-4 pb-16 pt-20 text-center sm:pt-28">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">n8nSync</h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          Revolutionize your workflow automation with n8nSync. Create, manage, and optimize complex
          workflows through natural conversation.
        </p>
        <div className="mt-8">
          <Button as={Link} to="/login" size="md">
            Start Automating Now
          </Button>
        </div>

        {/* Static dashboard preview (aria-hidden decorative mock) */}
        <div
          aria-hidden="true"
          className="mx-auto mt-14 max-w-3xl overflow-hidden rounded-lg border border-hairline bg-surface text-left"
        >
          <div className="flex items-center gap-2 border-b border-hairline px-4 py-3">
            <img src="/favicon.png" alt="" className="h-4 w-4" />
            <span className="text-xs font-medium text-muted">n8nSync</span>
          </div>
          <div className="grid grid-cols-[140px_1fr] sm:grid-cols-[180px_1fr]">
            <div className="border-r border-hairline p-3">
              <div className="mb-3 h-7 rounded-md border border-hairline bg-card" />
              <div className="mb-1.5 h-6 rounded-md bg-card" />
              <div className="mb-1.5 h-6 rounded-md bg-card" />
              <div className="h-6 rounded-md bg-card" />
            </div>
            <div className="flex min-h-56 flex-col justify-end gap-3 p-4">
              <div className="ml-auto max-w-[70%] rounded-lg border border-hairline bg-card px-3 py-2">
                <div className="h-3 w-40 rounded bg-hairline" />
              </div>
              <div className="max-w-[85%] rounded-lg border border-hairline bg-card px-3 py-2">
                <div className="mb-1.5 h-3 w-48 rounded bg-hairline" />
                <div className="mb-1.5 h-3 w-56 rounded bg-hairline" />
                <div className="h-3 w-32 rounded bg-hairline" />
              </div>
              <div className="h-9 rounded-lg border border-hairline bg-card" />
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-hairline bg-surface py-16">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-center text-2xl font-semibold tracking-tight">Powerful Features</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="rounded-lg border border-hairline bg-canvas p-6">
                <feature.icon className="h-5 w-5 text-ink" aria-hidden="true" />
                <h3 className="mt-4 text-base font-semibold tracking-tight">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline py-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 px-4 text-center">
          <p className="text-sm text-muted">
            ©n8nSync. Empowering automation through intelligent conversation.
          </p>
          <p className="text-sm text-muted">Built by Aakash Sharma</p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/Sky471012"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="text-muted transition-colors hover:text-ink"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/aakash-sharma-a178062a7/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="text-muted transition-colors hover:text-ink"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
