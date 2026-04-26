import { describe, it, expect } from 'vitest';
import { parseLog } from './index';

describe('data-loader', () => {
  describe('JSON parsing', () => {
    it('should parse JSON array format', () => {
      const content = JSON.stringify([
        {
          timestamp: '2024-01-15 10:23:45',
          source_interface: 'HIS.PACS.Reading',
          target_interface: 'HIS.LIS.Result',
          status: 'success',
          response_time_ms: 120
        },
        {
          timestamp: '2024-01-15 10:23:46',
          source_interface: 'HIS.LIS.Result',
          target_interface: 'HIS.EMR.Record',
          status: 'error',
          response_time_ms: 50,
          error_code: 'E001'
        }
      ]);

      const result = parseLog(content, 'json');
      expect(result.events).toHaveLength(2);
      expect(result.events[0].source_interface).toBe('HIS.PACS.Reading');
      expect(result.events[0].status).toBe('success');
      expect(result.events[1].status).toBe('error');
    });

    it('should parse newline-separated JSON', () => {
      const content = [
        JSON.stringify({ timestamp: '2024-01-15 10:23:45', source_interface: 'A', target_interface: 'B', status: 'success', response_time_ms: 100 }),
        JSON.stringify({ timestamp: '2024-01-15 10:23:46', source_interface: 'B', target_interface: 'C', status: 'error', response_time_ms: 50 })
      ].join('\n');

      const result = parseLog(content, 'json');
      expect(result.events).toHaveLength(2);
    });
  });

  describe('CSV parsing', () => {
    it('should parse CSV format', () => {
      const content = [
        'timestamp,source_interface,target_interface,status,response_time_ms',
        '2024-01-15 10:23:45,HIS.PACS.Reading,HIS.LIS.Result,success,120',
        '2024-01-15 10:23:46,HIS.LIS.Result,HIS.EMR.Record,error,50'
      ].join('\n');

      const result = parseLog(content, 'csv');
      expect(result.events).toHaveLength(2);
      expect(result.events[0].source_interface).toBe('HIS.PACS.Reading');
      expect(result.events[1].status).toBe('error');
    });
  });

  describe('text parsing', () => {
    it('should parse text format with arrow notation', () => {
      const content = [
        '[2024-01-15 10:23:45] HIS.PACS.Reading -> HIS.LIS.Result [success] duration=120ms',
        '2024-01-15 10:23:46 HIS.LIS.Result -> HIS.EMR.Record [error] 50ms'
      ].join('\n');

      const result = parseLog(content, 'text');
      expect(result.events.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('auto format detection', () => {
    it('should auto-detect JSON format', () => {
      const content = JSON.stringify([{ timestamp: '2024-01-15', source_interface: 'A', target_interface: 'B', status: 'success', response_time_ms: 100 }]);
      const result = parseLog(content, 'auto');
      expect(result.format).toBe('json');
    });

    it('should auto-detect CSV format', () => {
      const content = 'timestamp,source_interface,target_interface,status,response_time_ms\n2024-01-15,A,B,success,100';
      const result = parseLog(content, 'auto');
      expect(result.format).toBe('csv');
    });
  });
});