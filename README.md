# La Villa Pizza

Cardápio digital da La Villa Pizza (São José de Ribamar – MA), com pedido pelo WhatsApp,
login de cliente, pontos de fidelidade e cupons.

## O que já vem pronto

- Catálogo carregado do Supabase (categorias, produtos, bordas e configurações).
- Carrinho com pizza inteira, meia pizza, borda recheada e controle de quantidade.
- Cálculo de taxa de entrega por bairro de São José de Ribamar.
- Status aberto/fechado pelo horário de Brasília.
- Checkout próprio com PIX, cartão, dinheiro, troco e resumo para WhatsApp.
- Login/cadastro de cliente por WhatsApp + senha (RPCs do Supabase).
- Área do cliente com pedidos, pontos de fidelidade e cupons.
- Painel administrativo com catálogo, pedidos e cupons.
- Tema visual isolado em `src/theme/`.

## Estrutura

```text
src/core       regras de negócio puras (sem React e sem Supabase)
src/data       Supabase, configurações, repositórios e localStorage
src/components UI genérica
src/features   cardapio, checkout, auth e admin
src/theme      CSS, variáveis, fontes e cores
```

O `src/App.tsx` apenas monta os providers e o roteador.

## Configuração

1. Copie `.env.example` para `.env.local` e preencha:

```env
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_ANON
```

`VITE_STORE_NAME`, `VITE_STORE_WHATSAPP`, `VITE_STORE_ADDRESS`, `VITE_STORE_HERO`,
`VITE_STORE_PIX` e `VITE_ADMIN_PIN` já vêm preenchidos com os dados da La Villa.
Esses valores são apenas fallbacks: depois do primeiro acesso, o que vale é o que está
na tabela `settings` (editável em `/admin` → Configurações).

2. No SQL Editor do Supabase, execute nesta ordem:

```text
supabase/01_catalog.sql
supabase/02_customers_loyalty.sql
supabase/03_seed_placeholder.sql
```

O `03_seed_placeholder.sql` é apenas um ponto de partida; o catálogo real da La Villa
vem da tabela `settings`/`products` já populada no projeto Supabase.

3. Instale e rode:

```bash
npm install
npm run dev
```

4. Acesse `/admin` para o painel. O PIN inicial da La Villa é `1234` e pode ser trocado
em Configurações. O valor de `VITE_ADMIN_PIN` só é usado quando ainda não existe uma
linha em `settings`.

## Onde trocar o visual

Tudo que é visual fica em `src/theme/`:

- `la-villa.css`: tema completo da La Villa (cores, tipografia e componentes).
- `fonts.css`: importação das fontes Fraunces e Outfit.
- `base.css`: utilitários e ajustes globais.
- `account.css`: estilos da conta do cliente, cupons e do admin.

Nenhum componente de lógica importa CSS diretamente. Para trocar o design, substitua os
arquivos dessa pasta mantendo os nomes das classes.

## Segurança

O painel de catálogo usa PIN, igual ao projeto original. Para produção, recomenda-se
trocar o PIN por Supabase Auth ou por uma RPC com sessão de administrador. As RPCs de
pedidos/cupons já validam o PIN no banco.
