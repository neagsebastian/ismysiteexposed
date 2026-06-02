import React from "react";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Info, ChevronDown, ShieldAlert, Lock, AlertTriangle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import type { ScanResult, CheckResult } from "@workspace/api-client-react";
import { Gauge } from "./Gauge";

interface ScanResultsProps {
  result: ScanResult;
}

export function ScanResults({ result }: ScanResultsProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-4xl mx-auto mt-12 space-y-8"
      data-testid="scan-results-container"
    >
      <div className="flex flex-col md:flex-row items-center justify-between bg-card border border-card-border p-8 shadow-2xl relative overflow-hidden">
        {/* Subtle grid pattern background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
        
        <div className="flex-1 space-y-4 relative z-10 text-center md:text-left">
          <h2 className="text-2xl font-mono text-muted-foreground truncate max-w-[300px] md:max-w-md mx-auto md:mx-0" title={result.url}>
            Target: <span className="text-foreground">{result.url}</span>
          </h2>
          <div className="flex items-center justify-center md:justify-start gap-4">
            <Badge variant="outline" className="font-mono bg-black/50 border-border text-muted-foreground">
              Scanned: {new Date(result.scannedAt).toLocaleTimeString()}
            </Badge>
          </div>
        </div>

        <div className="flex-shrink-0 mt-8 md:mt-0 relative z-10">
          <Gauge score={result.score} grade={result.grade} />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-display uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Analysis Details</h3>
        
        <Accordion type="multiple" defaultValue={[result.categories[0]?.id]} className="w-full space-y-4">
          {result.categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <AccordionItem value={cat.id} className="border border-card-border bg-card shadow-sm px-2 data-[state=open]:border-primary/50 transition-colors">
                <AccordionTrigger className="hover:no-underline px-4 py-4">
                  <div className="flex flex-1 items-center justify-between pr-4">
                    <span className="font-mono font-bold text-lg">{cat.label}</span>
                    <div className="flex items-center gap-4">
                      {cat.id === "gdpr" ? (
                        <Badge variant="outline" className="font-mono text-[10px] uppercase bg-severity-info">
                          Informational
                        </Badge>
                      ) : (
                        <>
                          <div className="w-32 h-2 bg-black overflow-hidden rounded-full hidden sm:block">
                            <div
                              className={`h-full ${cat.score / cat.maxScore >= 0.7 ? 'bg-green-500' : cat.score / cat.maxScore >= 0.4 ? 'bg-yellow-500' : 'bg-red-500'}`}
                              style={{ width: `${(cat.score / cat.maxScore) * 100}%` }}
                            />
                          </div>
                          <span className="font-mono text-sm text-muted-foreground whitespace-nowrap">
                            {cat.score} / {cat.maxScore}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 pt-2">
                  {cat.id === "gdpr" && (
                    <div className="flex items-start gap-2 mb-4 px-3 py-2 bg-severity-info border border-[hsl(220_100%_60%/0.3)]">
                      <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <p className="font-mono text-[11px] leading-relaxed">
                        Informational only &mdash; not a substitute for a legal compliance review. True GDPR
                        compliance cannot be verified automatically; these are passive, best-effort signals.
                      </p>
                    </div>
                  )}
                  <div className="space-y-3">
                    {cat.checks.map((check) => (
                      <CheckRow key={check.id} check={check} informational={cat.id === "gdpr"} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </motion.div>
          ))}
        </Accordion>
      </div>

      <div className="text-center py-8">
        <p className="font-mono text-xs text-muted-foreground opacity-50 uppercase tracking-widest">
          Passive analysis only. No intrusive testing performed.
        </p>
      </div>
    </motion.div>
  );
}

function CheckRow({ check, informational = false }: { check: CheckResult; informational?: boolean }) {
  const [expanded, setExpanded] = React.useState(false);

  const borderClass = informational
    ? check.passed
      ? "border-l-green-500"
      : "border-l-[hsl(220_100%_60%)]"
    : check.passed
      ? "border-l-green-500"
      : "border-l-red-500";

  return (
    <div className={`p-4 border-l-2 bg-black/40 flex flex-col gap-2 ${borderClass}`} data-testid={`check-${check.id}`}>
      <div className="flex items-start justify-between gap-4 cursor-pointer select-none" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex-shrink-0">
            {check.passed ? (
              <CheckCircle2 className="w-5 h-5 text-green-500" />
            ) : informational ? (
              <Info className="w-5 h-5 text-[hsl(220_100%_65%)]" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-semibold text-foreground">{check.label}</span>
              {!check.passed && !informational && (
                <Badge variant="outline" className={`font-mono text-[10px] uppercase px-1 py-0 h-4 bg-severity-${check.severity}`}>
                  {check.severity}
                </Badge>
              )}
              {informational && (
                <Badge variant="outline" className="font-mono text-[10px] uppercase px-1 py-0 h-4 bg-severity-info">
                  signal
                </Badge>
              )}
            </div>
            {check.detail && (
              <div className="mt-1 font-mono text-[11px] text-muted-foreground bg-black/60 px-2 py-1 rounded inline-block break-all max-w-[200px] sm:max-w-full">
                {check.detail}
              </div>
            )}
          </div>
        </div>
        <div className="flex-shrink-0 flex items-center text-muted-foreground">
          <Info className={`w-4 h-4 transition-transform ${expanded ? 'text-primary' : ''}`} />
        </div>
      </div>
      
      {expanded && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-2 text-sm text-muted-foreground pl-8 font-sans leading-relaxed"
        >
          {check.description}
        </motion.div>
      )}
    </div>
  );
}
