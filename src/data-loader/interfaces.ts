// Interface event data structure for HIS interface logs
export interface InterfaceEvent {
  timestamp: string;
  source_interface: string;
  target_interface: string;
  status: 'success' | 'timeout' | 'error';
  response_time_ms: number;
  error_code?: string;
}

export interface ParsedResult {
  events: InterfaceEvent[];
  errors: string[];
  format: 'json' | 'csv' | 'text';
  total_lines: number;
  parsed_lines: number;
}