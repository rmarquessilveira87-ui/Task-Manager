import React from "react";
import { Link, useLocation } from "wouter";
import { Mic, CheckCircle, FolderHeart, Users, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface NavItemProps {
  href: string;
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
}

const NavItem = ({ href, icon: Icon, label, onClick }: NavItemProps) => {
  const [location] = useLocation();
  const active = location === href || (href !== "/" && location.startsWith(href));

  return (
    <Link href={href} onClick={onClick} className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${active ? "bg-primary text-primary-foreground" : "hover:bg-secondary text-muted-foreground hover:text-foreground"}`}>
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </Link>
  );
};

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);

  const NavLinks = () => (
    <div className="flex flex-col gap-2 p-4">
      <NavItem href="/" icon={Mic} label="Painel" onClick={() => setOpen(false)} />
      <NavItem href="/tarefas" icon={CheckCircle} label="Tarefas" onClick={() => setOpen(false)} />
      <NavItem href="/assuntos" icon={FolderHeart} label="Assuntos" onClick={() => setOpen(false)} />
      <NavItem href="/contatos" icon={Users} label="Pessoas" onClick={() => setOpen(false)} />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <header className="md:hidden flex items-center justify-between p-4 border-b bg-sidebar">
        <h1 className="font-serif text-xl font-semibold text-primary">Tarefas por Voz</h1>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 bg-sidebar border-r-sidebar-border">
            <div className="p-6">
              <h2 className="font-serif text-2xl font-bold text-primary">Tarefas por Voz</h2>
            </div>
            <NavLinks />
          </SheetContent>
        </Sheet>
      </header>

      <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border h-screen sticky top-0">
        <div className="p-6">
          <h1 className="font-serif text-2xl font-bold text-primary tracking-tight">Tarefas por Voz</h1>
        </div>
        <nav className="flex-1 overflow-y-auto">
          <NavLinks />
        </nav>
      </aside>

      <main className="flex-1 max-w-5xl mx-auto w-full p-4 md:p-8 lg:p-12 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
