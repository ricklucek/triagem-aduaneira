"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BookOpen, Eye, EyeOff, LoaderCircle } from "lucide-react";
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
      <div className="relative isolate flex min-h-56 flex-col items-center justify-center overflow-hidden border-b-[3px] border-casco-red bg-casco-graphite text-center text-white md:border-r-[3px] md:border-b-0">
        <Image
          src="/casco/logistica.webp"
          alt=""
          width={1536}
          height={1024}
          unoptimized
          className="pointer-events-none absolute bottom-[calc(50%-1rem)] w-44 max-w-[90%] mix-blend-screen [mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_76%)] md:bottom-[calc(50%+0.75rem)] md:w-[min(33vw,60svh,29rem)]"
        />
        <Image
          src="/casco/logo-branco.png"
          width={246}
          height={51}
          alt="Grupo Casco"
          unoptimized
          className="absolute top-[calc(50%+0.5rem)] h-auto w-36 md:top-1/2 md:w-[min(32vw,15.375rem)] md:-translate-y-1/2"
        />
        <p className="absolute top-[calc(50%+3.25rem)] font-heading text-[1.375rem] leading-tight font-semibold tracking-tight md:text-[clamp(1.875rem,3vw,2.75rem)]">
          Gestão de escopos
        </p>
      </div>

      <div className="grid grid-rows-[1fr_auto_1fr] justify-items-center gap-6 px-7 py-6 md:px-12">
        <form
          onSubmit={onSubmit}
          className="row-start-2 w-full max-w-sm"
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
        <footer className="row-start-3 self-end">
          <Link
            href="/documentacao"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
          >
            <BookOpen className="size-4" aria-hidden />
            Documentação da plataforma
            <ArrowUpRight className="size-3.5" aria-hidden />
            <span className="sr-only"> (abre em nova aba)</span>
          </Link>
        </footer>
      </div>
    </main>
  );
}
