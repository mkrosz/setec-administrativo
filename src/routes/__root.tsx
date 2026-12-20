import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AppToaster } from "@/components/setec/AppToaster";
import { PixelShaderBackground } from "@/components/setec/PixelShaderBackground";
import { reportLovableError } from "../lib/lovable-error-reporting";

const botaoPrimario =
  "inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-glow";
const botaoSecundario =
  "inline-flex h-11 items-center justify-center rounded-full border border-border/70 px-6 text-sm font-medium text-foreground transition-colors hover:border-primary/60";

function NotFoundComponent() {
  return (
    <main className="relative isolate flex h-svh items-center justify-center overflow-hidden bg-[#0b0a10] px-6">
      {/* Fundo de pixels, como no login e no 404 do site público */}
      <PixelShaderBackground className="-z-10" />
      <div className="text-center">
        <h1 className="font-display font-black leading-none text-white">
          <span className="block text-[clamp(8rem,44vw,22rem)] tracking-tight [text-shadow:0_10px_60px_rgba(155,92,246,0.45)]">
            404
          </span>
          <span className="mt-2 block text-base font-semibold uppercase tracking-[0.3em] text-white/80 sm:text-lg">
            Página não encontrada
          </span>
        </h1>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className={botaoPrimario}>
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error instanceof Error ? error : new Error(String(error)), {
      boundary: "tanstack_root_error_component",
    });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="max-w-md text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Tente de novo ou volte para o início.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className={botaoPrimario}
          >
            Tentar novamente
          </button>
          <a href="/" className={botaoSecundario}>
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Painel Administrativo | SETEC" },
      {
        name: "description",
        content: "Painel de controle da Semana de Tecnologia: palestras, patrocinadores e edição.",
      },
      { name: "author", content: "SETEC" },
      { property: "og:title", content: "Painel Administrativo | SETEC" },
      {
        property: "og:description",
        content: "Painel de controle da Semana de Tecnologia: palestras, patrocinadores e edição.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Montserrat:wght@500;600;700;800;900&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      // "?v=2" força o navegador a trocar o ícone antigo (escuro) que ficou em cache
      { rel: "icon", href: "/favicon.png?v=2", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <AppToaster />
    </QueryClientProvider>
  );
}
