import { ImpactScore } from '../graph/types';

export interface FormattedPath {
  node_id: string;
  node_name: string;
  depth: number;
  narrative: string;
  impact_level: 'low' | 'medium' | 'high' | 'critical';
}

export function formatPropagationPath(
  faultInterface: string,
  affectedNodes: ImpactScore[]
): FormattedPath[] {
  return affectedNodes.map(node => {
    const indent = '  '.repeat(node.depth);
    const impactLevel = getImpactLevel(node.impact_score, node.error_rate);

    let narrative: string;
    if (node.depth === 1) {
      narrative = `直接受影响：当 ${faultInterface} 故障时，${node.node_name} 会立即受影响`;
    } else {
      narrative = `${indent}→ 经过 ${node.depth} 层传播后，${node.node_name} 会受到影响`;
    }

    if (node.error_rate > 0.5) {
      narrative += `（该节点历史错误率较高：${(node.error_rate * 100).toFixed(1)}%）`;
    }

    return {
      node_id: node.node_id,
      node_name: node.node_name,
      depth: node.depth,
      narrative,
      impact_level: impactLevel
    };
  });
}

function getImpactLevel(impactScore: number, errorRate: number): 'low' | 'medium' | 'high' | 'critical' {
  if (impactScore >= 0.7 || errorRate > 0.5) return 'critical';
  if (impactScore >= 0.4 || errorRate > 0.3) return 'high';
  if (impactScore >= 0.2 || errorRate > 0.1) return 'medium';
  return 'low';
}

export function formatPathSummary(
  faultInterface: string,
  totalAffected: number,
  maxDepth: number,
  topAffected: ImpactScore[]
): string {
  const lines: string[] = [];
  lines.push(`故障源：${faultInterface}`);
  lines.push(`影响范围：共 ${totalAffected} 个接口受影响，最大传播深度：${maxDepth} 层`);
  lines.push('');

  if (topAffected.length > 0) {
    lines.push('影响最大的节点：');
    for (let i = 0; i < Math.min(5, topAffected.length); i++) {
      const node = topAffected[i];
      lines.push(`  ${i + 1}. ${node.node_name}（深度${node.depth}，影响评分${node.impact_score.toFixed(2)}，错误率${(node.error_rate * 100).toFixed(1)}%）`);
    }
  }

  return lines.join('\n');
}