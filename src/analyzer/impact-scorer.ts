import { DependencyGraph } from '../graph';
import { ImpactScore } from '../graph/types';

export interface ScorerConfig {
  depthWeight: number;
  countWeight: number;
  errorRateWeight: number;
}

const DEFAULT_CONFIG: ScorerConfig = {
  depthWeight: 0.4,
  countWeight: 0.3,
  errorRateWeight: 0.3
};

export function scoreImpact(
  graph: DependencyGraph,
  nodeId: string,
  depth: number,
  config: ScorerConfig = DEFAULT_CONFIG
): number {
  const node = graph.nodes.get(nodeId);
  if (!node) return 0;

  const downstreamCount = countDownstream(graph, nodeId, new Set<string>());
  const maxDepth = calculateMaxDepth(graph);

  const depthScore = maxDepth > 0 ? (depth / maxDepth) * config.depthWeight : 0;
  const countScore = (downstreamCount / (graph.nodes.size || 1)) * config.countWeight;
  const errorScore = node.error_rate * config.errorRateWeight;

  return Math.round((depthScore + countScore + errorScore) * 100) / 100;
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

function calculateMaxDepth(graph: DependencyGraph): number {
  let maxDepth = 0;
  for (const nodeId of graph.nodes.keys()) {
    const depth = calculateDepth(graph, nodeId, new Set<string>());
    maxDepth = Math.max(maxDepth, depth);
  }
  return maxDepth;
}

function calculateDepth(graph: DependencyGraph, nodeId: string, visited: Set<string>): number {
  if (visited.has(nodeId)) return 0;
  visited.add(nodeId);

  const outgoing = graph.adjacency_list.get(nodeId) || [];
  if (outgoing.length === 0) return 0;

  let maxChildDepth = 0;
  for (const edge of outgoing) {
    maxChildDepth = Math.max(maxChildDepth, 1 + calculateDepth(graph, edge.target, visited));
  }
  return maxChildDepth;
}

export function rankByImpact(graph: DependencyGraph, impactScores: ImpactScore[]): ImpactScore[] {
  return [...impactScores].sort((a, b) => b.impact_score - a.impact_score);
}