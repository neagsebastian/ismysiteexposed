import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ScanForm } from "@/components/ScanForm";
import { ScanResults } from "@/components/ScanResults";
import { PrivacyInfo } from "@/components/PrivacyInfo";
import { Footer } from "@/components/Footer";
import { useRunScan } from "@workspace/api-client-react";
import type { ScanResult, ScanError } from "@workspace/api-client-react";

export function Home() {
  const scanMutation = useRunScan();
  const [result, setResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const handleScan = (url: string) => {
    setResult(null);
    setScanError(null);
    
    scanMutation.mutate(
      { data: { url } },
      {
        onSuccess: (data) => {
          setResult(data);
        },
        onError: (err) => {
          console.error("Scan error:", err);
          const errorResponse = err as any;
          if (errorResponse?.response?.data?.error) {
            const scanErr = errorResponse.response.data as ScanError;
            setScanError(`[${scanErr.code}] ${scanErr.error}`);
          } else {
            setScanError("An unknown error occurred while analyzing the target.");
          }
        },
      }
    );
  };

  return (
    <div className="min-h-[100dvh] w-full bg-background text-foreground flex flex-col relative overflow-hidden selection:bg-primary selection:text-black">
      {/* Background ambient light */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 blur-[120px] pointer-events-none rounded-full" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/5 blur-[120px] pointer-events-none rounded-full" />
      
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-12 md:py-24 relative z-10 flex flex-col">
        {/* Form takes center stage if no result, otherwise shifts up */}
        <div className={`transition-all duration-700 ease-in-out w-full ${result ? 'mb-8' : 'my-auto'}`}>
          <ScanForm 
            onSubmit={handleScan} 
            isLoading={scanMutation.isPending} 
            error={scanError} 
          />

          {/* Top disclaimer */}
          <div className="w-full max-w-3xl mx-auto mt-8" data-testid="disclaimer-top">
            <div className="flex items-start gap-3 bg-card border border-card-border px-4 py-3">
              <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
              <p className="font-mono text-[11px] leading-relaxed text-muted-foreground text-left">
                This tool performs <span className="text-foreground">PASSIVE</span> analysis only. It reads
                publicly available information (HTTP response headers, TLS certificate, public DNS records)
                without any intrusive testing, scanning, or attempts to access private data. Always ensure
                you have the right to assess any website you analyze.
              </p>
            </div>
          </div>
        </div>

        {result && <ScanResults result={result} />}

        <PrivacyInfo />
      </main>

      <Footer />
    </div>
  );
}
