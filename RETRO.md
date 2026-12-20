# Retrospective

## 1. Hardest bug

The hardest implementation risk was keeping caching, batch, routing, and committed pricing from compounding the same base twice. I suspected that separately subtracting each percentage would be misleading. I first traced the engine on a known sample and found that the downgrade baseline, cache baseline, batch baseline, and routing baseline could be misread. I fixed it by documenting and implementing an explicit order: downgrade, caching, batch, routing, committed capacity. Each lever receives the cost remaining after the previous lever, and tests assert that the lever contributions do not reuse a saving as a second independent base.

## 2. Decision reversed

I initially considered making the LLM classify quality tiers and choose models. I reversed that after recognizing that model recommendations can be audited only if the math remains deterministic. AI now extracts line values only. Public benchmark and provider evidence remain in static model-tier and pricing files.

## 3. Intake prompt evolution

An early version was likely to answer with natural prose and guessed model names. The broken input was a description such as “we process customer tickets nightly on Claude.” The first response should have been a clean JSON object but prose made it hard to validate. I changed the prompt to provide the exact JSON shape, allowed enum values, valid model IDs, zero temperature, and Zod validation. Every result with invalid data falls back to the manual form.

## 4. AI coding tools

I used GitHub Copilot in VS Code to scaffold, reason about the cost engine, create tests, and produce documentation. I did not trust it with published prices or quality rankings; I checked external official pages and kept those values auditable. It was wrong once in suggesting that a Next.js package script could use shell `&&` chaining in a Windows PowerShell context. I caught that and replaced it with compatible commands. I also kept AI out of deterministic cost and recommendation math. The required plain-English feature uses Google Gemini through a server route so it can run within a free-tier API account.

## 5. Self-rating

- **Discipline: 7/10.** The initial implementation and documentation began immediately, but the build is not yet complete across an entire six-day calendar.
- **Code quality: 8/10.** The core is typed and tested, while external Firebase and email configuration remain deployment tasks.
- **Design sense: 7/10.** The main flows are clear and responsive, but screenshot and visual QA remain.
- **Problem-solving: 8/10.** The app separates AI extraction from auditable calculations and handles AI failure.
- **Product thinking: 8/10.** The public report, lead capture, high-savings CTA, honest low-savings state, and growth loop are explicit.
