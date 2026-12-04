// Navigation is initialized before charts/API calls so it still works if Chart.js is unavailable.
const pageDetails = {
  overview: ['Performance Overview', 'Monitor system resources and compare virtualization workloads.'],
  performance: ['Performance Monitoring', 'Track live CPU, memory, storage and network utilization.'],
  comparison: ['VM Comparison', 'Compare live physical-host readings with clearly labelled sample VM profiles.'],
  system: ['System Information', 'View technical details of the monitored host or cloud container.']
};

document.querySelectorAll('.nav[data-view]').forEach(button => {
  button.addEventListener('click', () => {
    const view = button.dataset.view;
    document.querySelectorAll('.nav[data-view]').forEach(item => item.classList.toggle('active', item === button));
    document.querySelectorAll('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`));
    document.getElementById('page-title').textContent = pageDetails[view][0];
    document.getElementById('page-description').textContent = pageDetails[view][1];
    // Chart.js needs a resize after a chart becomes visible from a hidden section.
    setTimeout(() => Object.values(charts).forEach(chart => chart && chart.resize()), 40);
  });
});

const charts = {};
const labels = [], cpuData = [], ramData = [];
const chartText = '#aab6ca', chartGrid = '#26334d';
function makeTrend(id) {
  const canvas = document.getElementById(id);
  if (!canvas || typeof Chart === 'undefined') return null;
  return new Chart(canvas, {type:'line',data:{labels:[],datasets:[
    {label:'CPU %',data:[],borderColor:'#718cff',backgroundColor:'rgba(113,140,255,.12)',fill:true,tension:.35},
    {label:'RAM %',data:[],borderColor:'#37d4bd',backgroundColor:'rgba(55,212,189,.08)',fill:true,tension:.35}
  ]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{labels:{color:chartText,boxWidth:10,font:{size:10}}}},scales:{x:{ticks:{color:'#8190a8',maxTicksLimit:6},grid:{color:'#202d47'}},y:{min:0,max:100,ticks:{color:'#8190a8'},grid:{color:'#202d47'}}}}});
}
function makeDonut(id) {
  const canvas = document.getElementById(id);
  if (!canvas || typeof Chart === 'undefined') return null;
  return new Chart(canvas,{type:'doughnut',data:{labels:['CPU','RAM','Disk'],datasets:[{data:[0,0,0],backgroundColor:['#718cff','#37d4bd','#e8b66a'],borderWidth:0}]},options:{responsive:true,maintainAspectRatio:false,cutout:'70%',plugins:{legend:{position:'bottom',labels:{color:chartText,boxWidth:9,font:{size:10}}}}}});
}
charts.trend = makeTrend('trend');
charts.perfTrend = makeTrend('perf-trend');
charts.donut = makeDonut('donut');
charts.perfDonut = makeDonut('perf-donut');
const compareCanvas = document.getElementById('compare-chart');
if (compareCanvas && typeof Chart !== 'undefined') {
  charts.comparison = new Chart(compareCanvas,{type:'bar',data:{labels:[],datasets:[
    {label:'CPU %',data:[],backgroundColor:'#718cff'},
    {label:'RAM %',data:[],backgroundColor:'#37d4bd'},
    {label:'Disk %',data:[],backgroundColor:'#e8b66a'}
  ]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{labels:{color:chartText,font:{size:10}}}},scales:{x:{ticks:{color:chartText},grid:{display:false}},y:{min:0,max:100,ticks:{color:chartText},grid:{color:chartGrid}}}}});
}

function setBar(id, value) {
  const el = document.getElementById(id);
  if (el) el.style.width = `${Math.max(0, Math.min(100, Number(value) || 0))}%`;
}
function setText(id, value) { const el = document.getElementById(id); if (el) el.textContent = value; }
function uptime(seconds) {
  const s = Number(seconds) || 0;
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return `${d}d ${h}h ${m}m`;
}
function updateTrend(chart, m) {
  if (!chart) return;
  chart.data.labels = labels;
  chart.data.datasets[0].data = cpuData;
  chart.data.datasets[1].data = ramData;
  chart.update('none');
}
function updateDonut(chart, m) {
  if (!chart) return;
  chart.data.datasets[0].data = [m.cpu, m.ram, m.disk];
  chart.update('none');
}
function updateMetricSet(prefix, m) {
  const p = prefix ? `${prefix}-` : '';
  ['cpu','ram','disk'].forEach(key => { setText(p + key, `${m[key]}%`); setBar(p + key + '-bar', m[key]); });
  setText(p + 'ram-detail', `${m.ram_used} / ${m.ram_total} GB used`);
  setText(p + 'disk-detail', `${m.disk_used} / ${m.disk_total} GB used`);
  setText(p + 'recv', `${m.network_recv} MB`);
  setText(p + 'sent', `Sent: ${m.network_sent} MB`);
}

async function refresh() {
  try {
    const response = await fetch('/api/metrics', {cache:'no-store'});
    if (!response.ok) throw new Error(`Metrics request failed (${response.status})`);
    const payload = await response.json();
    if (payload.error) throw new Error(payload.error);
    const m = payload.metrics;
    setText('host',m.hostname); setText('platform',m.platform); setText('cores',m.cores); setText('uptime',uptime(m.uptime));
    updateMetricSet('',m); updateMetricSet('perf',m);
    ['sys-host','sys-platform','sys-processor','sys-architecture','sys-cores','sys-python','sys-uptime','sys-ram','sys-disk'].forEach((id, i) => {
      const values = [m.hostname,m.platform,m.processor || 'Not reported by operating system',m.architecture || 'Unknown',m.cores,m.python_version || 'Unknown',uptime(m.uptime),`${m.ram_total} GB`,`${m.disk_total} GB`];
      setText(id, values[i]);
    });
    labels.push(m.timestamp); cpuData.push(m.cpu); ramData.push(m.ram);
    if (labels.length > 20) { labels.shift(); cpuData.shift(); ramData.shift(); }
    updateTrend(charts.trend,m); updateTrend(charts.perfTrend,m);
    updateDonut(charts.donut,m); updateDonut(charts.perfDonut,m);
  } catch (error) { console.error('Unable to refresh live metrics:',error); }
}

async function comparison() {
  try {
    const response = await fetch('/api/comparison',{cache:'no-store'});
    if (!response.ok) throw new Error(`Comparison request failed (${response.status})`);
    const data = await response.json();
    setText('notice',data.notice || 'Host readings are live. VM profile values are sample data.');
    const rows = [data.host,...(data.vms || [])];
    const body = document.getElementById('compare-body');
    body.innerHTML = '';
    rows.forEach(item => {
      const tr = document.createElement('tr');
      [item.name,Number(item.cpu).toFixed(1),Number(item.ram).toFixed(1),Number(item.disk).toFixed(1),item.source].forEach(value => {
        const td = document.createElement('td'); td.textContent = value; tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    if (charts.comparison) {
      charts.comparison.data.labels = rows.map(item => item.name);
      charts.comparison.data.datasets[0].data = rows.map(item => item.cpu);
      charts.comparison.data.datasets[1].data = rows.map(item => item.ram);
      charts.comparison.data.datasets[2].data = rows.map(item => item.disk);
      charts.comparison.update('none');
    }
  } catch (error) {
    console.error('Unable to load VM comparison:',error);
    setText('notice','Could not load comparison data. Check that the Flask server is running, then refresh this page.');
  }
}

refresh(); comparison();
setInterval(refresh,2000);
setInterval(comparison,10000);
