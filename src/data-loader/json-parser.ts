import { InterfaceEvent } from './interfaces';

export function parseJsonLog(content: string): InterfaceEvent[] {
  const events: InterfaceEvent[] = [];

  // Handle both array format and newline-separated JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    // Try parsing as newline-separated JSON
    const lines = content.split('\n').filter(line => line.trim());
    parsed = lines.map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    }).filter(Boolean);
  }

  const items = Array.isArray(parsed) ? parsed : [parsed];

  for (const item of items) {
    if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      // Support multiple field naming conventions
      const event: InterfaceEvent = {
        timestamp: String(obj.timestamp || obj.time || obj.ts || ''),
        source_interface: String(obj.source_interface || obj.source || obj.from || obj.src || ''),
        target_interface: String(obj.target_interface || obj.target || obj.to || obj.dst || ''),
        status: normalizeStatus(String(obj.status || obj.result || '')),
        response_time_ms: Number(obj.response_time_ms || obj.response_time || obj.duration || obj.elapsed || 0),
        error_code: obj.error_code ? String(obj.error_code) : undefined
      };

      if (event.source_interface && event.target_interface) {
        events.push(event);
      }
    }
  }

  return events;
}

function normalizeStatus(status: string): 'success' | 'timeout' | 'error' {
  const lower = status.toLowerCase();
  if (lower.includes('timeout') || lower.includes('超时')) return 'timeout';
  if (lower.includes('error') || lower.includes('fail') || lower.includes('错误') || lower.includes('失败')) return 'error';
  return 'success';
}