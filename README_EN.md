# HIS Interface Cascade Failure Propagation Analyzer

Parses HIS interface logs into a dependency graph, automatically analyzes cascade failure propagation paths, identifies weak nodes, outputs fault propagation DAG visualization reports and impact ranking lists, helping the IT department quickly locate fault root causes and nodes that need priority reinforcement.

## Features

- **Multi-format Log Parsing**: Supports JSON/CSV/plain text HIS interface log formats
- **Dependency Graph Construction**: Extracts interface call relationships from logs, builds a directed weighted dependency graph (DAG)
- **Cascade Failure Analysis**: BFS/DFS graph traversal to calculate fault propagation scope and depth
- **Weak Node Detection**: Identifies critical nodes based on betweenness centrality algorithm
- **Visualization Reports**: Generates ECharts force-directed graph HTML reports
- **Terminal Color Output**: Chalk-colored output for fault propagation paths and ranking lists
- **Historical Comparison Mode**: Supports comparing logs from two time periods to analyze changes in weak node rankings
- **Configuration Management**: Supports configuring interface aliases, error code mappings via JSON files

## Installation

```bash
npm install
```

## CLI Usage

### Generate Synthetic Test Data

```bash
node dist/cli/index.js generate --output data/mock-events.json --num-events 1000 --seed 42
```

### Analyze Fault Propagation

```bash
node dist/cli/index.js analyze --input data/mock-events.json --format json --fault-interface HIS.PACS.Reading --output data/report.html
```

### Pipe Input Support

```bash
cat data/mock-events.json | node dist/cli/index.js analyze --format json > data/report.html
```

### Export CSV List

```bash
node dist/cli/index.js analyze --input data/mock-events.json --format json --fault-interface HIS.LIS.Result --export-csv data/report.csv
```

### Historical Comparison

```bash
node dist/cli/index.js analyze --input data/events-before.json --compare data/events-after.json --output data/compare.html
```

## Configuration File Format

```json
{
  "interfaceAliases": {
    "HIS.PACS.Reading": "PACS Image Reading"
  },
  "errorCodeMapping": {
    "E001": "Connection Timeout",
    "E002": "Authentication Failed"
  },
  "weakNodeThreshold": 0.5
}
```

## Output Description

### HTML Report

- **DAG Visualization**: Force-directed graph showing interface dependencies and fault propagation paths
- **Weak Node Ranking**: Weighted ranking by betweenness centrality + error rate + response time
- **Propagation Path Details**: Click on a node to view the full propagation chain text description

### Terminal Output

- Green: Low impact nodes
- Yellow: Medium impact nodes
- Red: High impact nodes

## Project Structure

```
his-interface-cascade-analyzer/
├── src/
│   ├── data-loader/     # Log parsing module
│   ├── graph/          # Dependency graph construction
│   ├── analyzer/       # Cascade failure analysis
│   ├── visualizer/     # Visualization data generation
│   ├── report/         # HTML report generation
│   ├── cli/            # CLI tool
│   └── utils/          # Utility functions
├── data/               # Data directory
├── README.md
└── package.json
```

## License

MIT

---

## Support the Author

If you find this project helpful, feel free to buy me a coffee! ☕

![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| Chain | Address |
|-------|---------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |
