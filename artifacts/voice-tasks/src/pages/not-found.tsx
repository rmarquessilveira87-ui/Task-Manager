import React from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex items-center justify-center min-h-[80vh]">
      <Card className="w-full max-w-md text-center border-dashed bg-card/50">
        <CardContent className="pt-6 pb-8 space-y-4">
          <div className="flex justify-center text-muted-foreground mb-4">
            <AlertCircle className="w-12 h-12 text-destructive" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-foreground">Página não encontrada</h1>
          <p className="text-muted-foreground">A página que você está procurando não existe ou foi movida.</p>
          <div className="pt-4">
            <Link href="/" className="text-primary hover:underline font-medium">
              Voltar para o Painel Inicial
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
