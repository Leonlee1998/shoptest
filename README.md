# Shoptest Ecommerce Starter

Production-oriented baseline architecture:

- Frontend: Next.js 14 App Router
- Admin: React Admin at `/admin`
- Backend: Next.js Route Handlers in `/app/api`
- Database: PostgreSQL (Neon-ready)
- ORM: Prisma
- Auth: Auth.js + JWT session strategy
- Storage: S3-compatible Cloudflare R2

## Project Structure

```text
/app
/app/(storefront)
/app/admin
/app/api
/components
/lib
/prisma
/services
/utils
/types
```

## Quick Start

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment:

   ```bash
   cp .env.example .env
   ```

3. Generate Prisma client:

   ```bash
   npm run prisma:generate
   ```

4. Run development server:

   ```bash
   npm run dev
   ```
