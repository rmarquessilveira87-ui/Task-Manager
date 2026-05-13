import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout/AppLayout";
import { Home } from "@/pages/Home";
import { Tarefas } from "@/pages/Tarefas";
import { TarefaDetail } from "@/pages/TarefaDetail";
import { Assuntos } from "@/pages/Assuntos";
import { Contatos } from "@/pages/Contatos";
import { ContatoDetail } from "@/pages/ContatoDetail";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/tarefas" component={Tarefas} />
        <Route path="/tarefas/:id" component={TarefaDetail} />
        <Route path="/assuntos" component={Assuntos} />
        <Route path="/contatos" component={Contatos} />
        <Route path="/contatos/:id" component={ContatoDetail} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
