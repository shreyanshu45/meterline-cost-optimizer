# Architecture

```mermaid
flowchart LR
  U[Visitor] --> F[React workload form]
  F -->|Plain-English text| I[/api/intake]
  I -->|JSON| V[Zod schema]
  V --> F
  F --> E[Deterministic cost engine]
  E --> R[Report store]
  R --> P[/r/:id public page]
  R --> O[/api/og/:id]
  F -->|Email + report| L[/api/reports]
  L --> S[Supabase / memory]
  L --> M[Resend]
```

## Data flow

Plain-English input is capped at 4,000 characters and sent only to a server route. A structured OpenAI response is validated with Zod. No cost is calculated until the user reviews and edits the extracted lines. Cost calculations use static model and quality data. Reports are stored with public fields only.

## Stack choice

TypeScript and Next.js were chosen for server routes, public share URLs, server-rendered metadata, and one deployment. React provides reviewable form state, Tailwind provides a maintainable responsive UI, Zod validates untrusted AI output, and Vitest tests deterministic logic.

## Cost and latency bounds

The intake endpoint allows 10 requests per IP per minute, 4,000 input characters, a 12-second model timeout, and a hard $5 rolling-daily estimated spend cap. It fails to manual mode. The cost engine performs no network calls and is bounded by 10 workload lines.

## Scaling to 10,000 reports/day

Move report storage to one Supabase Postgres table with UUID indexes and RLS; cache public report reads; add CDN caching for OG images; queue transactional email; add Redis for distributed rate limits and LLM spend accounting; and make the OpenAI intake call asynchronous or configurable for provider failover.
