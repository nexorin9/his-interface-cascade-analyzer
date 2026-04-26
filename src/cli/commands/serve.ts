import { Command } from 'commander';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

export const serveCommand = new Command('serve')
  .description('启动简易HTTP服务器预览HTML报告')
  .requiredOption('-f, --file <path>', 'HTML报告文件路径')
  .option('-p, --port <port>', '服务器端口', '8080')
  .action((options) => {
    const { file, port } = options;

    if (!fs.existsSync(file)) {
      console.error(`错误：文件不存在 ${file}`);
      process.exit(1);
    }

    const server = http.createServer((req, res) => {
      const filePath = path.resolve(file);
      const ext = path.extname(filePath);
      const contentType = ext === '.html' ? 'text/html' : ext === '.json' ? 'application/json' : 'text/plain';

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(500);
          res.end('Error loading file');
          return;
        }
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
      });
    });

    server.listen(parseInt(port), () => {
      console.log(`服务器已启动：http://localhost:${port}`);
      console.log(`预览报告：http://localhost:${port}/${path.basename(file)}`);
    });
  });