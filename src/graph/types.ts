// Graph node representing an interface
export interface GraphNode {
  id: string;
  name: string;
  call_count: number;
  avg_response_time: number;
  error_count: number;
  error_rate: number;
  incoming_edges: number;
  outgoing_edges: number;
}

// Graph edge representing a call relationship
export interface GraphEdge {
  source: string;
  target: string;
  call_count: number;
  avg_response_time: number;
  error_count: number;
}

// Directed weighted adjacency list: nodeId -> outgoing edges
export type AdjacencyList = Map<string, GraphEdge[]>;

// Reverse index: nodeId -> incoming edges (who affects this node)
export type ReverseIndex = Map<string, GraphEdge[]>;

// Full dependency graph
export interface DependencyGraph {
  nodes: Map<string, GraphNode>;
  adjacency_list: AdjacencyList;
  reverse_index: ReverseIndex;
  total_calls: number;
  total_errors: number;
}

// Impact score result
export interface ImpactScore {
  node_id: string;
  node_name: string;
  impact_score: number;
  depth: number;
  affected_count: number;
  error_rate: number;
}

// Weak node detection result
export interface WeakNode {
  node_id: string;
  node_name: string;
  betweenness_centrality: number;
  error_rate: number;
  avg_response_time: number;
  weak_score: number;
  rank: number;
}