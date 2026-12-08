// /health body. Shows whether a key is set, never the key itself.
export function healthReport({env, metrics, startedAt, now}) {
  return {
    status: 'ok',
    version: env.GIT_SHA || env.VERCEL_GIT_COMMIT_SHA || 'dev',
    llmConfigured: Boolean(env.ANTHROPIC_API_KEY),
    uptimeSeconds: Math.floor((now - startedAt) / 1000),
    metrics,
  };
}
