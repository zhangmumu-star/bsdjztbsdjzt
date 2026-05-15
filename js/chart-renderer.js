var ChartRenderer = (function () {
  'use strict';

  var chartInstance = null;

  function render(config, rawData) {
    if (!config || !config.chartType || !rawData) {
      App.showToast('图表配置无效', 'error');
      return;
    }

    showChartArea();

    var container = document.getElementById('chart-area');
    if (!container) return;

    if (chartInstance) {
      chartInstance.dispose();
      chartInstance = null;
    }

    chartInstance = echarts.init(container);

    var option;
    switch (config.chartType) {
      case 'scatter':
        option = buildScatterOption(config, rawData);
        break;
      case 'bar':
        option = buildBarOption(config, rawData);
        break;
      case 'line':
        option = buildLineOption(config, rawData);
        break;
      case 'pie':
        option = buildPieOption(config, rawData);
        break;
      default:
        App.showToast('不支持的图表类型: ' + config.chartType, 'error');
        return;
    }

    chartInstance.setOption(option, true);

    if (typeof App !== 'undefined' && App.showToolbar) {
      App.showToolbar();
    }
  }

  function buildScatterOption(config, rawData) {
    var data = [];
    var validRows = [];
    var xField = config.xField;
    var yField = config.yField;
    var labelField = config.labelField;
    var sizeField = config.sizeField;

    var positions = ['top', 'bottom', 'right', 'left'];

    rawData.forEach(function (row, index) {
      var x = row[xField];
      var y = row[yField];
      if (x === null || y === null) return;
      var item = {
        value: [x, y],
        label: {
          position: positions[index % positions.length]
        }
      };
      if (labelField && row[labelField] !== undefined) {
        item.name = row[labelField];
      }
      if (sizeField && row[sizeField] !== null && row[sizeField] !== undefined) {
        item.symbolSize = Math.max(8, Math.min(60, row[sizeField] * 10));
      }
      data.push(item);
      validRows.push(row);
    });

    var option = {
      title: { text: config.title || '', left: 'center' },
      tooltip: {
        trigger: 'item',
        formatter: function (params) {
          var result = '<strong>' + (params.name || '') + '</strong><br/>';
          result += xField + ': ' + params.value[0] + '<br/>';
          result += yField + ': ' + params.value[1];
          if (sizeField && validRows[params.dataIndex]) {
            result += '<br/>' + sizeField + ': ' + validRows[params.dataIndex][sizeField];
          }
          return result;
        }
      },
      grid: {
        left: 60,
        right: 40,
        top: 60,
        bottom: 60
      },
      xAxis: {
        type: 'value',
        name: xField || '',
        nameLocation: 'center',
        nameGap: 30
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameLocation: 'center',
        nameGap: 40
      },
      series: [{
        type: 'scatter',
        data: data,
        label: {
          show: true,
          formatter: function (params) {
            return params.name || '';
          },
          fontSize: 10,
          distance: 5
        },
        labelLine: {
          show: true,
          length: 5,
          length2: 3,
          lineStyle: {
            color: '#999',
            width: 1
          }
        },
        emphasis: {
          focus: 'series'
        }
      }],
      labelLayout: {
        moveOverlap: 'shiftY',
        hideOverlap: true
      }
    };

    if (config.splitLine) {
      var markLines = [];
      if (config.splitLine.x !== undefined) {
        markLines.push({ xAxis: config.splitLine.x, lineStyle: { type: 'dashed', color: '#999' } });
      }
      if (config.splitLine.y !== undefined) {
        markLines.push({ yAxis: config.splitLine.y, lineStyle: { type: 'dashed', color: '#999' } });
      }
      if (markLines.length > 0) {
        option.series[0].markLine = { data: markLines };
      }
    }

    return option;
  }

  function buildBarOption(config, rawData) {
    var categories = [];
    var values = [];
    var xField = config.xField;
    var yField = config.yField;
    var labelField = config.labelField;

    rawData.forEach(function (row) {
      var val = row[yField];
      if (val === null) return;
      var label = labelField ? row[labelField] : row[xField];
      categories.push(label || '');
      values.push(val);
    });

    return {
      title: { text: config.title || '', left: 'center' },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { rotate: 30, fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        name: yField || ''
      },
      series: [{
        type: 'bar',
        data: values,
        itemStyle: { color: '#4f46e5' },
        label: {
          show: true,
          position: 'top',
          fontSize: 10
        }
      }]
    };
  }

  function buildLineOption(config, rawData) {
    var categories = [];
    var values = [];
    var xField = config.xField;
    var yField = config.yField;
    var labelField = config.labelField;

    rawData.forEach(function (row) {
      var val = row[yField];
      if (val === null) return;
      var label = labelField ? row[labelField] : row[xField];
      categories.push(label || '');
      values.push(val);
    });

    return {
      title: { text: config.title || '', left: 'center' },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { rotate: 30, fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        name: yField || ''
      },
      series: [{
        type: 'line',
        data: values,
        smooth: true,
        lineStyle: { color: '#4f46e5' },
        itemStyle: { color: '#4f46e5' }
      }]
    };
  }

  function buildPieOption(config, rawData) {
    var data = [];
    var labelField = config.labelField;
    var xField = config.xField;

    rawData.forEach(function (row) {
      var val = row[xField];
      if (val === null) return;
      var name = labelField ? row[labelField] : '';
      data.push({ name: name, value: val });
    });

    return {
      title: { text: config.title || '', left: 'center' },
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        type: 'scroll',
        orient: 'vertical',
        right: 10,
        top: 60,
        bottom: 20,
        textStyle: { fontSize: 11 }
      },
      series: [{
        type: 'pie',
        radius: ['20%', '60%'],
        center: ['40%', '55%'],
        data: data,
        label: {
          formatter: '{b}: {d}%',
          fontSize: 11
        }
      }]
    };
  }

  function showChartArea() {
    var empty = document.getElementById('chart-empty');
    var area = document.getElementById('chart-area');
    if (empty) empty.classList.add('hidden');
    if (area) area.classList.remove('hidden');
  }

  function resize() {
    if (chartInstance) {
      var chartArea = document.getElementById('chart-area');
      if (chartArea && chartArea.classList.contains('custom-size')) {
        chartInstance.resize({
          width: parseInt(chartArea.style.width, 10),
          height: parseInt(chartArea.style.height, 10)
        });
      } else {
        chartInstance.resize();
      }
    }
  }

  function getChartInstance() {
    return chartInstance;
  }

  return {
    render: render,
    resize: resize,
    getChartInstance: getChartInstance
  };
})();
