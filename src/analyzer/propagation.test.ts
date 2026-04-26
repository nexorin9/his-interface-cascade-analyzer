import { describe, it, expect } from 'vitest';
import { buildDependencyGraph } from '../graph';
import { analyzePropagation, calculateImpactScores } from './propagation';
import { InterfaceEvent } from '../data-loader';

describe('propagation', () => {
  const sampleEvents: InterfaceEvent[] = [
    { timestamp: '2024-01-15 10:00:00', source_interface: 'A', target_interface: 'B', status: 'success', response_time_ms: 100 },
    { timestamp: '2024-01-15 10:01:00', source_interface: 'A', target_interface: 'C', status: 'success', response_time_ms: 120 },
    { timestamp: '2024-01-15 10:02:00', source_interface: 'B', target_interface: 'D', status: 'error', response_time_ms: 50 },
    { timestamp: '2024-01-15 10:03:00', source_interface: 'C', target_interface: 'D', status: 'success', response_time_ms: 80 },
    { timestamp: '2024-01-15 10:04:00', source_interface: 'D', target_interface: 'E', status: 'timeout', response_time_ms: 5000 },
  ];

  it('should find all affected nodes from fault source', () => {
    const graph = buildDependencyGraph(sampleEvents);
    const result = analyzePropagation(graph, 'A');

    expect(result.fault_interface).toBe('A');
    expect(result.total_affected).toBe(4); // B, C, D, E
    expect(result.max_depth).toBe(3); // A -> B -> D -> E (depth 3)
  });

  it('should handle isolated node with no downstream', () => {
    const graph = buildDependencyGraph(sampleEvents);
    const result = analyzePropagation(graph, 'E');

    expect(result.total_affected).toBe(0);
    expect(result.max_depth).toBe(0);
  });

  it('should calculate impact scores correctly', () => {
    const graph = buildDependencyGraph(sampleEvents);
    const propagation = analyzePropagation(graph, 'A');
    const scored = calculateImpactScores(graph, propagation);

    expect(scored.length).toBe(4);
    // E should have highest score (most downstream)
    expect(scored[0].node_id).toBe('E');
    expect(scored[0].impact_score).toBeGreaterThan(0);
  });

  it('should handle empty graph', () => {
    const graph = buildDependencyGraph([]);
    const result = analyzePropagation(graph, 'Unknown');
    expect(result.total_affected).toBe(0);
  });
});