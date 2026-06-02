import React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Loader2, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const formSchema = z.object({
  url: z.string().url({ message: "Please enter a valid URL (e.g., https://example.com)" }),
});

type FormValues = z.infer<typeof formSchema>;

interface ScanFormProps {
  onSubmit: (url: string) => void;
  isLoading: boolean;
  error?: string | null;
}

export function ScanForm({ onSubmit, isLoading, error }: ScanFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { url: "" },
  });

  const handleExampleClick = () => {
    form.setValue("url", "https://example.com", { shouldValidate: true });
    form.handleSubmit((data) => onSubmit(data.url))();
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2 mb-8">
        <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-white uppercase drop-shadow-[0_0_10px_rgba(255,255,255,0.1)]">
          Is My Site Exposed?
        </h1>
        <p className="text-muted-foreground text-lg font-mono">
          Passive security analysis. Zero intrusion. Instant results.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit((data) => onSubmit(data.url))} className="space-y-4">
          <FormField
            control={form.control}
            name="url"
            render={({ field }) => (
              <FormItem>
                <div className="relative flex items-center group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                    <Globe className="h-5 w-5" />
                  </div>
                  <FormControl>
                    <Input
                      placeholder="https://your-domain.com"
                      className="pl-12 pr-32 h-16 text-lg font-mono bg-black border-border focus-visible:ring-primary focus-visible:border-primary placeholder:text-muted-foreground/50 rounded-none border-b-2 border-t-0 border-l-0 border-r-0 focus-visible:ring-0 focus-visible:border-b-primary shadow-none"
                      disabled={isLoading}
                      data-testid="input-url"
                      {...field}
                    />
                  </FormControl>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="absolute right-2 h-12 rounded-sm bg-primary text-primary-foreground hover:bg-primary/80 transition-colors font-mono font-bold uppercase tracking-wider px-6"
                    data-testid="button-scan"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Scanning
                      </>
                    ) : (
                      <>
                        <Search className="mr-2 h-4 w-4" />
                        Scan
                      </>
                    )}
                  </Button>
                </div>
                <FormMessage className="text-destructive font-mono text-sm mt-2 text-center" />
              </FormItem>
            )}
          />

          <div className="flex items-center justify-center gap-2 mt-4 text-sm text-muted-foreground font-mono">
            <span>Don't have one ready?</span>
            <button
              type="button"
              onClick={handleExampleClick}
              disabled={isLoading}
              className="text-primary hover:underline underline-offset-4 decoration-primary/50 transition-all focus:outline-none focus:ring-1 focus:ring-primary focus:ring-offset-2 focus:ring-offset-black rounded px-1"
              data-testid="button-try-example"
            >
              Try example.com
            </button>
          </div>
        </form>
      </Form>

      {error && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive mt-6 rounded-none border-l-4 font-mono">
          <AlertTitle className="uppercase font-bold tracking-wide flex items-center gap-2">
            Scan Failed
          </AlertTitle>
          <AlertDescription className="text-destructive/80 mt-1">
            {error}
          </AlertDescription>
        </Alert>
      )}

      {isLoading && (
        <div className="flex flex-col items-center justify-center space-y-4 pt-12 animate-in fade-in zoom-in duration-500">
          <div className="w-16 h-16 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
          <div className="font-mono text-muted-foreground animate-pulse text-sm">
            Initializing recon sequence...
          </div>
        </div>
      )}
    </div>
  );
}
