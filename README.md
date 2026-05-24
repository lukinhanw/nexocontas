# NexoContas

Sistema de gerenciamento de lembretes de contas com envio automático de e-mails.

## Requisitos

- [Node.js](https://nodejs.org) v18+
- npm v9+

## Instalação

```bash
# 1. Dependências raiz
npm install

# 2. Dependências do servidor
cd server && npm install && cd ..

# 3. Dependências do cliente
cd client && npm install && cd ..
```

## Configuração

Copie o arquivo de exemplo e ajuste se necessário:

```bash
cp .env.example server/.env
cp client/.env.example client/.env
```

> As configurações de SMTP também podem ser feitas pela interface em **Configurações**.

### Variáveis do cliente

No arquivo `client/.env`:

- `VITE_API_URL`: URL completa da API usada pelo build (ex.: `http://SEU_HOST:3001/api`)
- `VITE_CLIENT_PORT`: porta do Vite no desenvolvimento (ex.: `5173`)
- `VITE_DEV_API_TARGET`: alvo do proxy `/api` no `npm run dev` (ex.: `http://127.0.0.1:3001`)

Exemplos comuns:

- Mesmo host com backend na porta 3001: `VITE_API_URL=http://SEU_HOST:3001/api`
- Com reverse proxy no mesmo host/porta: `VITE_API_URL=/api`

## Executar

```bash
# Inicia servidor (porta 3001) + cliente (porta 5173) simultaneamente
npm run dev
```

Acesse: **http://localhost:5173**

Login padrão: `admin` / `admin123` *(altere após o primeiro acesso)*

## Build para produção

```bash
npm run build
# Serve o build com o Express
npm run start
```

## Estrutura

```
NexoContas/
├── client/          React + Vite + Tailwind + shadcn/ui
├── server/          Express + SQLite (better-sqlite3)
│   └── data/        contas.sqlite (criado automaticamente)
├── package.json     scripts raiz (concurrently)
└── .env.example
```

## Dados iniciais (seed automático)

O banco é populado automaticamente na primeira execução com:
- 6 Servidores (Flussonic, XUI, Contabo, etc.)
- 1 Domínios (Spaceship)
- 6 Streaming (ZappingTV, Sky, Disney+, ITTV, Globoplay, Vivo)
- Total: **R$ 2.820,60/mês**

## Lembretes por e-mail

Configure o SMTP em **Configurações** e use **Testar e-mail** para validar.  
O cron roda todo dia às **08:00** e envia e-mail para as contas que vencem no número de dias configurado.
