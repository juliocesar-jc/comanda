# Comanda

**Quem comanda é você.** Loja própria de delivery, retirada e mesa para restaurantes pequenos, com mensalidade fixa e zero comissão por pedido.

A Comanda é um SaaS multi-loja: cada restaurante ganha uma loja com a própria marca e um painel para cuidar de pedidos, cardápio e aparência. O conteúdo fica no Hygraph, mas o lojista nunca precisa saber disso.

## O que tem

**Para o cliente**
- Loja com cores, letras, cantos e três formatos de cardápio definidos por cada restaurante
- Adicionais, observações, cupons e carrinho em forma de comanda
- Pedido como visitante ou com conta, e acompanhamento por link
- Pedido na mesa por QR Code

**Para o lojista**
- Quadro de pedidos por etapa, com aviso sonoro, troco, WhatsApp e impressão em 80 mm
- Editor de cardápio, fotos, promoções, banners e seções da página
- Taxa, pedido mínimo e prazo por bairro
- Cupons e relatórios de vendas

**Para quem opera a plataforma**
- Lojas, planos, situação da assinatura e receita mensal

O pagamento acontece na entrega, na retirada ou na mesa. Ainda não há pagamento online.

## Rodar no seu computador

Precisa do Node 22 ou mais novo. Não precisa de conta em nenhum serviço: sem chaves, o app usa um Postgres embutido e guarda o conteúdo em arquivos locais.

```bash
npm install
npm run dev
```

Abra http://localhost:3000. Os dados de demonstração são criados na primeira execução. A senha de todos é `comanda-demo`.

| Quem | E-mail | Onde |
| --- | --- | --- |
| Lojista, Brasa Burger | `demo@comanda.test` | `/painel` |
| Lojista, Forno da Vila | `forno@comanda.test` | `/painel` |
| Lojista, Tigela Clara | `tigela@comanda.test` | `/painel` |
| Operação da plataforma | `operacao@comanda.test` | `/operacao` |

Para recomeçar do zero, pare o servidor e apague a pasta `.data`.

## Como funciona

| Dado | Onde fica | Por quê |
| --- | --- | --- |
| Loja, tema, cardápio, banners | Hygraph | Muito lido e pouco alterado: ideal para cache |
| Contas, pedidos, cupons, assinaturas | Postgres | Precisa de transação, unicidade e privacidade |

- **Rapidez:** a página da loja é pré-renderizada e fica em cache por loja. Salvar no painel invalida só aquela loja. Apenas o que muda a cada visita, como aberto ou fechado, chega por streaming.
- **Preço confiável:** o navegador envia só ids e quantidades. O servidor recalcula tudo com a mesma função que mostra o total na tela.
- **Pedido único:** cada tentativa de envio leva uma chave, então clicar duas vezes ou perder a conexão não duplica o pedido.
- **Isolamento:** toda escrita do painel parte da loja da pessoa logada. Um id de outra loja nunca é encontrado.

Código: `src/domain` (regras puras), `src/server` (dados e ações), `src/app` (telas), `src/components/ui` (peças de interface).

## Testes

```bash
npm test                                # regras, conteúdo, pedidos e isolamento
npm run build && npm run test:e2e       # compra, painel e operação no navegador
npm run typecheck && npm run lint
```

## Publicar

1. Copie `.env.example` para `.env.local` e preencha. Em produção, `BETTER_AUTH_SECRET` e `NEXT_PUBLIC_APP_URL` são obrigatórios.
2. **Postgres:** defina `DATABASE_URL` e rode `npm run db:migrate`. Sem isso, em hospedagem serverless os pedidos e contas somem quando o servidor reinicia.
3. **Hygraph:** defina `HYGRAPH_ENDPOINT` e `HYGRAPH_TOKEN`, um token com leitura e escrita de conteúdo.
4. **Google:** defina `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET`. Sem eles, o botão não aparece.
5. Crie sua conta no site e dê a ela o papel de operação: `npx tsx scripts/grant-admin.ts voce@email.com`.

Nome, planos e preços ficam em `src/config/brand.ts`.

## Limites desta versão

- Uma loja por conta e sem recuperação de senha por e-mail
- Mensalidade ativada manualmente em `/operacao`
- Sem domínio próprio por loja
- O painel consulta novos pedidos a cada 6 segundos

## Tecnologias

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Hygraph, Postgres com Drizzle, Better Auth, Zod, Vitest e Playwright.
