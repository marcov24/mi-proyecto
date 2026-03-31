export default function validatePayload(data) {
  if (!data || typeof data !== 'object') return false;
  if (typeof data.timestamp !== 'string') return false;
  if (typeof data.sensor !== 'string') return false;
  if (typeof data.valor !== 'number') return false;
  return true;
}
