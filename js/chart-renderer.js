var ChartRenderer = (function () {
  'use strict';

  var chartInstance = null;

  var STYLE_DEFAULTS = {
    grid: { left: 80, right: 60, top: 60, bottom: 70 },
    xAxis: { min: null, max: null, nameGap: 35 },
    yAxis: { min: null, max: null, nameGap: 50 },
    label: { show: true, fontSize: 10, distance: 5, hideOverlap: true, color: null },
    bubbleSize: { min: 8, max: 60 },
    color: null,
    splitLineStyle: { type: 'dashed', color: '#999', width: 1 },
    axisOrigin: null,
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

  function calcSizeScale(rawData, sizeField, minSize, maxSize) {
    if (!sizeField) return null;
    var vals = [];
    rawData.forEach(function (row) {
      var v = row[sizeField];
      if (v !== null && v !== undefined && !isNaN(v)) vals.push(v);
    });
    if (vals.length === 0) return null;
    var dataMin = Math.min.apply(null, vals);
    var dataMax = Math.max.apply(null, vals);
    var range = dataMax - dataMin;
    if (range === 0) return { dataMin: dataMin, dataMax: dataMax, range: 1 };
    return { dataMin: dataMin, dataMax: dataMax, range: range };
  }

  function mapBubbleSize(value, scale, minSize, maxSize) {
    if (!scale) return minSize;
    return Math.round(minSize + (value - scale.dataMin) / scale.range * (maxSize - minSize));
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
    var sizeScale = calcSizeScale(rawData, sizeField, s.bubbleSize.min, s.bubbleSize.max);
    var idx = 0;

    rawData.forEach(function (row) {
      var x = row[xField];
      var y = row[yField];
      if (x === null || y === null) return;
      var name = labelField ? row[labelField] : '';
      var item = { value: [x, y], name: name || '' };

      if (sizeField && row[sizeField] !== null && row[sizeField] !== undefined && !isNaN(row[sizeField])) {
        item.symbolSize = mapBubbleSize(row[sizeField], sizeScale, s.bubbleSize.min, s.bubbleSize.max);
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
      title: {
        text: config.title || '',
        left: 'center',
        textStyle: { fontSize: 15, fontWeight: 600, color: '#333' }
      },
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: '#e0e0e0',
        textStyle: { color: '#333', fontSize: 12 },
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
        bottom: s.grid.bottom,
        containLabel: true
      },
      xAxis: {
        type: 'value',
        name: xField || '',
        nameLocation: 'center',
        nameGap: s.xAxis.nameGap,
        nameTextStyle: { fontSize: 12, color: '#333' },
        min: s.xAxis.min,
        max: s.xAxis.max,
        axisLine: { lineStyle: { color: '#ccc' } },
        axisTick: { lineStyle: { color: '#ccc' } },
        axisLabel: { color: '#666', fontSize: 11 },
        splitLine: { lineStyle: { color: '#eee', type: 'dashed' } }
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameLocation: 'center',
        nameGap: s.yAxis.nameGap,
        nameTextStyle: { fontSize: 12, color: '#333' },
        min: s.yAxis.min,
        max: s.yAxis.max,
        axisLine: { lineStyle: { color: '#ccc' } },
        axisTick: { lineStyle: { color: '#ccc' } },
        axisLabel: { color: '#666', fontSize: 11 },
        splitLine: { lineStyle: { color: '#eee', type: 'dashed' } }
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

    var markLines = [];

    if (s.axisOrigin) {
      if (s.axisOrigin.mode === 'onZero') {
        option.xAxis.axisLine = { onZero: true };
        option.yAxis.axisLine = { onZero: true };
      } else if (s.axisOrigin.mode === 'custom') {
        if (s.axisOrigin.x !== undefined && s.axisOrigin.x !== null) {
          if (s.axisOrigin.hideDefaultAxis !== false) {
            option.yAxis.axisLine = { show: false };
          }
          markLines.push({
            xAxis: s.axisOrigin.x,
            lineStyle: { type: 'solid', color: '#333', width: 1 },
            label: { show: false }
          });
        }
        if (s.axisOrigin.y !== undefined && s.axisOrigin.y !== null) {
          if (s.axisOrigin.hideDefaultAxis !== false) {
            option.xAxis.axisLine = { show: false };
          }
          markLines.push({
            yAxis: s.axisOrigin.y,
            lineStyle: { type: 'solid', color: '#333', width: 1 },
            label: { show: false }
          });
        }
      }
    }

    if (config.splitLine) {
      if (config.splitLine.x !== undefined) {
        markLines.push({ xAxis: config.splitLine.x, lineStyle: { type: s.splitLineStyle.type, color: s.splitLineStyle.color, width: s.splitLineStyle.width } });
      }
      if (config.splitLine.y !== undefined) {
        markLines.push({ yAxis: config.splitLine.y, lineStyle: { type: s.splitLineStyle.type, color: s.splitLineStyle.color, width: s.splitLineStyle.width } });
      }
    }

    if (markLines.length > 0) {
      option.series[0].markLine = { silent: true, symbol: 'none', data: markLines };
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
      title: {
        text: config.title || '',
        left: 'center',
        textStyle: { fontSize: 15, fontWeight: 600, color: '#333' }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: '#e0e0e0',
        textStyle: { color: '#333', fontSize: 12 }
      },
      grid: {
        left: s.grid.left,
        right: s.grid.right,
        top: s.grid.top,
        bottom: s.grid.bottom,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: '#ccc' } },
        axisTick: { lineStyle: { color: '#ccc' } },
        axisLabel: { rotate: 30, fontSize: 10, color: '#666', interval: 0 }
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameGap: s.yAxis.nameGap,
        nameTextStyle: { fontSize: 12, color: '#333' },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#666', fontSize: 11 },
        splitLine: { lineStyle: { color: '#eee', type: 'dashed' } },
        min: s.yAxis.min,
        max: s.yAxis.max
      },
      series: [{
        type: 'bar',
        data: seriesData,
        barMaxWidth: 40,
        itemStyle: s.color ? { color: s.color } : {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#6366f1' },
            { offset: 1, color: '#4f46e5' }
          ]),
          borderRadius: [3, 3, 0, 0]
        },
        label: {
          show: s.label.show,
          position: 'top',
          fontSize: s.label.fontSize,
          color: s.label.color || '#666'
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
      title: {
        text: config.title || '',
        left: 'center',
        textStyle: { fontSize: 15, fontWeight: 600, color: '#333' }
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: '#e0e0e0',
        textStyle: { color: '#333', fontSize: 12 }
      },
      grid: {
        left: s.grid.left,
        right: s.grid.right,
        top: s.grid.top,
        bottom: s.grid.bottom,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: categories,
        axisLine: { lineStyle: { color: '#ccc' } },
        axisTick: { lineStyle: { color: '#ccc' } },
        axisLabel: { rotate: 30, fontSize: 10, color: '#666', interval: 0 },
        boundaryGap: false
      },
      yAxis: {
        type: 'value',
        name: yField || '',
        nameGap: s.yAxis.nameGap,
        nameTextStyle: { fontSize: 12, color: '#333' },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#666', fontSize: 11 },
        splitLine: { lineStyle: { color: '#eee', type: 'dashed' } },
        min: s.yAxis.min,
        max: s.yAxis.max
      },
      series: [{
        type: 'line',
        data: hasObj ? pointStyles : values,
        smooth: 0.3,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: { color: s.color || '#4f46e5', width: 2 },
        itemStyle: { color: s.color || '#4f46e5', borderWidth: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: (s.color || '#4f46e5') + '33' },
            { offset: 1, color: (s.color || '#4f46e5') + '05' }
          ])
        },
        label: {
          show: s.label.show,
          fontSize: s.label.fontSize,
          color: s.label.color || '#666'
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
      title: {
        text: config.title || '',
        left: 'center',
        textStyle: { fontSize: 15, fontWeight: 600, color: '#333' }
      },
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        backgroundColor: 'rgba(255,255,255,0.96)',
        borderColor: '#e0e0e0',
        textStyle: { color: '#333', fontSize: 12 }
      },
      legend: {
        type: 'scroll',
        orient: 'vertical',
        right: 10,
        top: 60,
        bottom: 20,
        textStyle: { fontSize: 11, color: '#666' },
        pageTextStyle: { color: '#999' }
      },
      color: s.color && Array.isArray(s.color) ? s.color : [
        '#4f46e5', '#7c3aed', '#2563eb', '#0891b2', '#059669',
        '#d97706', '#dc2626', '#db2777', '#7c3aed', '#6366f1',
        '#0ea5e9', '#14b8a6', '#84cc16', '#f59e0b', '#f97316',
        '#ef4444', '#ec4899', '#8b5cf6', '#6d28d9', '#4338ca'
      ],
      series: [{
        type: 'pie',
        radius: ['20%', '60%'],
        center: ['40%', '55%'],
        data: data,
        label: {
          formatter: function (params) {
            if (params.percent < 3) return '';
            return params.name + ': ' + params.percent.toFixed(1) + '%';
          },
          fontSize: s.label.fontSize,
          color: s.label.color || '#333'
        },
        labelLine: {
          length: 10,
          length2: 15,
          lineStyle: { color: '#bbb' }
        },
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.15)' }
        },
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 }
      }]
    };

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
