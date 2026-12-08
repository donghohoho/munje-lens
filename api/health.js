import {metrics, startedAt} from './_runtime.js';
import {healthReport} from '../lib/health.js';

export default function health(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(healthReport({env: process.env, metrics, startedAt, now: Date.now()}));
}
