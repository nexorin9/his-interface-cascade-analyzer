import { describe, it, expect } from 'vitest';
import { buildDependencyGraph } from './dependency-builder';
import { InterfaceEvent } from '../data-loader';

describe('dependency-builder', () => {
  const sampleEvents: InterfaceEvent[] = [
    { timestamp: '2024-01-15 10:00:00', source_interface: 'A', target_interface: 'B', status: 'success', response_time_ms: 100 },
    { timestamp: '2024-01-15 10:01:00', source_interface: 'A', target_interface: 'B', status: 'success', response_time_ms: 120 },
    { timestamp: '2024-01-15 10:02:00', source_interface: 'A', target_interface: 'C', status: 'error', response_time_ms: 50 },
    { timestamp: '2024-01-15 10:03:00', source_interface: 'B', target_interface: 'C', status: 'success', response_time_ms: 80 },
    { timestamp: '2024-01-15 10:04:00', source_interface: 'B', target_interface: 'D', status: 'timeout', response_time_ms: 5000 },
    { timestamp: '2024-01-15 10:05:00', source_interface: 'C', target_interface: 'D', status: 'success', response_time_ms: 30 },
  ];

  it('should build dependency graph from events', () => {
    const graph = buildDependencyGraph(sampleEvents);

    expect(graph.nodes.size).toBe(4); // A, B, C, D
    expect(graph.total_calls).toBe(6);
    expect(graph.total_errors).toBe(4); // error/timeout events contribute to error_count of involved nodes
  });

  it('should calculate correct edge statistics', () => {
    const graph = buildDependencyGraph(sampleEvents);

    const edges = graph.adjacency_list.get('A');
    expect(edges).toBeDefined();
    expect(edges!.length).toBe(2); // A->B and A->C

    const aToB = edges!.find(e => e.target === 'B');
    expect(aToB!.call_count).toBe(2);
    expect(aToB!.avg_response_time).toBe(110); // (100+120)/2
  });

  it('should calculate correct node statistics', () => {
    const graph = buildDependencyGraph(sampleEvents);

    const nodeA = graph.nodes.get('A');
    expect(nodeA!.call_count).toBe(3); // A->B (2 times), A->C (1 time)
    expect(nodeA!.error_rate).toBeCloseTo(1/3, 2); // 1 error out of 3 calls
  });

  it('should build reverse index correctly', () => {
    const graph = buildDependencyGraph(sampleEvents);

    const incomingToC = graph.reverse_index.get('C');
    expect(incomingToC!.length).toBe(2); // A->C and B->C
  });

  it('should handle empty events', () => {
    const graph = buildDependencyGraph([]);
    expect(graph.nodes.size).toBe(0);
    expect(graph.total_calls).toBe(0);
  });
});