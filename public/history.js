// Recent answers kept in the browser. When the server can only give the fallback,
// an earlier answer for the same page (same fingerprint) is shown instead.
import {changed} from './vision.js';

export const MAX_HISTORY = 20;

export function remember(history, frame, data) {
  if (!data || data.kind === 'guide' || data.source === 'fallback') return history;
  return [...history, {frame, data}].slice(-MAX_HISTORY);
}

export function recall(history, frame, isChanged = changed) {
  for (let i = history.length - 1; i >= 0; i--) {
    if (!isChanged(history[i].frame, frame)) return history[i].data;
  }
  return null;
}
