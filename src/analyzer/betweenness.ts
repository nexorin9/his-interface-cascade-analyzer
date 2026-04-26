import { DependencyGraph } from '../graph';

// Brandes algorithm for betweenness centrality
export function calculateBetweennessCentrality(graph: DependencyGraph): Map<string, number> {
  const centrality = new Map<string, number>();

  // Initialize centrality scores
  for (const nodeId of graph.nodes.keys()) {
    centrality.set(nodeId, 0);
  }

  // Calculate for each node as source
  for (const source of graph.nodes.keys()) {
    const result = singleSourceBetweenness(graph, source);
    for (const [nodeId, score] of result) {
      centrality.set(nodeId, (centrality.get(nodeId) || 0) + score);
    }
  }

  // Normalize
  const n = graph.nodes.size;
  if (n > 2) {
    const normalizeFactor = 2 / ((n - 1) * (n - 2));
    for (const [nodeId, score] of centrality) {
      centrality.set(nodeId, score * normalizeFactor);
    }
  }

  return centrality;
}

function singleSourceBetweenness(graph: DependencyGraph, source: string): Map<string, number> {
  const scores = new Map<string, number>();
  for (const nodeId of graph.nodes.keys()) {
    scores.set(nodeId, 0);
  }

  const stack: string[] = [];
  const predecessors = new Map<string, string[]>();
  const distances = new Map<string, number>();
  const sigma = new Map<string, number>();

  // BFS
  const queue: string[] = [source];
  distances.set(source, 0);
  sigma.set(source, 1);

  while (queue.length > 0) {
    const current = queue.shift()!;
    stack.push(current);

    const currentDist = distances.get(current) || 0;
    const outgoing = graph.adjacency_list.get(current) || [];

    for (const edge of outgoing) {
      const target = edge.target;
      const newDist = currentDist + 1;

      if (!distances.has(target)) {
        distances.set(target, newDist);
        queue.push(target);
      }

      if (distances.get(target) === newDist) {
        sigma.set(target, (sigma.get(target) || 0) + (sigma.get(current) || 0));
        if (!predecessors.has(target)) {
          predecessors.set(target, []);
        }
        predecessors.get(target)!.push(current);
      }
    }
  }

  // Back-propagation
  while (stack.length > 0) {
    const w = stack.pop()!;
    const preds = predecessors.get(w) || [];
    for (const v of preds) {
      const sigmaW = sigma.get(w) || 1;
      const sigmaV = sigma.get(v) || 1;
      const contribution = (sigmaV / sigmaW) * (1 + (scores.get(w) || 0));
      scores.set(v, (scores.get(v) || 0) + contribution);
    }
  }

  return scores;
}