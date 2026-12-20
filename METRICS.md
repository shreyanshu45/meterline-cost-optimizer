# Metrics

The North Star metric is **qualified saved reports per month**: reports that users save and whose modeled monthly savings are at least $50 or $1,000 for a Meterline conversation. It fits a lead-generation tool because occasional use and downstream report quality matter more than repeat sessions.

Input metrics:
1. Report completion rate: percentage of visitors who calculate at least one line.
2. High-savings email/save rate: percentage of reports above $1,000 that capture an email.
3. Call booking rate: percentage of high-savings saves that book a Meterline conversation.

Instrument first:
- workload start and completion events;
- line count and task distribution;
- reported monthly and annual savings buckets;
- AI success, fallback, timeout, and invalid-schema rates;
- save, email, public-share, and call-booking events.

Direction change when report completion is under 25% for two weeks, high-savings save rate is under 5%, or public report sharing creates fewer than 10% incremental visits for 30 days. Those thresholds indicate a trust or workflow problem rather than a traffic problem.
