# ⚡ ReposCool (Backend API) — Motor de Curaduría con IA y Fastify

API REST de alto rendimiento para **ReposCool**, encargada de la gestión del catálogo de herramientas, autenticación segura de administradores, extracción automática de metadatos web (Open Graph) y enriquecimiento de contenido mediante **Google Gemini**.

🔗 **Repositorio Frontend:** [ivaaa546/frontend-reposcool](https://github.com/ivaaa546/frontend-reposcool)

---

## Características Principales

- 🚀 **API Ultrarrápida y Tipada:** Construida sobre **Fastify 5** con validación estricta de esquemas mediante **Zod** (`fastify-type-provider-zod`) y documentación interactiva con **Swagger UI**.
- 🤖 **Curaduría Asistida por IA:** Integración con **Vercel AI SDK** y **Google Gemini (`@ai-sdk/google`)** para sintetizar descripciones, clasificar categorías y sugerir etiquetas automáticamente.
- 🌐 **Scraping de Metadatos:** Extracción automática de títulos, imágenes y metadatos desde cualquier URL con `open-graph-scraper`.
- 🔐 **Seguridad y Autenticación:** Hashing de contraseñas con **Argon2** y sesiones basadas en **JWT / Cookies HTTP-Only**.
- 🗄️ **Base de Datos Serverless:** Persistencia en **Neon PostgreSQL** gestionada con **Drizzle ORM**.

---

## 🛠️ Stack Tecnológico

- **Runtime & Framework:** Node.js (ESM), TypeScript, Fastify 5
- **Base de Datos & ORM:** PostgreSQL (Neon Serverless), Drizzle ORM, Drizzle Kit
- **IA & Scraping:** Vercel AI SDK (`ai`, `@ai-sdk/google`), `open-graph-scraper`
- **Seguridad & Docs:** `@fastify/jwt`, `@fastify/cookie`, `argon2`, `@fastify/swagger-ui`, `zod`

---

## 🚀 Instalación y Puesta en Marcha

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/ivaaa546/backend-reposcool.git
   cd backend-reposcool
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   ```bash
   cp .env.example .env
   ```
   Completa tu `DATABASE_URL` (PostgreSQL / Neon), `JWT_SECRET` y la API Key de Google Gemini.

4. **Sincronizar esquema y poblar base de datos:**
   ```bash
   npm run db:push
   npm run db:seed
   ```

5. **Iniciar en modo desarrollo:**
   ```bash
   npm run dev
   ```
