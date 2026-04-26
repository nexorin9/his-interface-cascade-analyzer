import { describe, it, expect } from 'vitest';
import { buildDependencyGraph } from '../graph';
import { generateVisualizationData } from './graph-data';
import { InterfaceEvent } from '../data-loader';

describe('graph-data', () => {
  const sampleEvents: InterfaceEvent[] = [
    { timestamp: '2024-01-15 10:00:00', source_interface: 'A', target_interface: 'B', status: 'success', response_time_ms: 100 },
    { timestamp: '2024-01-15 10:01:00', source_interface: 'A', target_interface: 'C', status: 'error', response_time_ms: 120 },
    { timestamp: '2024-01-15 10:02:00', source_interface: 'B', target_interface: 'D', status: 'success', response_time_ms: 50 },
    { timestamp: '2024-01-15 10:03:00', source_interface: 'C', target_interface: 'D', status: 'success', response_time_ms: 80 },
    { timestamp: '2024-01-15 10:04:00', source_interface: 'D', target_interface: 'E', status: 'timeout', response_time_ms: 5000 },
  ];

  it('should generate visualization data with correct structure', () => {
    const graph = buildDependencyGraph(sampleEvents);
    const result = generateVisualizationData(graph);

    expect(result.nodes.length).toBe(5);
    expect(result.edges.length).toBe(5);
    expect(result.categories.length).toBe(4);
  });

  it('should mark fault source correctly', () => {
    const graph = buildDependencyGraph(sampleEvents);
    const result = generateVisualizationData(graph, { fault_interface: 'A', affected_nodes: [], max_depth: 0, total_affected: 0 });

    const faultNode = result.nodes.find(n => n.id === 'A');
    expect(faultNode?.category).toBe('fault_source');
  });

  it('should calculate symbol sizes based on call count', () => {
    const graph = buildDependencyGraph(sampleEvents);
    const result = generateVisualizationData(graph);

    const nodeA = result.nodes.find(n => n.id === 'A');
    expect(nodeA!.symbolSize).toBeGreaterThan(0);
  });

  it('should handle empty graph', () => {
    const graph = buildDependencyGraph([]);
    const result = generateVisualizationData(graph);

    expect(result.nodes.length).toBe(0);
    expect(result.edges.length).toBe(0);
  });
});