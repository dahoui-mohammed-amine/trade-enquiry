# OpenRouter model shortlist for Taskora

Catalog prices checked on 26 November 2026. **GPT-6 Luna is the first model I’d evaluate for everyday enquiries.** It has a low listed rate and targets the short classification and drafting work Taskora does. **Claude Sonnet 5.5 is the quality reference** for cases where an enquiry is ambiguous or the wording of the reply matters. The comparison below uses published rates.

## Models and estimated spend

Rates are USD per million input or output tokens. A case is one analysis request. Estimates assume 1,500 input tokens and 1,200 billable output tokens per case, including any reasoning tokens. Provider rates can vary. These figures exclude cache pricing and paid features such as web search.

| Model | Input / output | 8 cases | Why include it |
| --- | ---: | ---: | --- |
| gpt-oss-120b (`openai/gpt-oss-120b`) | From $0.03 / $0.15 | $0.0018 | Very low-cost baseline for checking routine triage, structured fields and basic replies. The provider matters for price and schema support. [OpenRouter listing](https://openrouter.ai/openai/gpt-oss-120b), [provider endpoints](https://openrouter.ai/api/v1/models/openai/gpt-oss-120b/endpoints) |
| GPT-6 Luna (`openai/gpt-6-luna`) | $0.10 / $0.50 | $0.0060 | Everyday candidate for choosing urgency, service fit and a next action quickly, with a short customer reply where needed. [OpenRouter listing](https://openrouter.ai/openai/gpt-6-luna) |
| GPT-5.4 Mini (`openai/gpt-5.4-mini`) | $0.75 / $4.50 | $0.0522 | Taskora’s current model is the control. It gives the cheaper options a concrete comparison point on the same scenarios. [OpenRouter listing](https://openrouter.ai/openai/gpt-5.4-mini), [Taskora model setting](responses.mjs) |
| Claude Sonnet 5.5 (`anthropic/claude-sonnet-5.5`) | $2.00 / $10.00 | $0.1200 | Quality reference for conflicting messages, choosing when to ask a question, and clear customer-friendly wording without promises. [OpenRouter listing](https://openrouter.ai/anthropic/claude-sonnet-5.5), [Anthropic model overview](https://platform.claude.com/docs/en/models/sonnet-5-5/overview) |
| GPT-6.2 Astra (`openai/gpt-6.2-astra`) | $8.00 / $40.00 | $0.4800 | Frontier comparison point for genuinely hard disagreements. Eight calls alone would use almost the full test budget at this token assumption. [OpenRouter listing](https://openrouter.ai/openai/gpt-6.2-astra) |

All five listings advertise JSON Schema structured output. For an actual comparison, OpenRouter can filter routes to providers that support the requested parameters. This is especially relevant to gpt-oss-120b, which has multiple hosts with different prices and capabilities. [OpenRouter structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs), [provider routing](https://openrouter.ai/docs/guides/routing/provider-selection)

OpenRouter also lists `openai/gpt-oss-120b:free` at $0 for a basic smoke test when the free route is available. Free routes have separate rate limits. Use the paid model row for the like-for-like estimate. [Free model listing](https://openrouter.ai/openai/gpt-oss-120b:free), [OpenRouter limits](https://openrouter.ai/docs/api/reference/limits)

## How far $0.50 goes

Eight shared cases on the first four models means **32 calls for about $0.18**, leaving roughly **$0.32 of the test budget** at the assumed token counts. The number is an estimate based on catalog rates. Actual charges can be read in `usage.cost` and the OpenRouter Activity dashboard. Once testing is needed, a dedicated key with a **$0.50 credit limit and no reset** keeps the allowance separate from the rest of the account. OpenRouter notes that requests already in flight can finish after a budget is hit, so a sequential run with headroom is preferable. [Usage reporting](https://learn.openrouter.ai/courses/first-request/read-the-response), [key limits](https://learn.openrouter.ai/courses/first-request/create-an-api-key), [budget behavior](https://openrouter.ai/blog/tutorials/ai-agent-infinite-loop/)

For Taskora, compare the same fictional threads across the four models. Useful cases are a routine plumbing job, an active leak, loose roofing material, a job outside service scope, an unclear request, a trader waiting for the customer, a customer saying the job is finished, and a follow-up that changes the original assessment. Check the judgement first, then schema validity, whether the draft invents times or prices, response time, and actual cost. Treat a missed urgent case as a failure even if the draft reads well. [Taskora enquiry analysis rules](assistant.mjs)
