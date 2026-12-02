# FinançasLar

Aplicação stateless para controle financeiro residencial e alertas de mercado, com **backend Spring Boot (Java 21+ / PostgreSQL)** e **frontend Angular**, preparados para deploy separado.

## Estrutura

- `backend/` — API REST stateless com Spring Security + JWT, PostgreSQL (JPA) e integração de indicadores/cotações (`AwesomeAPI`, `BrasilAPI` e `brapi.dev`).
- `frontend/` — Aplicação Angular SPA com paleta de cores e layout contínuo das telas de login/cadastro.

## Configuração do Backend

1. Crie `backend/.env` baseado em `backend/.env.example`:
   - `DB_URL`, `DB_USER`, `DB_PASSWORD` — conexão PostgreSQL
   - `JWT_SECRET` — chave HMAC-SHA256 (>= 32 bytes)
   - `CORS_ALLOWED_ORIGINS` — origens permitidas separadas por vírgula (ex.: `http://localhost:4200,https://app.seudominio.com`)
   - `BRAPI_TOKEN` *(opcional)* — token da brapi.dev para consultar tickers além dos gratuitos (`PETR4`, `VALE3`, `ITUB4`, `MGLU3`)
   - `PORT` *(opcional, padrão `8080`)*

2. Executar localmente:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

### Deploy do Backend no Render

O projeto já inclui [render.yaml](render.yaml), [backend/Dockerfile](backend/Dockerfile) e [backend/.dockerignore](backend/.dockerignore):

1. No painel do Render, crie um novo **Blueprint** (usando `render.yaml`) ou um **Web Service** com **Root Directory** `backend` e **Runtime** `Docker`.
2. Preencha as variáveis de ambiente:
   - `DB_URL`, `DB_USER`, `DB_PASSWORD` (PostgreSQL Neon)
   - `JWT_SECRET` (gerada automaticamente pelo Blueprint ou definida manualmente)
   - `CORS_ALLOWED_ORIGINS` (URL do frontend na Vercel, sem `/` no final)
   - `BRAPI_TOKEN` *(opcional)*
3. Healthcheck configurado em `/api/health`.

## Configuração do Frontend (Deploy Separado)

Em desenvolvimento (`ng serve` / `npm start`), o frontend aponta para `http://localhost:8080` via `frontend/src/environments/environment.development.ts`.

Para produção com deploy separado do backend, você pode definir a URL da API de duas formas:
1. Antes do build, em `frontend/src/environments/environment.ts` (`apiUrl`).
2. Em runtime (sem rebuildar), editando `public/config.js` (ou `config.js` no servidor estático):
   ```js
   window.__FINANCASLAR_CONFIG__ = {
     apiUrl: 'https://api.seudominio.com'
   };
   ```

Para rodar localmente:
```bash
cd frontend
npm install --legacy-peer-deps
npm start
```
