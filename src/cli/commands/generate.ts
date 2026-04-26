import { Command } from 'commander';
import * as fs from 'fs';
import { generateMockData } from '../../utils/mock-data-generator';

export const generateCommand = new Command('generate')
  .description('生成合成测试日志数据')
  .option('-o, --output <path>', '输出文件路径', 'mock-events.json')
  .option('--num-events <number>', '生成事件数量', '500')
  .option('--seed <number>', '随机种子', '42')
  .option('--format <format>', '输出格式（json/csv）', 'json')
  .option('--error-rate <rate>', '错误率（0-1）', '0.1')
  .action((options) => {
    const { output, numEvents, seed, format, errorRate } = options;

    const data = generateMockData({
      numEvents: parseInt(numEvents),
      seed: parseInt(seed),
      format: format as 'json' | 'csv',
      errorRate: parseFloat(errorRate)
    });

    fs.writeFileSync(output, data, 'utf-8');
    console.log(`合成数据已生成：${output}（${numEvents} 条记录）`);
  });