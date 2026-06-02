import { Github, Linkedin, Globe } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full border-t border-border bg-card/30 relative z-10" data-testid="site-footer">
      <div className="max-w-6xl mx-auto px-4 py-10 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <p className="font-display uppercase tracking-widest text-sm text-foreground">
              Built by Sebastian Neag
            </p>
            <p className="font-mono text-xs text-muted-foreground mt-1">
              Passive security analysis &mdash; no intrusive testing performed.
            </p>
          </div>

          <nav className="flex items-center gap-6">
            <a
              href="https://neagsebastian.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 font-mono text-xs text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-portfolio"
            >
              <Globe className="w-4 h-4" />
              Portfolio
            </a>
            <a
              href="https://github.com/sebastianneag06-code"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 font-mono text-xs text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-github"
            >
              <Github className="w-4 h-4" />
              GitHub
            </a>
            <a
              href="https://linkedin.com/in/neagsebastian"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 font-mono text-xs text-muted-foreground hover:text-primary transition-colors"
              data-testid="link-linkedin"
            >
              <Linkedin className="w-4 h-4" />
              LinkedIn
            </a>
          </nav>
        </div>

        <p className="font-mono text-[11px] leading-relaxed text-muted-foreground/70 border-t border-border/50 pt-6 text-center md:text-left max-w-3xl">
          This tool performs PASSIVE analysis only. It reads publicly available information
          (HTTP response headers, TLS certificate, public DNS records) without any intrusive
          testing, scanning, or attempts to access private data. Always ensure you have the
          right to assess any website you analyze.
        </p>
      </div>
    </footer>
  );
}
