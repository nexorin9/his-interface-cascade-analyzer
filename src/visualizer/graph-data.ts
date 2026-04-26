import { DependencyGraph } from '../graph';
import { ImpactScore } from '../graph/types';

export interface EChartsNode {
  id: string;
  name: string;
  value: number;
  symbolSize: number;
  error_rate: number;
  call_count: number;
  category: 'normal' | 'warning' | 'critical' | 'fault_source';
}

export interface EChartsEdge {
  source: string;
  target: string;
  value: number;
  lineStyle: {
    width: number;
    opacity: number;
    color: string;
  };
}

export interface GraphVisualizationData {
  nodes: EChartsNode[];
  edges: EChartsEdge[];
  categories: Array<{ name: string; color: string }>;
}

export function generateVisualizationData(
  graph: DependencyGraph,
  propagation?: { fault_interface: string; affected_nodes: ImpactScore[] }
): GraphVisualizationData {
  const nodes: EChartsNode[] = [];
  const edges: EChartsEdge[] = [];
  const categories = [
    { name: 'normal', color: '#52c41a' },
    { name: 'warning', color: '#faad14' },
    { name: 'critical', color: '#ff4d4f' },
    { name: 'fault_source', color: '#722ed1' }
  ];

  // Build set of affected nodes
  const affectedNodeIds = new Set<string>();
  const nodeDepthMap = new Map<string, number>();
  if (propagation) {
    for (const impact of propagation.affected_nodes) {
      affectedNodeIds.add(impact.node_id);
      nodeDepthMap.set(impact.node_id, impact.depth);
    }
  }

  // Convert nodes
  for (const [nodeId, node] of graph.nodes) {
    let category: 'normal' | 'warning' | 'critical' | 'fault_source' = 'normal';
    let value = node.call_count;

    if (nodeId === propagation?.fault_interface) {
      category = 'fault_source';
      value = node.call_count * 2;
    } else if (affectedNodeIds.has(nodeId)) {
      const depth = nodeDepthMap.get(nodeId) || 0;
      if (depth <= 1) {
        category = node.error_rate > 0.5 ? 'critical' : 'warning';
      } else {
        category = node.error_rate > 0.3 ? 'critical' : 'warning';
      }
      value = node.call_count * (1 + depth * 0.5);
    }

    nodes.push({
      id: nodeId,
      name: nodeId,
      value: Math.round(value),
      symbolSize: Math.max(20, Math.min(60, node.call_count / 2)),
      error_rate: node.error_rate,
      call_count: node.call_count,
      category
    });
  }

  // Convert edges
  for (const [source, edgeList] of graph.adjacency_list) {
    for (const edge of edgeList) {
      const hasError = edge.error_count > 0;
      edges.push({
        source,
        target: edge.target,
        value: edge.call_count,
        lineStyle: {
          width: Math.max(1, Math.min(5, edge.call_count / 10)),
          opacity: hasError ? 0.9 : 0.5,
          color: hasError ? '#ff4d4f' : '#91d5ff'
        }
      });
    }
  }

  return { nodes, edges, categories };
}