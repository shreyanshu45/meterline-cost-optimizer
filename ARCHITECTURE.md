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
  L --> S[Firebase Firestore / memory]
  L --> M[Resend]
```

## Data flow

Plain-English input is capped at 4,000 characters and sent only to a server route. A structured Gemini response is validated with Zod. No cost is calculated until the user reviews and edits the extracted lines. Cost calculations use static model and quality data. Reports are stored with public fields only.

## Stack choice

TypeScript and Next.js were chosen for server routes, public share URLs, server-rendered metadata, and one deployment. React provides reviewable form state, Tailwind provides a maintainable responsive UI, Zod validates untrusted AI output, and Vitest tests deterministic logic.

## Cost and latency bounds

The Gemini SDK is called only inside `/api/intake` with the API key held in server environment variables. The endpoint allows 10 requests per IP per minute, rejects prompts over 4,000 characters, applies a 12-second timeout, and reserves $0.02 per call toward a hard $5 rolling-daily estimated spend cap. It rejects invalid or unknown model/provider combinations through Zod and fails back to manual mode. The cost engine performs no network calls and is bounded by 10 workload lines.

## Scaling to 10,000 reports/day

Move report storage to one Firestore collection with indexed report IDs; cache public report reads; add CDN caching for OG images; queue transactional email; add Redis for distributed rate limits and LLM spend accounting; and make the Gemini intake call asynchronous or configurable for provider failover.
