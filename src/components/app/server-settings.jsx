import * as React from "react";
import { Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DEFAULT_API_BASE_URL,
  getApiBaseUrl,
  saveServerConfig,
} from "@/lib/server-config";
import { Field, InlineAlert } from "./primitives";
export function ServerSettings() {
  const [open, setOpen] = React.useState(false);
  const [api, setApi] = React.useState("");
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    if (open) {
      setApi(getApiBaseUrl());
      setError("");
    }
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Server /> Server settings
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Server settings</DialogTitle>
          <DialogDescription>
            Where this browser connects to your Spring Boot attendance server.
            Face recognition runs inside that backend.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              saveServerConfig(api);
              setOpen(false);
            } catch (saveError) {
              setError(
                saveError instanceof Error
                  ? saveError.message
                  : "Unable to save server configuration.",
              );
            }
          }}
        >
          {error && <InlineAlert tone="destructive">{error}</InlineAlert>}
          <Field
            label="Attendance server address"
            htmlFor="api-url"
            hint={`Default: ${DEFAULT_API_BASE_URL}`}
          >
            <Input
              id="api-url"
              value={api}
              onChange={(e) => {
                setApi(e.target.value);
                setError("");
              }}
              type="url"
              required
            />
          </Field>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setApi(DEFAULT_API_BASE_URL);
              }}
            >
              Reset to defaults
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
