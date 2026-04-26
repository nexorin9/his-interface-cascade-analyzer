import { DependencyGraph, WeakNode } from '../graph';
import { calculateBetweennessCentrality } from './betweenness';

export interface WeakNodeConfig {
  betweennessWeight: number;
  errorRateWeight: number;
  responseTimeWeight: number;
}

const DEFAULT_CONFIG: WeakNodeConfig = {
  betweennessWeight: 0.5,
  errorRateWeight: 0.3,
  responseTimeWeight: 0.2
};

export function detectWeakNodes(
  graph: DependencyGraph,
  config: WeakNodeConfig = DEFAULT_CONFIG
): WeakNode[] {
  const betweenness = calculateBetweennessCentrality(graph);

  // Get max values for normalization
  const maxBetweenness = Math.max(...Array.from(betweenness.values()), 0.001);
  const maxErrorRate = Math.max(...Array.from(graph.nodes.values()).map(n => n.error_rate), 0.001);
  const maxResponseTime = Math.max(...Array.from(graph.nodes.values()).map(n => n.avg_response_time), 0.001);

  const weakNodes: WeakNode[] = [];

  for (const [nodeId, node] of graph.nodes) {
    const betweennessScore = (betweenness.get(nodeId) || 0) / maxBetweenness;
    const errorRateScore = node.error_rate / maxErrorRate;
    const responseTimeScore = node.avg_response_time / maxResponseTime;

    // Weighted weak score
    const weakScore =
      betweennessScore * config.betweennessWeight +
      errorRateScore * config.errorRateWeight +
      responseTimeScore * config.responseTimeWeight;

    weakNodes.push({
      node_id: nodeId,
      node_name: node.name,
      betweenness_centrality: betweenness.get(nodeId) || 0,
      error_rate: node.error_rate,
      avg_response_time: node.avg_response_time,
      weak_score: Math.round(weakScore * 100) / 100,
      rank: 0
    });
  }

  // Sort by weak score descending and assign ranks
  weakNodes.sort((a, b) => b.weak_score - a.weak_score);
  for (let i = 0; i < weakNodes.length; i++) {
    weakNodes[i].rank = i + 1;
  }

  return weakNodes;
}