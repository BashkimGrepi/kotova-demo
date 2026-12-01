import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";

function App() {
  const queryClient = useQueryClient();

  return (
    <main className="min-h-screen bg-background p-8 text-foreground">
      <h1 className="text-3xl font-bold">CleanPlanner</h1>

      <p className="mt-2 text-muted-foreground">Weekly planning</p>

      <p className="mt-4 text-sm">
        Query retry: {String(queryClient.getDefaultOptions().queries?.retry)}
      </p>

      <Button className="mt-6">Test component</Button>
    </main>
  );
}

export default App;
