import { InterfaceEvent } from '../data-loader';
import { DependencyGraph, GraphNode, GraphEdge, AdjacencyList, ReverseIndex } from './types';

export function buildDependencyGraph(events: InterfaceEvent[]): DependencyGraph {
  const nodes = new Map<string, GraphNode>();
  const adjacency_list: AdjacencyList = new Map();
  const reverse_index: ReverseIndex = new Map();

  // Aggregate call statistics
  const edgeStats = new Map<string, { call_count: number; total_response_time: number; error_count: number }>();
  const nodeStats = new Map<string, { call_count: number; total_response_time: number; error_count: number }>();

  for (const event of events) {
    const { source_interface, target_interface, status, response_time_ms } = event;

    // Update edge stats
    const edgeKey = `${source_interface}->${target_interface}`;
    const existing = edgeStats.get(edgeKey) || { call_count: 0, total_response_time: 0, error_count: 0 };
    edgeStats.set(edgeKey, {
      call_count: existing.call_count + 1,
      total_response_time: existing.total_response_time + response_time_ms,
      error_count: existing.error_count + (status === 'error' || status === 'timeout' ? 1 : 0)
    });

    // Update node stats (for both source and target)
    for (const nodeId of [source_interface, target_interface]) {
      const nodeStat = nodeStats.get(nodeId) || { call_count: 0, total_response_time: 0, error_count: 0 };
      nodeStats.set(nodeId, {
        call_count: nodeStat.call_count + 1,
        total_response_time: nodeStat.total_response_time + (nodeId === source_interface ? response_time_ms : 0),
        error_count: nodeStat.error_count + (status === 'error' || status === 'timeout' ? 1 : 0)
      });
    }
  }

  // Build nodes
  for (const [nodeId, stats] of nodeStats) {
    const node: GraphNode = {
      id: nodeId,
      name: nodeId,
      call_count: stats.call_count,
      avg_response_time: stats.total_response_time / stats.call_count,
      error_count: stats.error_count,
      error_rate: stats.error_count / stats.call_count,
      incoming_edges: 0,
      outgoing_edges: 0
    };
    nodes.set(nodeId, node);
  }

  // Build edges and adjacency list
  for (const [edgeKey, stats] of edgeStats) {
    const [source, target] = edgeKey.split('->');
    const edge: GraphEdge = {
      source,
      target,
      call_count: stats.call_count,
      avg_response_time: stats.total_response_time / stats.call_count,
      error_count: stats.error_count
    };

    // Add to adjacency list
    if (!adjacency_list.has(source)) {
      adjacency_list.set(source, []);
    }
    adjacency_list.get(source)!.push(edge);

    // Add to reverse index
    if (!reverse_index.has(target)) {
      reverse_index.set(target, []);
    }
    reverse_index.get(target)!.push(edge);

    // Update node edge counts
    const sourceNode = nodes.get(source);
    const targetNode = nodes.get(target);
    if (sourceNode) sourceNode.outgoing_edges++;
    if (targetNode) targetNode.incoming_edges++;
  }

  const totalCalls = events.length;
  const totalErrors = Array.from(nodeStats.values()).reduce((sum, s) => sum + s.error_count, 0);

  return {
    nodes,
    adjacency_list,
    reverse_index,
    total_calls: totalCalls,
    total_errors: totalErrors
  };
}

export function getNodeNames(graph: DependencyGraph): string[] {
  return Array.from(graph.nodes.keys()).sort();
}

export function getNode(graph: DependencyGraph, nodeId: string): GraphNode | undefined {
  return graph.nodes.get(nodeId);
}

export function getUpstreamNodes(graph: DependencyGraph, nodeId: string): string[] {
  const upstream: string[] = [];
  const incoming = graph.reverse_index.get(nodeId) || [];
  for (const edge of incoming) {
    if (!upstream.includes(edge.source)) {
      upstream.push(edge.source);
    }
  }
  return upstream;
}

export function getDownstreamNodes(graph: DependencyGraph, nodeId: string): string[] {
  const downstream: string[] = [];
  const outgoing = graph.adjacency_list.get(nodeId) || [];
  for (const edge of outgoing) {
    if (!downstream.includes(edge.target)) {
      downstream.push(edge.target);
    }
  }
  return downstream;
}