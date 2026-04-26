import { Command } from 'commander';
import * as fs from 'fs';
import { loadLogFile, loadLogFromStdin, parseLog } from '../../data-loader';
import { buildDependencyGraph } from '../../graph';
import { analyzePropagation, calculateImpactScores } from '../../analyzer/propagation';
import { detectWeakNodes } from '../../analyzer/weak-node-detector';
import { generateHtmlReport } from '../../report/html-generator';
import { formatPathSummary } from '../../visualizer/path-formatter';
import chalk from 'chalk';
import * as path from 'path';

export const analyzeCommand = new Command('analyze')
  .description('分析HIS接口日志，生成故障传播报告')
  .requiredOption('-i, --input <path>', '输入日志文件路径（支持JSON/CSV/TXT格式），使用 - 从stdin读取')
  .option('-f, --format <format>', '日志格式（json/csv/text/auto）', 'auto')
  .option('--fault-interface <name>', '指定故障接口，计算从该接口出发的级联传播')
  .option('-o, --output <path>', '输出HTML报告路径', 'report.html')
  .option('--export-csv <path>', '导出受影响接口清单CSV路径')
  .option('--no-color', '禁用彩色输出')
  .action(async (options) => {
    const { input, format, faultInterface, output, exportCsv, color } = options;

    // Check if stdin input
    const isStdin = input === '-' || (!fs.existsSync(input) && !input.includes(path.sep));

    let events;
    let actualFormat = format === 'auto' ? undefined : format;

    if (isStdin) {
      const result = loadLogFromStdin(actualFormat);
      events = result.events;
      actualFormat = result.format;
    } else {
      const result = loadLogFile(input, actualFormat);
      events = result.events;
      actualFormat = result.format;
    }

    if (events.length === 0) {
      console.error(chalk.red('错误：未解析到任何接口事件'));
      process.exit(1);
    }

    console.log(chalk.blue(`解析到 ${events.length} 条接口记录，格式：${actualFormat}`));

    // Build dependency graph
    const graph = buildDependencyGraph(events);
    console.log(chalk.blue(`构建依赖图：${graph.nodes.size} 个接口节点，${graph.total_calls} 条调用边`));

    // Detect weak nodes
    const weakNodes = detectWeakNodes(graph);
    console.log(chalk.yellow('\n薄弱节点排名（需优先加固）：'));
    console.log(chalk.bold('  #   接口名称                    介数中心性  错误率    风险评分'));
    weakNodes.slice(0, 10).forEach((wn, i) => {
      const level = wn.weak_score >= 0.7 ? chalk.red('危险') : wn.weak_score >= 0.4 ? chalk.yellow('高危') : wn.weak_score >= 0.2 ? chalk.blue('中危') : chalk.green('低危');
      console.log(`  ${String(i + 1).padStart(2)}  ${wn.node_name.padEnd(25)} ${wn.betweenness_centrality.toFixed(3).padStart(10)}  ${(wn.error_rate * 100).toFixed(1).padStart(6)}%  ${level} ${wn.weak_score.toFixed(2)}`);
    });

    // Propagation analysis if fault interface specified
    if (faultInterface) {
      console.log(chalk.cyan(`\n故障传播分析：从 ${faultInterface} 出发的级联影响`));
      const propagation = analyzePropagation(graph, faultInterface);
      const scoredPropagation = calculateImpactScores(graph, { ...propagation, affected_nodes: propagation.affected_nodes });

      console.log(chalk.bold(formatPathSummary(faultInterface, propagation.total_affected, propagation.max_depth, scoredPropagation)));

      // Generate HTML report with propagation data
      generateHtmlReport({ graph, weakNodes, propagation: { ...propagation, affected_nodes: scoredPropagation } }, output);

      // Export CSV if requested
      if (exportCsv) {
        const csvContent = [
          '接口名称,影响深度,影响接口数,历史错误率,建议优先检查顺序',
          ...scoredPropagation.map((n, i) => `${n.node_name},${n.depth},${n.affected_count},${(n.error_rate * 100).toFixed(2)}%,${i + 1}`)
        ].join('\n');
        fs.writeFileSync(exportCsv, csvContent, 'utf-8');
        console.log(chalk.green(`\nCSV清单已导出：${exportCsv}`));
      }
    } else {
      // Generate HTML report without propagation
      generateHtmlReport({ graph, weakNodes }, output);
    }

    console.log(chalk.green(`\nHTML报告已生成：${output}`));
  });