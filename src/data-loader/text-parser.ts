import { InterfaceEvent } from './interfaces';

// Supported text log patterns:
// [2024-01-15 10:23:45] HIS->LIS: calling result_query, status=success, duration=120ms
// 2024-01-15 10:23:45 HIS.PACS.Reading -> HIS.LIS.Result [success] 85ms
// HIS->PACS [timeout] 2024/01/15 10:23:45 5000ms
const PATTERNS = [
  /\[?(\d{4}[-/]\d{2}[-/]\d{2}[T\s]\d{2}:\d{2}:\d{2}[^\]]*)\]?\s*(\S+?)\s*(?:->|→|=>)\s*(\S+?)\s*\[?(\w+)\]?\s*(?:duration=|elapsed=|cost=|耗时)\s*(\d+)\s*ms/i,
  /(\S+)\s*(?:->|→|=>)\s*(\S+)\s*\[(\w+)\]\s*(\d{4}[-/]\d{2}[-/]\d{2}[T\s]\d{2}:\d{2}:\d{2})\s*(\d+)\s*ms/i,
  /\[?(\d{4}[-/]\d{2}[-/]\d{2}[T\s]\d{2}:\d{2}:\d{2})\]?\s*(\S+?)\s*(?:->|→)\s*(\S+?)\s*status=(\w+)/i,
];

export function parseTextLog(content: string): InterfaceEvent[] {
  const events: InterfaceEvent[] = [];
  const lines = content.split('\n').filter(line => line.trim());

  for (const line of lines) {
    for (const pattern of PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        const [, timestamp, source, target, statusOrDuration, durationOrStatus] = match;

        // Determine which group is which based on content
        let timestampStr = timestamp;
        let sourceInterface = source;
        let targetInterface = target;
        let status: 'success' | 'timeout' | 'error';
        let responseTime = 0;

        if (durationOrStatus && /\d+/.test(durationOrStatus)) {
          // durationOrStatus is actually duration
          responseTime = parseInt(durationOrStatus, 10);
          status = normalizeStatus(statusOrDuration);
        } else {
          responseTime = parseInt(statusOrDuration || '0', 10);
          status = normalizeStatus(durationOrStatus || statusOrDuration);
        }

        events.push({
          timestamp: timestampStr,
          source_interface: sourceInterface,
          target_interface: targetInterface,
          status,
          response_time_ms: responseTime,
        });
        break;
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