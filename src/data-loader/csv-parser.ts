import Papa from 'papaparse';
import { InterfaceEvent } from './interfaces';

export function parseCsvLog(content: string): InterfaceEvent[] {
  const events: InterfaceEvent[] = [];

  const result = Papa.parse(content, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header: string) => header.trim().toLowerCase()
  });

  for (const row of result.data as Record<string, string>[]) {
    const event: InterfaceEvent = {
      timestamp: row.timestamp || row.time || row.ts || row.date || '',
      source_interface: row.source_interface || row.source || row.from || row.src || '',
      target_interface: row.target_interface || row.target || row.to || row.dst || '',
      status: normalizeStatus(row.status || row.result || ''),
      response_time_ms: parseInt(row.response_time_ms || row.response_time || row.duration || row.elapsed || '0', 10),
      error_code: row.error_code || undefined
    };

    if (event.source_interface && event.target_interface) {
      events.push(event);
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