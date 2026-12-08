// Validates one LLM reply. Only results that pass reach the user.
export const KINDS = ['answer', 'summary', 'guide'];
export const MAX_TITLE = 200;

export function validateResult(data) {
  if (!data || typeof data !== 'object' || !KINDS.includes(data.kind)) return {ok: false, reason: 'bad_kind'};
  const title = typeof data.titleLine === 'string' ? data.titleLine.trim() : '';
  if (!title) return {ok: false, reason: 'empty_title'};
  if (title.length > MAX_TITLE) return {ok: false, reason: 'title_too_long'};
  if (typeof data.explanation !== 'string') return {ok: false, reason: 'bad_explanation'};
  const explanation = data.kind === 'guide' ? '' : data.explanation.trim();
  return {ok: true, value: {kind: data.kind, titleLine: title, explanation}};
}
