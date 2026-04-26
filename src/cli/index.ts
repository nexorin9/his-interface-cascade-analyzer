import { Command } from 'commander';
import { analyzeCommand } from './commands/analyze';
import { serveCommand } from './commands/serve';
import { generateCommand } from './commands/generate';

export function createCLI(): Command {
  const program = new Command();

  program
    .name('his-cascade-analyzer')
    .description('HIS接口级联故障传播路径分析器')
    .version('1.0.0');

  program.addCommand(analyzeCommand);
  program.addCommand(serveCommand);
  program.addCommand(generateCommand);

  return program;
}