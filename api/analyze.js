import {service, clientOf} from './_runtime.js';

export default async function analyze(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({error: 'POST 요청이 필요합니다.'});
  const result = await service.handle(req.body, {client: clientOf(req)});
  if (result.model) res.setHeader('X-Analysis-Model', result.model);
  return res.status(result.status).json(result.body);
}
