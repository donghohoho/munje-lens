// In-memory counters exposed by /health. Reset when the process restarts.
export function createMetrics() {
  return {requests: 0, rejected: 0, limited: 0, llmCalls: 0, llmFailures: 0, discarded: 0, fallbacks: 0, reasons: {}};
}
