export const model = 'gpt-5.4-mini';

export class OpenAIError extends Error {
  constructor(status) {
    super(`OpenAI returned HTTP ${status}`);
    this.status = status;
  }
}

export async function requestResponse(apiKey, input, signal, fetchResponse = fetch) {
  const response = await fetchResponse('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
    body: JSON.stringify({ model, store: false, ...input }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new OpenAIError(response.status);
  }

  const result = await response.json();
  if (result.status !== 'completed') throw new Error('Model response incomplete');
  const content = result.output.filter(item => item.type === 'message').flatMap(item => item.content);
  if (content.some(item => item.type === 'refusal')) throw new Error('Model did not analyse this enquiry');
  return content.filter(item => item.type === 'output_text').map(item => item.text).join('');
}

export async function requestStructured({ apiKey, instructions, input, name, properties, signal, fetchResponse }) {
  const output = await requestResponse(apiKey, {
    instructions,
    input: JSON.stringify(input),
    reasoning: { effort: 'low' },
    max_output_tokens: 1200,
    text: {
      format: {
        type: 'json_schema',
        name,
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          properties,
          required: Object.keys(properties),
        },
      },
    },
  }, signal, fetchResponse);

  const result = JSON.parse(output);
  for (const [key, schema] of Object.entries(properties)) {
    if (typeof result[key] !== 'string' || (schema.enum && !schema.enum.includes(result[key]))) {
      throw new Error(`Invalid model field: ${key}`);
    }
  }
  return Object.fromEntries(Object.keys(properties).map(key => [key, result[key].trim().slice(0, 1000)]));
}
