import * as fs from 'fs';
import { InterfaceEvent, ParsedResult } from './interfaces';
import { parseJsonLog } from './json-parser';
import { parseCsvLog } from './csv-parser';
import { parseTextLog } from './text-parser';

export { InterfaceEvent, ParsedResult } from './interfaces';

export type LogFormat = 'json' | 'csv' | 'text' | 'auto';

function detectFormat(content: string): LogFormat {
  const trimmed = content.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // Not valid JSON, check if it's newline-separated JSON
      const lines = trimmed.split('\n');
      if (lines.length > 1) {
        try {
          JSON.parse(lines[0]);
          return 'json';
        } catch {
          // Not JSON
        }
      }
    }
  }
  // Check for CSV header
  const firstLine = trimmed.split('\n')[0];
  if (firstLine.includes(',') && (firstLine.toLowerCase().includes('timestamp') || firstLine.toLowerCase().includes('source'))) {
    return 'csv';
  }
  return 'text';
}

export function parseLog(content: string, format?: LogFormat): ParsedResult {
  const detectedFormat = format === 'auto' || !format ? detectFormat(content) : format;
  const actualFormat = format === 'auto' ? detectedFormat : (format || detectedFormat);

  let events: InterfaceEvent[] = [];
  let errors: string[] = [];

  switch (actualFormat) {
    case 'json':
      events = parseJsonLog(content);
      break;
    case 'csv':
      events = parseCsvLog(content);
      break;
    case 'text':
      events = parseTextLog(content);
      break;
  }

  const totalLines = content.split('\n').length;

  return {
    events,
    errors,
    format: actualFormat === 'auto' ? 'json' : actualFormat,
    total_lines: totalLines,
    parsed_lines: events.length
  };
}

export function loadLogFile(filePath: string, format?: LogFormat): ParsedResult {
  const content = fs.readFileSync(filePath, 'utf-8');
  return parseLog(content, format);
}

export function loadLogFromStdin(format?: LogFormat): ParsedResult {
  const content = fs.readFileSync(0, 'utf-8');
  return parseLog(content, format);
}