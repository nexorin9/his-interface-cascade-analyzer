import * as fs from 'fs';
import { DependencyGraph, WeakNode } from '../graph';
import { ImpactScore } from '../graph/types';
import { generateVisualizationData } from '../visualizer/graph-data';
import { formatPropagationPath } from '../visualizer/path-formatter';
import { HTML_TEMPLATE } from './templates';

export interface ReportData {
  graph: DependencyGraph;
  weakNodes: WeakNode[];
  propagation?: {
    fault_interface: string;
    affected_nodes: ImpactScore[];
    max_depth: number;
    total_affected: number;
  };
}

export function generateHtmlReport(data: ReportData, outputPath: string): void {
  const { graph, weakNodes, propagation } = data;

  const vizData = generateVisualizationData(graph, propagation);
  const chartDataStr = JSON.stringify(vizData);

  // Prepare weak node table data
  const weakNodeData = weakNodes.map(wn => ({
    node_name: wn.node_name,
    betweenness_centrality: wn.betweenness_centrality,
    error_rate: wn.error_rate,
    avg_response_time: wn.avg_response_time,
    weak_score: wn.weak_score,
    impact_level: wn.weak_score >= 0.7 ? 'critical' : wn.weak_score >= 0.4 ? 'high' : wn.weak_score >= 0.2 ? 'medium' : 'low'
  }));

  // Prepare path details
  const pathData = propagation
    ? formatPropagationPath(propagation.fault_interface, propagation.affected_nodes).map(p => ({
        fault_interface: propagation.fault_interface,
        node_name: p.node_name,
        affected_count: propagation.affected_nodes.find(n => n.node_id === p.node_id)?.affected_count || 0,
        narrative: p.narrative
      }))
    : [];

  const html = HTML_TEMPLATE
    .replace('{{GENERATED_TIME}}', new Date().toLocaleString('zh-CN'))
    .replace('{{TOTAL_INTERFACES}}', String(graph.nodes.size))
    .replace('{{TOTAL_CALLS}}', String(graph.total_calls))
    .replace('{{TOTAL_ERRORS}}', String(graph.total_errors))
    .replace('{{AFFECTED_COUNT}}', String(propagation?.total_affected || 0))
    .replace('{{CHART_DATA}}', chartDataStr)
    .replace('{{WEAK_NODE_DATA}}', JSON.stringify(weakNodeData))
    .replace('{{PATH_DATA}}', JSON.stringify(pathData));

  fs.writeFileSync(outputPath, html, 'utf-8');
  console.log(`HTML report generated: ${outputPath}`);
}