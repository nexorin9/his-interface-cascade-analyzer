# HIS接口级联故障传播路径分析器

将HIS接口日志解析为依赖图，自动分析级联故障传播路径，识别薄弱节点，输出故障传播DAG可视化报告和影响排名清单，辅助信息科快速定位故障根因和需要优先加固的节点。

## 功能特性

- **多格式日志解析**：支持 JSON/CSV/纯文本 三种HIS接口日志格式
- **依赖图构建**：从日志中提取接口调用关系，构建有向加权依赖图（DAG）
- **级联故障分析**：BFS/DFS 图遍历，计算故障传播范围和深度
- **薄弱节点检测**：基于介数中心性算法识别关键节点
- **可视化报告**：生成 ECharts 力导向图 HTML 报告
- **终端彩色输出**：chalk 彩色输出故障传播路径和排名清单
- **历史对比模式**：支持两个时间段日志对比，分析薄弱节点排名变化
- **配置管理**：支持通过 JSON 文件配置接口别名、错误码映射等

## 安装

```bash
npm install
```

## CLI 使用

### 生成合成测试数据

```bash
node dist/cli/index.js generate --output data/mock-events.json --num-events 1000 --seed 42
```

### 分析故障传播

```bash
node dist/cli/index.js analyze --input data/mock-events.json --format json --fault-interface HIS.PACS.Reading --output data/report.html
```

### 支持管道输入

```bash
cat data/mock-events.json | node dist/cli/index.js analyze --format json > data/report.html
```

### 导出CSV清单

```bash
node dist/cli/index.js analyze --input data/mock-events.json --format json --fault-interface HIS.LIS.Result --export-csv data/report.csv
```

### 历史对比

```bash
node dist/cli/index.js analyze --input data/events-before.json --compare data/events-after.json --output data/compare.html
```

## 配置文件格式

```json
{
  "interfaceAliases": {
    "HIS.PACS.Reading": "PACS影像读取"
  },
  "errorCodeMapping": {
    "E001": "连接超时",
    "E002": "认证失败"
  },
  "weakNodeThreshold": 0.5
}
```

## 输出说明

### HTML 报告

- **DAG 可视化**：力导向图展示接口依赖关系和故障传播路径
- **薄弱节点排名**：按介数中心性+错误率+响应时间加权排名
- **传播路径详情**：点击节点查看完整传播链文字描述

### 终端输出

- 绿色：低影响节点
- 黄色：中影响节点
- 红色：高影响节点

## 项目结构

```
his-interface-cascade-analyzer/
├── src/
│   ├── data-loader/     # 日志解析模块
│   ├── graph/          # 依赖图构建
│   ├── analyzer/       # 级联故障分析
│   ├── visualizer/     # 可视化数据生成
│   ├── report/         # HTML报告生成
│   ├── cli/            # CLI工具
│   └── utils/          # 工具函数
├── data/               # 数据目录
├── README.md
└── package.json
```

## License

MIT

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
