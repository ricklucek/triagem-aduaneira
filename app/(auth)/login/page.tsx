"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { loginWithPassword } from "@/lib/api/hooks/use-auth";
import { getBrowserHome } from "@/lib/auth/home-page";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const user = await loginWithPassword({ email, password });
      router.replace(getBrowserHome(user).path);
    } catch {
      setError("Falha no login. Verifique suas credenciais.");
      setLoading(false);
    }
  };

  return (
    <main className="casco-login grid min-h-svh grid-rows-[auto_1fr] bg-card text-card-foreground md:grid-cols-2 md:grid-rows-1">
      <div className="flex flex-col bg-casco-graphite text-white">
        <div className="flex flex-1 flex-col justify-between gap-8 px-7 py-7 sm:px-12 md:gap-14 md:p-[5vw]">
          <Image
            src="/casco/logo-branco.png"
            width={246}
            height={51}
            alt="Grupo Casco"
            unoptimized
            className="h-auto w-36 md:w-52"
          />
          <div className="hidden md:block">
            <p className="font-heading text-[clamp(1.875rem,3.2vw,3.75rem)] leading-tight font-bold tracking-tight">
              Gestão de escopos
            </p>
            <p className="mt-3 text-lg text-white/80">
              Comércio exterior e logística
            </p>
          </div>
        </div>
        <div className="relative h-1 border-t-4 border-casco-red md:h-[46svh] md:min-h-56">
          <Image
            src="/casco/importacao.jpg"
            alt=""
            fill
            unoptimized
            className="hidden object-cover md:block"
          />
        </div>
      </div>

      <div className="flex items-center justify-center px-7 py-12 md:p-12">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-sm"
          aria-busy={loading}
        >
          <h1 className="font-heading text-2xl font-bold tracking-tight sm:text-[1.7rem]">
            Entrar na plataforma
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use sua conta de acesso do Grupo Casco.
          </p>
          <div className="mt-9 space-y-3">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="nome@empresa.com.br"
              className="h-12"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="mt-6 space-y-3">
            <Label htmlFor="password">Senha</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                className="h-12 pr-12"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute inset-y-1 right-1 size-10 text-muted-foreground"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </div>
          {error && (
            <p
              role="alert"
              className="mt-4 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </p>
          )}
          <Button
            className="mt-8 h-12 w-full bg-casco-red font-semibold text-white hover:bg-casco-red/90"
            type="submit"
            disabled={loading}
          >
            {loading && <LoaderCircle className="animate-spin" />}
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </div>
    </main>
  );
}
