export const HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HIS接口级联故障传播分析报告</title>
  <script src="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: #f0f2f5; color: #333; }
    .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%); color: white; padding: 24px; border-radius: 8px; margin-bottom: 20px; }
    .header h1 { font-size: 24px; margin-bottom: 8px; }
    .header .subtitle { opacity: 0.9; font-size: 14px; }
    .grid { display: grid; grid-template-columns: 1fr 400px; gap: 20px; }
    .card { background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); padding: 20px; margin-bottom: 20px; }
    .card-title { font-size: 16px; font-weight: 600; margin-bottom: 16px; color: #262626; border-bottom: 1px solid #f0f0f0; padding-bottom: 12px; }
    #chart { width: 100%; height: 500px; }
    .search-box { margin-bottom: 16px; }
    .search-box input { width: 100%; padding: 10px 12px; border: 1px solid #d9d9d9; border-radius: 4px; font-size: 14px; }
    .search-box input:focus { outline: none; border-color: #40a9ff; box-shadow: 0 0 0 2px rgba(24,144,255,0.2); }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 12px 8px; border-bottom: 1px solid #f0f0f0; }
    th { background: #fafafa; font-weight: 600; color: #595959; }
    tr:hover { background: #f5f5f5; }
    .tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
    .tag-critical { background: #fff1f0; color: #cf1322; }
    .tag-high { background: #fff7e6; color: #d46b08; }
    .tag-medium { background: #f9f0ff; color: #722ed1; }
    .tag-low { background: #f6ffed; color: #389e0d; }
    .tag-fault { background: #e6f7ff; color: #096dd9; }
    .foldable { cursor: pointer; user-select: none; }
    .foldable::before { content: '▶ '; font-size: 10px; transition: transform 0.2s; }
    .foldable.expanded::before { transform: rotate(90deg); }
    .details { display: none; padding: 12px; background: #fafafa; margin-top: 8px; border-radius: 4px; }
    .details.show { display: block; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
    .summary-item { background: white; border-radius: 8px; padding: 16px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .summary-item .number { font-size: 28px; font-weight: 600; color: #1890ff; }
    .summary-item .label { font-size: 12px; color: #8c8c8c; margin-top: 4px; }
    .filter-btns { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
    .filter-btn { padding: 6px 12px; border: 1px solid #d9d9d9; background: white; border-radius: 4px; cursor: pointer; font-size: 13px; }
    .filter-btn.active { background: #1890ff; color: white; border-color: #1890ff; }
    .no-data { text-align: center; padding: 40px; color: #8c8c8c; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔗 HIS接口级联故障传播分析报告</h1>
      <div class="subtitle">生成时间: {{GENERATED_TIME}}</div>
    </div>

    <div class="summary-grid">
      <div class="summary-item">
        <div class="number">{{TOTAL_INTERFACES}}</div>
        <div class="label">接口总数</div>
      </div>
      <div class="summary-item">
        <div class="number">{{TOTAL_CALLS}}</div>
        <div class="label">调用记录</div>
      </div>
      <div class="summary-item">
        <div class="number">{{TOTAL_ERRORS}}</div>
        <div class="label">异常记录</div>
      </div>
      <div class="summary-item">
        <div class="number">{{AFFECTED_COUNT}}</div>
        <div class="label">受影响接口</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-title">📊 故障传播DAG图</div>
        <div id="chart"></div>
      </div>

      <div class="card">
        <div class="card-title">⚠️ 薄弱节点排名（需优先加固）</div>
        <div class="search-box">
          <input type="text" id="searchInput" placeholder="搜索接口名称..." onkeyup="filterTable()">
        </div>
        <div class="filter-btns">
          <button class="filter-btn active" onclick="setFilter('all')">全部</button>
          <button class="filter-btn" onclick="setFilter('critical')">危险</button>
          <button class="filter-btn" onclick="setFilter('high')">高危</button>
          <button class="filter-btn" onclick="setFilter('medium')">中危</button>
        </div>
        <div style="max-height: 400px; overflow-y: auto;">
          <table id="weakTable">
            <thead>
              <tr>
                <th>#</th>
                <th>接口名称</th>
                <th>介数中心性</th>
                <th>错误率</th>
                <th>等级</th>
              </tr>
            </thead>
            <tbody id="weakTableBody">
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">📋 传播路径详情</div>
      <div id="pathDetails"></div>
    </div>
  </div>

  <script>
    const chartData = {{CHART_DATA}};
    let currentFilter = 'all';

    function initChart() {
      const chart = echarts.init(document.getElementById('chart'));
      const option = {
        tooltip: { trigger: 'item', formatter: (p) => \`\${p.data.name}<br/>调用次数: \${p.data.value}<br/>错误率: \${(p.data.error_rate * 100).toFixed(1)}%\` },
        legend: [{ data: ['正常', '警告', '危险', '故障源'], top: 10 }],
        animation: true,
        series: [{
          type: 'graph',
          layout: 'force',
          symbolSize: (v, p) => p.data?.symbolSize || 30,
          roam: true,
          label: { show: true, fontSize: 11 },
          force: { repulsion: 300, edgeLength: 120 },
          data: chartData.nodes.map(n => ({ ...n, name: n.name })),
          links: chartData.edges,
          categories: chartData.categories,
          lineStyle: { curveness: 0.3 }
        }]
      };
      chart.setOption(option);
      window.addEventListener('resize', () => chart.resize());
    }

    function renderWeakTable(data) {
      const tbody = document.getElementById('weakTableBody');
      tbody.innerHTML = '';
      data.forEach((item, i) => {
        const tagClass = item.impact_level === 'critical' ? 'tag-critical' : item.impact_level === 'high' ? 'tag-high' : item.impact_level === 'medium' ? 'tag-medium' : 'tag-low';
        const tagText = item.impact_level === 'critical' ? '危险' : item.impact_level === 'high' ? '高危' : item.impact_level === 'medium' ? '中危' : '低危';
        tbody.innerHTML += \`<tr>
          <td>\${i + 1}</td>
          <td>\${item.node_name}</td>
          <td>\${item.betweenness_centrality?.toFixed(3) || '-'}</td>
          <td>\${(item.error_rate * 100).toFixed(1)}%</td>
          <td><span class="tag \${tagClass}">\${tagText}</span></td>
        </tr>\`;
      });
    }

    function setFilter(f) {
      currentFilter = f;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      document.querySelector(\`.filter-btn[onclick="setFilter('\${f}')"]\`)?.classList.add('active');
      filterTable();
    }

    function filterTable() {
      const search = document.getElementById('searchInput').value.toLowerCase();
      const rows = document.querySelectorAll('#weakTableBody tr');
      rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        const tag = row.querySelector('.tag');
        const level = tag?.textContent;
        const matchSearch = text.includes(search);
        const matchFilter = currentFilter === 'all' || (currentFilter === 'critical' && level === '危险') || (currentFilter === 'high' && level === '高危') || (currentFilter === 'medium' && level === '中危');
        row.style.display = matchSearch && matchFilter ? '' : 'none';
      });
    }

    function renderPathDetails(paths) {
      const container = document.getElementById('pathDetails');
      if (!paths || paths.length === 0) {
        container.innerHTML = '<div class="no-data">暂无传播路径数据</div>';
        return;
      }
      container.innerHTML = paths.map(p => \`<div class="foldable" onclick="this.classList.toggle('expanded'); this.nextElementSibling.classList.toggle('show')">
        \${p.fault_interface} → \${p.node_name}（\${p.affected_count}个下游接口）
      </div><div class="details">\${p.narrative}</div>\`).join('');
    }

    initChart();
    renderWeakTable({{WEAK_NODE_DATA}});
    renderPathDetails({{PATH_DATA}});
  </script>
</body>
</html>`;