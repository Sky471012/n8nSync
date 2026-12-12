import { Link } from 'react-router-dom';
import {
  Brain,
  KeyRound,
  Lock,
  MessagesSquare,
  Palette,
  Plug,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Button from '../components/ui/Button';

const FEATURES = [
  {
    icon: Workflow,
    title: 'Workflow Automation',
    body: 'Create, modify, and manage complex n8n workflows with unprecedented simplicity. Our intuitive interface makes automation accessible to everyone, from beginners to experts. Build sophisticated workflows that connect your favorite apps and services seamlessly.',
  },
  {
    icon: Brain,
    title: 'Agentic Intelligence',
    body: 'Leverage AI agents powered by Gemini to analyze your workflows, generate intelligent responses, and provide actionable insights. Get real-time suggestions for optimization and troubleshooting that help you build better automations.',
  },
  {
    icon: MessagesSquare,
    title: 'Real-Time Collaboration',
    body: 'Interact with your workflows through natural conversation. Ask questions, request modifications, and receive instant feedback. Our chat-based interface makes workflow management feel as natural as talking to a colleague.',
  },
  {
    icon: Plug,
    title: 'Seamless API Integration',
    body: 'Connect effortlessly with n8n and Gemini APIs for enhanced functionality. Our robust integration layer ensures secure, reliable communication between your workflows and external services, with built-in error handling and retry mechanisms.',
  },
  {
    icon: Palette,
    title: 'User-Friendly Interface',
    body: "Experience workflow automation through our beautifully designed, intuitive interface. Whether you're technical or non-technical, our chat-based interaction model makes complex automation tasks accessible and enjoyable.",
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Security',
    body: 'Your data stays secure with local API key storage and encrypted communications. We prioritize your privacy and security, ensuring that sensitive information never leaves your control while providing enterprise-grade protection.',
  },
];

const SECURITY = [
  {
    icon: KeyRound,
    title: 'Local API Key Storage',
    body: 'Your API keys are stored locally in your browser and never transmitted to our servers',
  },
  {
    icon: ShieldCheck,
    title: 'Safe Google OAuth',
    body: 'Authenticate securely using Google OAuth, ensuring your credentials are protected.',
  },
  {
    icon: Lock,
    title: 'Privacy Protection',
    body: "We don't store or access your workflow data - everything stays in your n8n instance",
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
          Revolutionize your workflow automation with n8nSync.
          <br />
          Create, manage, and optimize complex workflows through natural conversation.
        </p>
        <div className="mt-8">
          <Button as={Link} to="/login" size="md">
            Start Automating Now
          </Button>
        </div>

        {/* Static dashboard preview (aria-hidden decorative mock) */}
        <div
          aria-hidden="true"
          className="mx-auto mt-14 max-w-3xl overflow-hidden rounded-xl border border-hairline bg-surface text-left"
        >
          <div className="flex items-center gap-2 border-b border-hairline px-4 py-3">
            <img src="/favicon.png" alt="" className="h-4 w-4" />
            <span className="text-xs font-medium text-muted">n8nSync</span>
          </div>
          <div className="grid grid-cols-[130px_1fr] sm:grid-cols-[180px_1fr]">
            {/* sidebar */}
            <div className="border-r border-hairline p-3">
              <div className="mb-3 rounded-lg border border-hairline bg-canvas px-2 py-1.5 text-xs text-muted">
                + New Chat
              </div>
              <p className="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-muted">
                Chat History
              </p>
              <div className="mb-1 truncate rounded-md border-l-[3px] border-accent bg-tint px-2 py-1.5 text-xs text-accent">
                Invoice webhook flow
              </div>
              <div className="mb-1 truncate rounded-md px-2 py-1.5 text-xs text-muted">Slack digest bot</div>
              <div className="truncate rounded-md px-2 py-1.5 text-xs text-muted">CRM sync agent</div>
            </div>

            {/* conversation */}
            <div className="flex min-h-64 flex-col justify-end gap-3 p-4">
              <div className="ml-auto max-w-[75%]">
                <div className="rounded-[16px_16px_4px_16px] bg-cta px-3 py-2 text-xs font-medium leading-relaxed text-cta-fg">
                  Create a webhook that saves new Typeform entries to Airtable
                </div>
                <div className="mt-1 text-right text-[10px] text-muted">2:41 PM</div>
              </div>
              <div className="max-w-[90%]">
                <div className="rounded-[16px_16px_16px_4px] bg-ai px-3 py-2.5 text-xs leading-relaxed text-white">
                  <div className="mb-2 rounded-md border border-hairline bg-card px-2 py-1 text-[10px] text-muted">
                    Thinking… · Reading workflow inventory
                  </div>
                  <p className="mb-2">I&apos;ll create a workflow with a Webhook trigger and an Airtable node:</p>
                  <div className="overflow-hidden rounded-lg border border-hairline bg-card">
                    <div className="flex items-center justify-between border-b border-hairline px-3 py-1.5 text-[10px] font-medium text-muted">
                      <span>JSON</span>
                      <span>Copy</span>
                    </div>
                    <pre className="px-3 py-2 text-[10px] leading-relaxed text-ink">
                      {'{\n  "name": "Typeform → Airtable",\n  "nodes": 3,\n  "active": true\n}'}
                    </pre>
                  </div>
                </div>
                <div className="mt-1 text-[10px] text-muted">2:41 PM</div>
              </div>
              <div className="rounded-lg border border-hairline bg-canvas px-3 py-2.5 text-xs text-muted">
                Type your message...
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-hairline bg-surface py-16">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="text-center text-2xl font-semibold tracking-tight">Powerful Features</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-hairline bg-canvas p-6 transition-colors hover:border-accent"
              >
                <span className="inline-flex rounded-lg border border-tint-border bg-tint-strong p-2 text-accent">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold tracking-tight">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Chat Preview / Video */}
      <section className="py-16">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h2 className="text-2xl font-semibold tracking-tight">
            Experience Natural Workflow Management
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            Interact with your n8n workflows like never before - through intelligent conversation
          </p>
          <div className="mx-auto mt-8 aspect-video w-full max-w-3xl overflow-hidden rounded-xl border border-hairline bg-surface">
            <iframe
              src="https://www.youtube.com/embed/xCQmBvU8PRU?mute=1&controls=1&rel=0"
              title="n8nSync demo video"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* Security & Privacy */}
      <section className="border-t border-hairline bg-surface py-16">
        <div className="mx-auto max-w-4xl px-4">
          <h2 className="text-center text-2xl font-semibold tracking-tight">
            Security &amp; Privacy First
          </h2>
          <p className="mt-3 text-center text-sm text-muted sm:text-base">
            Your API Key security and privacy are our top priorities.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {SECURITY.map((item) => (
              <div key={item.title} className="rounded-xl border border-hairline bg-canvas p-6">
                <item.icon className="h-5 w-5 text-accent" aria-hidden="true" />
                <h3 className="mt-4 text-base font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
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
              className="text-muted transition-colors hover:text-accent"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/aakash-sharma-a178062a7/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="text-muted transition-colors hover:text-accent"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
