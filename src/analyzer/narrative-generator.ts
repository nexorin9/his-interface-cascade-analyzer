import { DependencyGraph } from '../graph';
import { ImpactScore } from '../graph/types';

export interface NarrativePath {
  fault_interface: string;
  node_id: string;
  node_name: string;
  depth: number;
  narrative: string;
  key_stops: string[];
}

export function generateNarrative(
  graph: DependencyGraph,
  faultInterface: string,
  affectedNodes: ImpactScore[]
): NarrativePath[] {
  const narratives: NarrativePath[] = [];

  for (const node of affectedNodes) {
    const path = findPath(graph, faultInterface, node.node_id);
    const keyStops = path.slice(1, -1); // Exclude source and target

    let narrative: string;
    if (node.depth === 1) {
      narrative = `当 ${faultInterface} 发生故障时，${node.node_name} 会直接受到影响（该节点历史错误率：${(node.error_rate * 100).toFixed(1)}%）`;
    } else {
      const pathStr = path.join(' → ');
      narrative = `故障从 ${faultInterface} 传播至 ${node.node_name}（经过 ${node.depth} 层）：${pathStr}。该节点有 ${node.affected_count} 个下游接口，一旦故障将造成大面积影响。`;
    }

    narratives.push({
      fault_interface: faultInterface,
      node_id: node.node_id,
      node_name: node.node_name,
      depth: node.depth,
      narrative,
      key_stops: keyStops
    });
  }

  return narratives.sort((a, b) => a.depth - b.depth);
}

function findPath(graph: DependencyGraph, source: string, target: string): string[] {
  // BFS to find shortest path
  const visited = new Set<string>();
  const queue: Array<{ node: string; path: string[] }> = [{ node: source, path: [source] }];

  while (queue.length > 0) {
    const { node, path } = queue.shift()!;

    if (node === target) {
      return path;
    }

    if (visited.has(node)) continue;
    visited.add(node);

    const outgoing = graph.adjacency_list.get(node) || [];
    for (const edge of outgoing) {
      if (!visited.has(edge.target)) {
        queue.push({ node: edge.target, path: [...path, edge.target] });
      }
    }
  }

  return [source, target]; // Fallback
}