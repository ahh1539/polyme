import { loadEnvConfig } from '@next/env';

loadEnvConfig(process.cwd());

function safeError(error: unknown) {
  if (!(error instanceof Error)) return { message: String(error) };

  const cause = error.cause instanceof Error
    ? { name: error.cause.name, message: error.cause.message }
    : undefined;

  return {
    name: error.name,
    message: error.message,
    ...(cause ? { cause } : {}),
  };
}

async function main() {
  const { generateCharacterDraft } = await import('../lib/ai/service');
  const prompt = process.argv.slice(2).join(' ').trim()
    || 'A retired lighthouse keeper with steady footwork, practical strength, and a comical fear of seagulls';
  const result = await generateCharacterDraft({
    prompt,
    mode: 'create',
  });

  console.log(JSON.stringify({
    ok: true,
    provider: result.provider,
    concept: result.draft.concept,
    name: result.draft.config.quick.name,
    age: result.draft.config.quick.age,
    heightCm: result.draft.config.quick.heightCm,
    melo: result.evaluation.melo.score,
  }, null, 2));
}

try {
  await main();
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: safeError(error) }, null, 2));
  process.exitCode = 1;
}
