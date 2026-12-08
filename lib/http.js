// Small request helpers that never throw, so one bad request cannot crash the server.
export function pathOf(url) {
  if (typeof url !== 'string' || !url) return '/';
  return url.split('?')[0];
}

export async function readJson(body, limit) {
  const parts = [];
  let size = 0;
  try {
    for await (const chunk of body) {
      size += chunk.length;
      if (size > limit) return {ok: false, status: 413};
      parts.push(chunk);
    }
  } catch {
    return {ok: false, status: 400};
  }
  try {
    return {ok: true, body: JSON.parse(Buffer.concat(parts).toString() || '{}')};
  } catch {
    return {ok: false, status: 400};
  }
}
