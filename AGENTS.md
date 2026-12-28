# Comanda: guia do projeto

SaaS multi-loja de pedidos (entrega, retirada e mesa) para restaurantes pequenos. Mensalidade fixa, zero comissão, pagamento na entrega.

## Mapa
- `src/domain`: regras puras e schemas Zod compartilhados. Dinheiro é sempre inteiro em centavos.
- `src/server/content`: conteúdo das lojas. Hygraph quando há token; senão arquivos locais em `.data`.
- `src/server/db`: Postgres (contas, lojas, pedidos, cupons). Sem `DATABASE_URL`, usa PGlite embutido.
- `src/server/actions`: toda escrita. `src/server/queries.ts`: toda leitura do banco.
- `src/config/brand.ts`: nome, planos e preços.
- `src/components/ui`: peças de interface. Reutilize antes de criar.

## Regras
- Interface em português do Brasil, com acentos, frases curtas e verbos claros. Sem travessão longo.
- Server Component por padrão. `"use client"` só na menor folha que precisa de interação.
- `cacheComponents` está ligado: leitura de cookies, headers, params, searchParams, banco ou `new Date()` fica dentro de `<Suspense>`. Conteúdo público vem de `getStoreContent(slug)`, já com cache.
- Uma ação nunca confia em preço, dono ou papel vindos do navegador.
- Cores só pelos tokens (`bg-accent`, `text-muted`, `border-line`...), porque cada loja tem o próprio tema.
- Dica visual em botão de ícone usa `<Tooltip>`, nunca o atributo `title`. Botão de ícone tem `aria-label`.
- Alvos de toque com pelo menos 44px. Funciona a partir de 360px de largura, sem rolagem lateral.
- Um servidor por vez: o PGlite aceita um único processo em `.data/pg`.
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
