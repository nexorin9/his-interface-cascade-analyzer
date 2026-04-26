import { DependencyGraph } from '../graph';
import { ImpactScore } from '../graph/types';

export interface PropagationResult {
  fault_interface: string;
  affected_nodes: ImpactScore[];
  max_depth: number;
  total_affected: number;
}

// BFS to find all nodes reachable from a fault source
export function analyzePropagation(graph: DependencyGraph, faultInterface: string): PropagationResult {
  const visited = new Set<string>();
  const queue: Array<{ nodeId: string; depth: number }> = [{ nodeId: faultInterface, depth: 0 }];
  const affected: ImpactScore[] = [];

  while (queue.length > 0) {
    const { nodeId, depth } = queue.shift()!;

    if (visited.has(nodeId)) continue;
    visited.add(nodeId);

    const node = graph.nodes.get(nodeId);
    if (!node) continue;

    // Skip the fault source itself in affected list
    if (nodeId !== faultInterface) {
      affected.push({
        node_id: nodeId,
        node_name: node.name,
        impact_score: 0,
        depth,
        affected_count: 0,
        error_rate: node.error_rate
      });
    }

    // Get downstream nodes via adjacency list
    const outgoing = graph.adjacency_list.get(nodeId) || [];
    for (const edge of outgoing) {
      if (!visited.has(edge.target)) {
        queue.push({ nodeId: edge.target, depth: depth + 1 });
      }
    }
  }

  // Sort by depth then by error_rate
  affected.sort((a, b) => {
    if (a.depth !== b.depth) return a.depth - b.depth;
    return b.error_rate - a.error_rate;
  });

  const maxDepth = affected.length > 0 ? Math.max(...affected.map(n => n.depth)) : 0;

  return {
    fault_interface: faultInterface,
    affected_nodes: affected,
    max_depth: maxDepth,
    total_affected: affected.length
  };
}

// Calculate impact scores for all affected nodes
export function calculateImpactScores(graph: DependencyGraph, propagation: PropagationResult): ImpactScore[] {
  const { fault_interface, affected_nodes } = propagation;

  // Build depth-based impact weights
  const depthWeight = 0.4;
  const countWeight = 0.3;
  const errorRateWeight = 0.3;

  return affected_nodes.map(node => {
    // Get how many nodes are downstream from this node
    const downstreamCount = countDownstream(graph, node.node_id, new Set<string>());

    // Calculate impact score
    const depthScore = (node.depth / (propagation.max_depth || 1)) * depthWeight;
    const countScore = (downstreamCount / (graph.nodes.size || 1)) * countWeight;
    const errorScore = node.error_rate * errorRateWeight;

    const impact_score = depthScore + countScore + errorScore;

    return {
      ...node,
      impact_score: Math.round(impact_score * 100) / 100,
      affected_count: downstreamCount
    };
  }).sort((a, b) => b.impact_score - a.impact_score);
}

function countDownstream(graph: DependencyGraph, nodeId: string, visited: Set<string>): number {
  if (visited.has(nodeId)) return 0;
  visited.add(nodeId);

  const outgoing = graph.adjacency_list.get(nodeId) || [];
  let count = 0;
  for (const edge of outgoing) {
    count += 1 + countDownstream(graph, edge.target, visited);
  }
  return count;
}