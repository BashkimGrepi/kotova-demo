import { useState } from "react";

import { apiClient } from "@/api/client";
import { ApiError } from "@/api/errors";
import { Button } from "@/components/ui/button";

function App() {
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function testEndpoint(path: string) {
    setIsLoading(true);
    setResult("");

    try {
      const response = await apiClient.get<unknown>(path);

      setResult(
        JSON.stringify(
          {
            status: response.status,
            data: response.data,
          },
          null,
          2,
        ),
      );
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setResult(
          JSON.stringify(
            {
              code: error.code,
              message: error.message,
              status: error.status,
              details: error.details,
            },
            null,
            2,
          ),
        );
      } else {
        setResult("Unexpected error.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-background p-8 text-foreground">
      <h1 className="text-3xl font-bold">API Client Test</h1>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button disabled={isLoading} onClick={() => testEndpoint("/health")}>
          Test health
        </Button>

        <Button
          disabled={isLoading}
          onClick={() => testEndpoint("/nonexistent-endpoint")}
        >
          Test 404
        </Button>

        <Button
          disabled={isLoading}
          onClick={() => testEndpoint("/api/planning-board?week_start=invalid")}
        >
          Test 422
        </Button>
      </div>

      {isLoading && <p className="mt-4">Loading...</p>}

      <pre className="mt-6 overflow-auto rounded-lg border bg-muted p-4 text-sm">
        {result || "No response yet."}
      </pre>
    </main>
  );
}

export default App;
