var ChartRenderer = (function () {
  'use strict';

  var chartInstance = null;

  var STYLE_DEFAULTS = {
    grid: { left: 60, right: 40, top: 60, bottom: 60 },
    xAxis: { min: null, max: null, nameGap: 30 },
    yAxis: { min: null, max: null, nameGap: 40 },
    label: { show: true, fontSize: 10, distance: 5, hideOverlap: true, color: null },
    bubbleSize: { min: 8, max: 60 },
    color: null,
    splitLineStyle: { type: 'dashed', color: '#999', width: 1 },
    highlightItems: []
  };

  function mergeStyle(config) {
    var style = config.style || {};
    var result = {};
    Object.keys(STYLE_DEFAULTS).forEach(function (key) {
      if (typeof STYLE_DEFAULTS[key] === 'object' && !Array.isArray(STYLE_DEFAULTS[key])) {
        result[key] = Object.assign({}, STYLE_DEFAULTS[key], style[key] || {});
      } else {
        result[key] = style[key] !== undefined ? style[key] : STYLE_DEFAULTS[key];
      }
    });
    return result;
  }

  function buildHighlightMap(items) {
    var map = {};
    (items || []).forEach(function (h) {
      if (h.name) map[h.name] = h;
    });
    return map;
  }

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

    var option = buildOption(config, rawData);
    if (option) {
      chartInstance.setOption(option, true);
    }

    if (typeof App !== 'undefined' && App.showToolbar) {
      App.showToolbar();
    }
  }

  function update(config, rawData) {
    if (!chartInstance || !config) return;

    var option = buildOption(config, rawData);
    if (option) {
      chartInstance.setOption(option);
    }
  }

  function buildOption(config, rawData) {
    switch (config.chartType) {
      case 'scatter': return buildScatterOption(config, rawData);
      case 'bar': return buildBarOption(config, rawData);
      case 'line': return buildLineOption(config, rawData);
      case 'pie': return buildPieOption(config, rawData);
      default:
        App.showToast('不支持的图表类型: ' + config.chartType, 'error');
        return null;
    }
  }

  function buildScatterOption(config, rawData) {
    var s = mergeStyle(config);
    var data = [];
    var validRows = [];
    var xField = config.xField;
    var yField = config.yField;
    var labelField = config.labelField;
    var sizeField = config.sizeField;
    var positions = ['top', 'bottom', 'right', 'left'];
    var highlightMap = buildHighlightMap(s.highlightItems);
    var idx = 0;

    rawData.forEach(function (row) {
      var x = row[xField];
      var y = row[yField];
      if (x === null || y === null) return;
      var name = labelField ? row[labelField] : '';
      var item = { value: [x, y], name: name || '' };

      if (sizeField && row[sizeField] !== null && row[sizeField] !== undefined) {
        item.symbolSize = Math.max(s.bubbleSize.min, Math.min(s.bubbleSize.max, row[sizeField] * 10));
      }

      var hl = highlightMap[name];
      if (hl) {
        if (hl.color) {
          item.itemStyle = { color: hl.color };
        }
        if (hl.symbolSize) {
          item.symbolSize = hl.symbolSize;
        }
        item.label = { position: hl.labelPosition || positions[idx % positions.length] };
        if (hl.labelColor) item.label.color = hl.labelColor;
      } else {
        item.label = { position: positions[idx % positions.length] };
      }
      idx++;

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
        left: s.grid.left,
        right: s.grid.right,
        top: s.grid.top,
        bottom: s.grid.bottom
      },
      xAxis: {
        type: 'value',
        name: xField || '',
        nameLocation: 'center',
        nameGap: s.xAxis.nameGap,
        min: s.xAxis.min,
        max: s.xAxis.max
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameLocation: 'center',
        nameGap: s.yAxis.nameGap,
        min: s.yAxis.min,
        max: s.yAxis.max
      },
      series: [{
        type: 'scatter',
        data: data,
        label: {
          show: s.label.show,
          formatter: function (params) { return params.name || ''; },
          fontSize: s.label.fontSize,
          distance: s.label.distance,
          color: s.label.color || undefined
        },
        labelLine: {
          show: true,
          length: 5,
          length2: 3,
          lineStyle: { color: '#999', width: 1 }
        },
        emphasis: { focus: 'series' },
        itemStyle: s.color ? { color: s.color } : undefined
      }],
      labelLayout: {
        moveOverlap: 'shiftY',
        hideOverlap: s.label.hideOverlap
      }
    };

    if (config.splitLine) {
      var markLines = [];
      if (config.splitLine.x !== undefined) {
        markLines.push({ xAxis: config.splitLine.x, lineStyle: { type: s.splitLineStyle.type, color: s.splitLineStyle.color, width: s.splitLineStyle.width } });
      }
      if (config.splitLine.y !== undefined) {
        markLines.push({ yAxis: config.splitLine.y, lineStyle: { type: s.splitLineStyle.type, color: s.splitLineStyle.color, width: s.splitLineStyle.width } });
      }
      if (markLines.length > 0) {
        option.series[0].markLine = { data: markLines };
      }
    }

    return option;
  }

  function buildBarOption(config, rawData) {
    var s = mergeStyle(config);
    var categories = [];
    var values = [];
    var itemStyles = [];
    var xField = config.xField;
    var yField = config.yField;
    var labelField = config.labelField;
    var highlightMap = buildHighlightMap(s.highlightItems);

    rawData.forEach(function (row) {
      var val = row[yField];
      if (val === null) return;
      var label = labelField ? row[labelField] : row[xField];
      categories.push(label || '');
      values.push(val);

      var hl = highlightMap[label];
      if (hl && hl.color) {
        itemStyles.push({ value: val, itemStyle: { color: hl.color } });
      } else {
        itemStyles.push(val);
      }
    });

    var seriesData = itemStyles.some(function (d) { return typeof d === 'object'; }) ? itemStyles : values;

    return {
      title: { text: config.title || '', left: 'center' },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      grid: {
        left: s.grid.left,
        right: s.grid.right,
        top: s.grid.top,
        bottom: s.grid.bottom
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { rotate: 30, fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameGap: s.yAxis.nameGap,
        min: s.yAxis.min,
        max: s.yAxis.max
      },
      series: [{
        type: 'bar',
        data: seriesData,
        itemStyle: s.color ? { color: s.color } : { color: '#4f46e5' },
        label: {
          show: s.label.show,
          position: 'top',
          fontSize: s.label.fontSize,
          color: s.label.color || undefined
        }
      }]
    };
  }

  function buildLineOption(config, rawData) {
    var s = mergeStyle(config);
    var categories = [];
    var values = [];
    var xField = config.xField;
    var yField = config.yField;
    var labelField = config.labelField;
    var highlightMap = buildHighlightMap(s.highlightItems);
    var pointStyles = [];

    rawData.forEach(function (row) {
      var val = row[yField];
      if (val === null) return;
      var label = labelField ? row[labelField] : row[xField];
      categories.push(label || '');

      var hl = highlightMap[label];
      if (hl) {
        var pt = { value: val };
        if (hl.color) pt.itemStyle = { color: hl.color };
        if (hl.symbolSize) pt.symbolSize = hl.symbolSize;
        pointStyles.push(pt);
      } else {
        pointStyles.push(val);
      }
    });

    var hasObj = pointStyles.some(function (d) { return typeof d === 'object'; });

    return {
      title: { text: config.title || '', left: 'center' },
      tooltip: { trigger: 'axis' },
      grid: {
        left: s.grid.left,
        right: s.grid.right,
        top: s.grid.top,
        bottom: s.grid.bottom
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLabel: { rotate: 30, fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameGap: s.yAxis.nameGap,
        min: s.yAxis.min,
        max: s.yAxis.max
      },
      series: [{
        type: 'line',
        data: hasObj ? pointStyles : values,
        smooth: true,
        lineStyle: { color: s.color || '#4f46e5' },
        itemStyle: { color: s.color || '#4f46e5' },
        label: {
          show: s.label.show,
          fontSize: s.label.fontSize,
          color: s.label.color || undefined
        }
      }]
    };
  }

  function buildPieOption(config, rawData) {
    var s = mergeStyle(config);
    var data = [];
    var labelField = config.labelField;
    var xField = config.xField;
    var highlightMap = buildHighlightMap(s.highlightItems);

    rawData.forEach(function (row) {
      var val = row[xField];
      if (val === null) return;
      var name = labelField ? row[labelField] : '';
      var item = { name: name, value: val };

      var hl = highlightMap[name];
      if (hl && hl.color) {
        item.itemStyle = { color: hl.color };
      }
      data.push(item);
    });

    var option = {
      title: { text: config.title || '', left: 'center' },
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        type: 'scroll',
        orient: 'vertical',
        right: s.grid.right,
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
          fontSize: s.label.fontSize,
          color: s.label.color || undefined
        }
      }]
    };

    if (s.color && Array.isArray(s.color)) {
      option.color = s.color;
    }

    return option;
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
    update: update,
    resize: resize,
    getChartInstance: getChartInstance
  };
})();
