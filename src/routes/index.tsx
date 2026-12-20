import React, { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/setec";

import { supabase } from "@/integrations/supabase/client";
import {
  registrarLembrar,
  sessaoExpirouPorFecharNavegador,
  ultimaEscolhaLembrar,
} from "@/lib/lembrar";
import { SetecLogo } from "@/components/setec/SetecLogo";
import { PixelShaderBackground } from "@/components/setec/PixelShaderBackground";
import { useForceDarkTheme } from "@/hooks/use-theme";
import { solicitarAcesso } from "@/lib/access.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Acesso Restrito | Painel SETEC" },
      {
        name: "description",
        content:
          "Área restrita da Semana de Tecnologia: entre no painel de controle para gerenciar palestras, apoiadores e informações da edição.",
      },
      { property: "og:title", content: "Acesso Restrito | Painel SETEC" },
      {
        property: "og:description",
        content: "Painel de controle da Semana de Tecnologia (SETEC).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const pedirAcesso = useServerFn(solicitarAcesso);
  useForceDarkTheme();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");

  useEffect(() => {
    setRemember(ultimaEscolhaLembrar());
    if (sessaoExpirouPorFecharNavegador()) {
      supabase.auth.signOut();
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/painel", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await pedirAcesso({ data: { email, password: senha } });
        if (res?.autoAprovado) {
          const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
          if (error) throw error;
          registrarLembrar(remember);
          toast.success("Conta criada como administrador do sistema.");
          navigate({ to: "/painel", replace: true });
          return;
        }
        toast.success(
          "Solicitação enviada. Um administrador precisa liberar seu acesso antes do primeiro login.",
        );
        setMode("login");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) throw error;

      const { data: userData } = await supabase.auth.getUser();
      const { data: perfil, error: perfilError } = await supabase
        .from("profiles")
        .select("ativo")
        .eq("id", userData.user?.id ?? "")
        .maybeSingle();

      if (perfilError) {
        await supabase.auth.signOut();
        throw perfilError;
      }
      if (!perfil) {
        // conta de login sem perfil com o mesmo id (ex.: criada direto no Supabase)
        console.warn("[login] nenhum perfil para o usuário", userData.user?.id);
        await supabase.auth.signOut();
        toast.error("Sua conta não está cadastrada no painel. Solicite a liberação de acesso.");
        return;
      }
      if (!perfil.ativo) {
        await supabase.auth.signOut();
        toast.error("Seu acesso ainda não foi liberado por um administrador.");
        return;
      }
      registrarLembrar(remember);
      navigate({ to: "/painel", replace: true });
    } catch (err) {
      toast.error(mensagemErro(err, "Não foi possível entrar"));
    } finally {
      setLoading(false);
    }
  }

  async function onForgot() {
    if (!email) {
      toast.error("Informe o e-mail corporativo primeiro");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      toast.error(mensagemErro(error));
      return;
    }
    toast.success("Enviamos um link de redefinição para o seu e-mail");
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[oklch(0.09_0.01_285)] px-4">
      {/* Fundo de pixels (mesmo shader da Hero do site) e cartão em vidro fumê */}
      <PixelShaderBackground />
      <section className="glass-fume relative w-full max-w-96.5 rounded-2xl p-8 backdrop-blur-[40px] backdrop-brightness-90 backdrop-saturate-150">
        <div className="flex justify-center">
          <SetecLogo />
        </div>

        <h1 className="mt-7 text-center font-display text-2xl font-medium tracking-[0.02em] text-foreground">
          ACESSO RESTRITO
        </h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          Painel de Controle <span className="mx-1">▪</span> SETEC
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail corporativo"
              aria-label="E-mail"
              className="field-pill h-12 w-full pl-12 pr-4 text-sm"
            />
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type={show ? "text" : "password"}
              required
              minLength={6}
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Senha"
              aria-label="Senha"
              className="field-pill h-12 w-full pl-12 pr-12 text-sm"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Ocultar senha" : "Mostrar senha"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            >
              {show ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 text-sm">
            <label className="flex cursor-pointer items-center gap-2 text-foreground/90">
              <span className="relative flex h-4 w-4 items-center justify-center">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="peer h-4 w-4 appearance-none rounded-[3px] border border-border bg-transparent checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                />
                <Check className="pointer-events-none absolute h-3 w-3 text-primary-foreground opacity-0 peer-checked:opacity-100" />
              </span>
              Lembrar de mim
            </label>
            <button
              type="button"
              onClick={onForgot}
              className="text-primary-glow transition-opacity hover:opacity-80"
            >
              Esqueceu a senha?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-glow disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "login" ? "Entrar no painel" : "Solicitar acesso"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setMode((m) => (m === "login" ? "signup" : "login"))}
          className="mt-4 w-full text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {mode === "login" ? "Primeiro acesso? Solicitar liberação" : "Já tenho acesso — entrar"}
        </button>
      </section>
    </main>
  );
}
