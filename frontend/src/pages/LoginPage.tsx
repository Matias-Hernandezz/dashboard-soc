import { Shield } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";

export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/tablero" replace />;
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(username, password);
      navigate("/tablero");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error de autenticación";
      setError(msg === "NO_AUTH" ? "Credenciales inválidas" : msg);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        aria-hidden
        style={{
          backgroundImage:
            "radial-gradient(ellipse 70% 55% at 50% 0%, hsl(187 85% 48% / 0.2), transparent 60%), radial-gradient(ellipse 45% 40% at 90% 80%, hsl(262 70% 50% / 0.12), transparent 55%)",
        }}
      />
      <Card className="relative w-full max-w-[22rem] border-white/[0.08] bg-card/70 shadow-2xl shadow-black/40">
        <CardHeader className="space-y-4 pt-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-primary/30">
            <Shield className="size-7 text-primary" strokeWidth={1.5} />
          </div>
          <div className="space-y-1.5">
            <CardTitle className="text-xl tracking-tight">Mini-SOC Dashboard</CardTitle>
            <CardDescription className="text-balance leading-relaxed">
              Iniciá sesión para consultar métricas (solo lectura).
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="pb-8">
          <form className="flex flex-col gap-4" onSubmit={onSubmit}>
            <label className="flex flex-col gap-2 text-xs font-medium text-muted-foreground">
              Usuario
              <Input
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="h-11"
              />
            </label>
            <label className="flex flex-col gap-2 text-xs font-medium text-muted-foreground">
              Contraseña
              <Input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11"
              />
            </label>
            {error ? (
              <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={pending} className="mt-1 h-11 w-full text-base font-semibold">
              {pending ? "Ingresando…" : "Ingresar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
