# Meterline Cost Optimizer

Meterline is a free web app that helps engineers and founders find cheaper model choices and missing pricing levers for their LLM workloads. It turns plain-English descriptions or structured usage estimates into an explainable, shareable cost report.

## Screenshots

- Screenshot 1: workload intake — add once deployed.
- Screenshot 2: cost report — add once deployed.
- Screenshot 3: public share view — add once deployed.

[Demo video](#) will be added after the deployed walkthrough is recorded.

## Decisions

1. **Next.js App Router:** server routes protect AI keys and generated reports while React provides a responsive form.
2. **Deterministic cost math:** model quality and prices are data; AI only extracts input.
3. **Public report IDs:** reports omit email and company fields and use an Open Graph route.
4. **Graceful AI fallback:** invalid JSON, timeout, missing key, and rate limits leave the manual form usable.
5. **In-memory plus Supabase:** a report works locally and persists in Supabase when deployment variables are configured.

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm start
```

Environment variables:

- `OPENAI_API_KEY`: server-only OpenAI key for plain-English intake.
- `OPENAI_INTAKE_MODEL`: optional; defaults to `gpt-5-nano`.
- `SUPABASE_URL`: optional; report persistence endpoint.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key for the `reports` table.
- `RESEND_API_KEY`: optional transactional email key.
- `RESEND_FROM`: optional verified sender.
- `NEXT_PUBLIC_APP_URL`: public deployment URL.

Deploy on Vercel, set these variables in the deployment settings, and keep every secret server-only. The live URL will be added here after deployment.
