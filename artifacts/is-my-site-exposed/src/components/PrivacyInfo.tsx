import { Eye, Server, Cookie } from "lucide-react";

const ITEMS = [
  {
    icon: Eye,
    title: "We don't store your URLs",
    body: "The addresses you scan are never persisted. They are used only to perform the analysis for your current request.",
  },
  {
    icon: Server,
    title: "Results aren't saved",
    body: "Scan results are generated on the fly and discarded as soon as they are returned to your browser. The URLs you scan are never written to logs or a database.",
  },
  {
    icon: Cookie,
    title: "No trackers, no analytics",
    body: "This app sets no tracking cookies and loads no third-party analytics scripts. Your usage is your own.",
  },
];

export function PrivacyInfo() {
  return (
    <section className="w-full max-w-4xl mx-auto mt-16 relative z-10" data-testid="privacy-section">
      <h3 className="text-xl font-display uppercase tracking-widest text-muted-foreground border-b border-border pb-2 mb-6">
        How It Works / Privacy
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ITEMS.map((item) => (
          <div
            key={item.title}
            className="bg-card border border-card-border p-5 flex flex-col gap-3"
            data-testid={`privacy-card-${item.title.toLowerCase().replace(/[^a-z]+/g, "-")}`}
          >
            <item.icon className="w-5 h-5 text-primary" />
            <h4 className="font-mono text-sm font-semibold text-foreground">{item.title}</h4>
            <p className="font-sans text-sm text-muted-foreground leading-relaxed">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
