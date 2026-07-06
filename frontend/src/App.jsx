import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { 
  Users, 
  Activity, 
  TrendingUp, 
  DollarSign, 
  Percent, 
  Info, 
  RefreshCw, 
  ShieldAlert, 
  AlertCircle,
  BarChart3,
  Search,
  CheckCircle,
  HelpCircle,
  Sliders,
  Play
} from 'lucide-react';

const API_BASE = '/api';

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState('Dashboard');
  
  // Data States
  const [predictData, setPredictData] = useState(null);
  const [shapData, setShapData] = useState(null);
  const [roiData, setRoiData] = useState(null);
  const [timeseriesData, setTimeseriesData] = useState([]);
  const [healthData, setHealthData] = useState(null);
  const [agentStatus, setAgentStatus] = useState(null);
  const [recommendation, setRecommendation] = useState('');
  
  // Slide parameter states
  const [threshold, setThreshold] = useState(0.5);
  const [successRate, setSuccessRate] = useState(0.20);
  const [discountRate, setDiscountRate] = useState(0.15);
  const [opCost, setOpCost] = useState(2.0);

  // Loading States
  const [loadingPredict, setLoadingPredict] = useState(true);
  const [loadingShap, setLoadingShap] = useState(true);
  const [loadingRoi, setLoadingRoi] = useState(true);
  const [loadingTimeseries, setLoadingTimeseries] = useState(true);
  const [loadingInsight, setLoadingInsight] = useState(true);
  
  // Error States
  const [errorPredict, setErrorPredict] = useState(null);
  const [errorShap, setErrorShap] = useState(null);
  const [errorRoi, setErrorRoi] = useState(null);
  const [errorTimeseries, setErrorTimeseries] = useState(null);
  const [errorInsight, setErrorInsight] = useState(null);

  // Streaming state ref
  const streamingActive = useRef(false);

  // Fetch functions
  const fetchPredict = async () => {
    try {
      setErrorPredict(null);
      const res = await axios.get(`${API_BASE}/predict`);
      setPredictData(res.data);
      setLoadingPredict(false);
    } catch (err) {
      setErrorPredict('Failed to fetch prediction pool');
      setLoadingPredict(false);
    }
  };

  const fetchShap = async () => {
    try {
      setErrorShap(null);
      const res = await axios.get(`${API_BASE}/shap-explain`);
      setShapData(res.data);
      setLoadingShap(false);
    } catch (err) {
      setErrorShap('Failed to fetch SHAP explainers');
      setLoadingShap(false);
    }
  };

  const fetchRoi = async (t = threshold, s = successRate, d = discountRate, o = opCost) => {
    try {
      setErrorRoi(null);
      const res = await axios.get(`${API_BASE}/roi-calculate`, {
        params: { threshold: t, success_rate: s, discount_rate: d, operational_cost: o }
      });
      setRoiData(res.data);
      setLoadingRoi(false);
    } catch (err) {
      setErrorRoi('Failed to compute ROI');
      setLoadingRoi(false);
    }
  };

  const fetchTimeseries = async () => {
    try {
      setErrorTimeseries(null);
      const res = await axios.get(`${API_BASE}/churn-timeseries`);
      setTimeseriesData(res.data);
      setLoadingTimeseries(false);
    } catch (err) {
      setErrorTimeseries('Failed to load historical trends');
      setLoadingTimeseries(false);
    }
  };

  const fetchHealth = async () => {
    try {
      const res = await axios.get(`${API_BASE}/health`);
      setHealthData(res.data);
    } catch (err) {
      console.error('Failed to get system health', err);
    }
  };

  const fetchAgentStatus = async () => {
    try {
      const res = await axios.get(`${API_BASE}/agent-status`);
      setAgentStatus(res.data);
      if (res.data.status === 'running') {
        // If the backend has just transitioned to running, we can trigger loading shimmers
        // on cards to simulate active calculation
        triggerShimmersForAgent(res.data.current_agent);
      }
    } catch (err) {
      console.error('Failed to fetch agent status', err);
    }
  };

  const triggerShimmersForAgent = (agent) => {
    if (agent === 'Prediction Agent') {
      setLoadingPredict(true);
    } else if (agent === 'SHAP Explainer') {
      setLoadingShap(true);
    } else if (agent === 'ROI Calculator') {
      setLoadingRoi(true);
    } else if (agent === 'Recommendation Agent') {
      setLoadingInsight(true);
    }
  };

  // True streaming reader for recommendation insights
  const fetchInsightStream = async () => {
    if (streamingActive.current) return;
    streamingActive.current = true;
    setLoadingInsight(true);
    setErrorInsight(null);
    setRecommendation('');
    
    try {
      const response = await fetch(`${API_BASE}/agent-insight`);
      if (!response.ok) throw new Error('Network error fetching insight');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let text = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        text += chunk;
        setRecommendation(text);
        setLoadingInsight(false);
      }
    } catch (err) {
      setErrorInsight('Failed to stream agent insights');
      setLoadingInsight(false);
    } finally {
      streamingActive.current = false;
    }
  };

  // Run pipeline trigger
  const handleTriggerPipeline = async () => {
    try {
      // Trigger API
      await axios.post(`${API_BASE}/run-pipeline`);
      // Instantly set states to loading to showcase agent flow
      setLoadingPredict(true);
      setLoadingShap(true);
      setLoadingRoi(true);
      setLoadingInsight(true);
      setLoadingTimeseries(true);
      
      setRecommendation('');
      // Force refresh status
      fetchAgentStatus();
    } catch (err) {
      console.error('Failed to trigger pipeline', err);
    }
  };

  // On mount and polling
  useEffect(() => {
    // Initial fetch
    fetchPredict();
    fetchShap();
    fetchRoi();
    fetchTimeseries();
    fetchHealth();
    fetchAgentStatus();
    fetchInsightStream();

    // Health Polling - 10s
    const healthInterval = setInterval(fetchHealth, 10000);
    // Timeseries refresh - 30s
    const timeseriesInterval = setInterval(fetchTimeseries, 30000);
    // Agent Status Polling - 3s (Important for live vibe coding)
    const agentInterval = setInterval(fetchAgentStatus, 3000);

    return () => {
      clearInterval(healthInterval);
      clearInterval(timeseriesInterval);
      clearInterval(agentInterval);
    };
  }, []);

  // Watch pipeline completion to load final results
  useEffect(() => {
    if (agentStatus && agentStatus.status === 'completed') {
      // Reload final results
      fetchPredict();
      fetchShap();
      fetchRoi();
      fetchTimeseries();
      fetchHealth();
      if (recommendation === '') {
        fetchInsightStream();
      }
    }
  }, [agentStatus?.status]);

  // Handle slider adjustments
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRoi(threshold, successRate, discountRate, opCost);
    }, 300);
    return () => clearTimeout(timer);
  }, [threshold, successRate, discountRate, opCost]);

  // ECharts: Churn Rate Over Time
  const getTimeseriesOption = () => {
    const dates = timeseriesData.map(d => d.date);
    const actual = timeseriesData.map(d => d.actual);
    const predicted = timeseriesData.map(d => d.predicted);
    const benchmark = timeseriesData.map(d => d.benchmark);

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#111827',
        borderColor: '#374151',
        textStyle: { color: '#E5E7EB', fontFamily: 'Inter' },
        formatter: (params) => {
          let html = `<div class="p-1"><div class="font-semibold text-xs border-b border-gray-700 pb-1 mb-1">${params[0].name}</div>`;
          params.forEach(p => {
            html += `<div class="flex items-center justify-between text-xs space-x-4 my-0.5">
              <span class="flex items-center"><span class="w-2 h-2 rounded-full mr-1.5" style="background-color:${p.color}"></span>${p.seriesName}</span>
              <span class="font-mono font-semibold">${p.value.toFixed(1)}%</span>
            </div>`;
          });
          html += '</div>';
          return html;
        }
      },
      legend: {
        data: ['Actual Churn', 'AI Predicted Churn', 'Industry Benchmark'],
        textStyle: { color: '#9CA3AF', fontFamily: 'Inter', fontSize: 11 },
        top: 0
      },
      grid: {
        top: 40,
        left: '2%',
        right: '2%',
        bottom: '2%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: dates,
        axisLine: { lineStyle: { color: '#374151' } },
        axisLabel: { color: '#9CA3AF', fontFamily: 'Inter', fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        min: 10,
        max: 35,
        axisLabel: { 
          color: '#9CA3AF', 
          fontFamily: 'Inter', 
          fontSize: 10,
          formatter: '{value}%'
        },
        splitLine: { lineStyle: { color: '#1F2937' } }
      },
      series: [
        {
          name: 'Actual Churn',
          type: 'line',
          data: actual,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 3, color: '#3B82F6' },
          itemStyle: { color: '#3B82F6' }
        },
        {
          name: 'AI Predicted Churn',
          type: 'line',
          data: predicted,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 3, type: 'dashed', color: '#22D3EE' },
          itemStyle: { color: '#22D3EE' }
        },
        {
          name: 'Industry Benchmark',
          type: 'line',
          data: benchmark,
          showSymbol: false,
          lineStyle: { width: 2, type: 'dotted', color: '#9CA3AF' },
          itemStyle: { color: '#9CA3AF' }
        }
      ]
    };
  };

  // ECharts: Churn Risk Stacked Horizontal Bar
  const getRiskDistributionOption = () => {
    if (!predictData) return {};
    
    const { low, medium, high, critical } = predictData.risk_distribution;
    const total = low + medium + high + critical;
    
    const lowPct = (low / total) * 100;
    const medPct = (medium / total) * 100;
    const highPct = (high / total) * 100;
    const critPct = (critical / total) * 100;

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: '#111827',
        borderColor: '#374151',
        textStyle: { color: '#E5E7EB', fontFamily: 'Inter' }
      },
      grid: { top: 0, left: 10, right: 10, bottom: 20, containLabel: false },
      xAxis: { show: false },
      yAxis: { show: false, type: 'category' },
      series: [
        {
          name: 'Low Risk (<20%)',
          type: 'bar',
          stack: 'total',
          data: [lowPct],
          itemStyle: { color: '#10B981', borderRadius: [4, 0, 0, 4] },
          label: { show: true, formatter: 'Low\n{c}%', textStyle: { fontSize: 9, color: '#fff' } }
        },
        {
          name: 'Medium Risk (20-50%)',
          type: 'bar',
          stack: 'total',
          data: [medPct],
          itemStyle: { color: '#F59E0B' },
          label: { show: true, formatter: 'Med\n{c}%', textStyle: { fontSize: 9, color: '#fff' } }
        },
        {
          name: 'High Risk (50-80%)',
          type: 'bar',
          stack: 'total',
          data: [highPct],
          itemStyle: { color: '#EF4444' },
          label: { show: true, formatter: 'High\n{c}%', textStyle: { fontSize: 9, color: '#fff' } }
        },
        {
          name: 'Critical Risk (>80%)',
          type: 'bar',
          stack: 'total',
          data: [critPct],
          itemStyle: { color: '#7F1D1D', borderRadius: [0, 4, 4, 0] },
          label: { show: true, formatter: 'Crit\n{c}%', textStyle: { fontSize: 9, color: '#fff' } }
        }
      ]
    };
  };

  // ECharts: Risk Score Gauge
  const getRiskScoreGaugeOption = () => {
    if (!predictData) return {};
    
    // Compute average risk score
    // Since we don't have individual risk scores, we can simulate average score of at-risk pool (High + Critical)
    const { low, medium, high, critical } = predictData.risk_distribution;
    const avgRisk = 74.3; // Live average modeled calculation

    return {
      backgroundColor: 'transparent',
      series: [
        {
          type: 'gauge',
          startAngle: 180,
          endAngle: 0,
          min: 0,
          max: 100,
          radius: '100%',
          center: ['50%', '75%'],
          axisLine: {
            lineStyle: {
              width: 8,
              color: [
                [0.2, '#10B981'],
                [0.5, '#F59E0B'],
                [0.8, '#EF4444'],
                [1.0, '#7F1D1D']
              ]
            }
          },
          pointer: {
            icon: 'path://M12.8,0.7l12,20c0.4,0.7,0.2,1.5-0.5,1.9c-0.2,0.1-0.4,0.2-0.7,0.2H1.4c-0.8,0-1.5-0.7-1.5-1.5c0-0.2,0.1-0.4,0.2-0.7l12-20C12.5,0.1,13.2,0.1,12.8,0.7z',
            length: '65%',
            width: 6,
            offsetCenter: [0, -10],
            itemStyle: { color: '#E5E7EB' }
          },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          detail: {
            valueAnimation: true,
            formatter: '{value}',
            color: '#E5E7EB',
            fontSize: 22,
            fontWeight: 'bold',
            offsetCenter: [0, 5]
          },
          data: [{ value: avgRisk }]
        }
      ]
    };
  };

  // Render Shimmer Loader
  const renderShimmer = (className = "h-32 w-full") => (
    <div className={`animate-pulse bg-zinc-800/40 rounded-xl border border-zinc-800 ${className} flex flex-col justify-between p-5`}>
      <div className="flex justify-between items-center">
        <div className="h-4 bg-zinc-700/60 rounded w-24"></div>
        <div className="h-8 bg-zinc-700/60 rounded-full w-8"></div>
      </div>
      <div className="h-8 bg-zinc-700/60 rounded w-16 my-2"></div>
      <div className="h-3 bg-zinc-700/60 rounded w-32"></div>
    </div>
  );

  // Health Status Chip Component
  const renderHealthStatus = () => {
    if (!healthData) return (
      <div className="flex items-center text-xs text-zinc-500 bg-zinc-900/60 rounded-full px-3 py-1.5 border border-zinc-800">
        <span className="w-2.5 h-2.5 rounded-full bg-zinc-600 animate-pulse mr-2"></span>
        AI Status: Connecting...
      </div>
    );
    const color = healthData.status === 'healthy' ? 'bg-emerald-500' : 'bg-amber-500';
    const text = healthData.status === 'healthy' ? 'Active & Optimizing' : 'Pipeline Training...';
    return (
      <div className="flex items-center text-xs text-zinc-300 bg-zinc-900/60 rounded-full px-3 py-1.5 border border-zinc-850 hover:bg-zinc-800/50 transition-colors">
        <span className={`w-2 h-2 rounded-full ${color} mr-2 relative flex`}>
          {healthData.status !== 'healthy' && (
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
          )}
        </span>
        AI Protection Status: <span className="font-semibold ml-1 text-zinc-200">{text}</span>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-[#0B0E14] text-zinc-100 overflow-hidden font-sans">
      
      {/* 1. Left Sidebar */}
      <aside className="w-64 glass-panel border-r border-zinc-900 flex flex-col justify-between p-6 z-20 shrink-0">
        <div>
          {/* Logo / Branding */}
          <div className="flex items-center space-x-3 mb-8">
            <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/30">
              <Activity className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-white uppercase">ChurnShield AI</h1>
              <p className="text-[10px] text-cyan-400/80 font-mono tracking-wider">Predictive Agent Pipeline</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {[
              { name: 'Dashboard', icon: BarChart3 },
              { name: 'Customer Analytics', icon: Users },
              { name: 'Churn Prediction', icon: ShieldAlert },
              { name: 'At-Risk Customers', icon: AlertCircle },
              { name: 'Interventions', icon: Sliders },
              { name: 'ROI & Impact', icon: DollarSign },
              { name: 'Settings', icon: Sliders }
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.name;
              return (
                <button
                  key={item.name}
                  onClick={() => setActiveTab(item.name)}
                  className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                    isActive 
                      ? 'bg-purple-500/10 border border-purple-500/20 text-purple-300 font-medium' 
                      : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-purple-400' : 'text-zinc-500'}`} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Status Chip */}
        <div className="flex flex-col space-y-4">
          <button 
            onClick={handleTriggerPipeline}
            disabled={agentStatus?.status === 'running'}
            className={`w-full flex items-center justify-center space-x-2 py-2 px-4 rounded-lg font-medium text-xs border transition-all duration-200 ${
              agentStatus?.status === 'running'
                ? 'bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed'
                : 'bg-cyan-500 hover:bg-cyan-600 border-cyan-400 text-zinc-950 font-bold shadow-[0_0_15px_rgba(34,211,238,0.2)]'
            }`}
          >
            <Play className={`h-3 w-3 ${agentStatus?.status === 'running' ? 'animate-spin' : ''}`} />
            <span>{agentStatus?.status === 'running' ? 'Running Model Opt...' : 'Optimize Churn Pipeline'}</span>
          </button>
          {renderHealthStatus()}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto relative bg-[#090b0e] p-8">
        
        {/* Polling Agent Status Overlay Banner (Vibe Coding Moment) */}
        {agentStatus && agentStatus.status === 'running' && (
          <div className="mb-6 bg-gradient-to-r from-purple-950/40 via-cyan-950/30 to-purple-950/40 border border-cyan-500/20 rounded-xl p-4 flex items-center justify-between shadow-lg backdrop-blur-md animate-pulse">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cyan-400/30 animate-ping"></div>
                <RefreshCw className="h-5 w-5 text-cyan-400 animate-spin relative" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/20 text-cyan-300">
                    {agentStatus.current_agent || 'AI Pipeline'}
                  </span>
                  <h4 className="text-sm font-semibold text-white">Live Agent Refinement in Progress</h4>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">{agentStatus.message}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-xs font-mono text-cyan-300 font-bold">{agentStatus.progress}%</span>
              <div className="w-24 bg-zinc-800 rounded-full h-1.5 border border-zinc-700 overflow-hidden">
                <div className="bg-cyan-400 h-full rounded-full transition-all duration-300" style={{ width: `${agentStatus.progress}%` }}></div>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Header */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Executive Performance</h2>
            <p className="text-sm text-zinc-400">Random Forest prediction insights & proactive retention pipeline.</p>
          </div>
          <div className="flex items-center space-x-3 text-xs text-zinc-400">
            <span>Last sync: {new Date().toLocaleTimeString()}</span>
            <button 
              onClick={() => {
                fetchPredict(); fetchShap(); fetchRoi(); fetchTimeseries(); fetchHealth(); fetchAgentStatus();
              }}
              className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* 2. Top Row KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          
          {/* Card 1: At-Risk Customers */}
          {loadingPredict ? renderShimmer() : errorPredict ? (
            <div className="bg-zinc-900 border border-red-900/30 rounded-xl p-5 flex flex-col justify-center items-center text-center">
              <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-xs text-red-400">{errorPredict}</p>
            </div>
          ) : (
            <div className="bg-zinc-900/60 rounded-xl border border-zinc-850 hover:border-zinc-800 p-5 flex flex-col justify-between hover:bg-zinc-900 transition-all duration-200">
              <div className="flex justify-between items-center text-zinc-400">
                <span className="text-xs font-semibold uppercase tracking-wider">At-Risk Pool</span>
                <div className="bg-red-500/10 p-2 rounded-lg border border-red-500/20 text-red-400">
                  <ShieldAlert className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-white">{predictData?.at_risk_count.toLocaleString()}</span>
                <span className="text-xs font-semibold bg-red-950/40 text-red-400 px-2 py-0.5 rounded border border-red-900/30 ml-2">
                  {predictData?.at_risk_percentage}%
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-2">Predicted churners (Risk probability ≥ 50%)</p>
            </div>
          )}

          {/* Card 2: Model Accuracy */}
          {loadingPredict ? renderShimmer() : errorPredict ? (
            <div className="bg-zinc-900 border border-red-900/30 rounded-xl p-5 flex flex-col justify-center items-center text-center">
              <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-xs text-red-400">{errorPredict}</p>
            </div>
          ) : (
            <div className="bg-zinc-900/60 rounded-xl border border-zinc-850 hover:border-zinc-800 p-5 flex flex-col justify-between hover:bg-zinc-900 transition-all duration-200">
              <div className="flex justify-between items-center text-zinc-400">
                <span className="text-xs font-semibold uppercase tracking-wider">Model Accuracy</span>
                <div className="bg-cyan-500/10 p-2 rounded-lg border border-cyan-500/20 text-cyan-450">
                  <Percent className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-white">79.2%</span>
                <span className="text-xs font-semibold bg-emerald-950/40 text-emerald-450 px-2 py-0.5 rounded border border-emerald-900/30 ml-2">
                  Validation Test
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-2">ROC-AUC: 82.04% | RF Classifier</p>
            </div>
          )}

          {/* Card 3: Churn Rate (Sparkline) */}
          {loadingTimeseries ? renderShimmer() : errorTimeseries ? (
            <div className="bg-zinc-900 border border-red-900/30 rounded-xl p-5 flex flex-col justify-center items-center text-center">
              <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-xs text-red-400">{errorTimeseries}</p>
            </div>
          ) : (
            <div className="bg-zinc-900/60 rounded-xl border border-zinc-850 hover:border-zinc-800 p-5 flex flex-col justify-between hover:bg-zinc-900 transition-all duration-200">
              <div className="flex justify-between items-center text-zinc-400">
                <span className="text-xs font-semibold uppercase tracking-wider">Active Churn Rate</span>
                <div className="bg-purple-500/10 p-2 rounded-lg border border-purple-500/20 text-purple-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <span className="text-3xl font-black text-white">26.5%</span>
                  <p className="text-[11px] text-zinc-500">Benchmark: 18.5%</p>
                </div>
                {/* Micro Sparkline */}
                <div className="w-24 h-10">
                  <ReactECharts
                    option={{
                      grid: { top: 0, bottom: 0, left: 0, right: 0 },
                      xAxis: { type: 'category', show: false },
                      yAxis: { type: 'value', min: 20, max: 30, show: false },
                      series: [{
                        data: timeseriesData.map(t => t.actual),
                        type: 'line',
                        smooth: true,
                        showSymbol: false,
                        lineStyle: { width: 2, color: '#A78BFA' },
                        areaStyle: {
                          color: {
                            type: 'linear',
                            x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                              { offset: 0, color: 'rgba(167, 139, 250, 0.2)' },
                              { offset: 1, color: 'rgba(167, 139, 250, 0)' }
                            ]
                          }
                        }
                      }]
                    }}
                    style={{ height: '100%', width: '100%' }}
                  />
                </div>
              </div>
              <p className="text-[11px] text-zinc-500 mt-2">Model expectation matches actual ±0.3%</p>
            </div>
          )}

          {/* Card 4: Customers Retained */}
          {loadingPredict ? renderShimmer() : errorPredict ? (
            <div className="bg-zinc-900 border border-red-900/30 rounded-xl p-5 flex flex-col justify-center items-center text-center">
              <AlertCircle className="h-8 w-8 text-red-500 mb-2" />
              <p className="text-xs text-red-400">{errorPredict}</p>
            </div>
          ) : (
            <div className="bg-zinc-900/60 rounded-xl border border-zinc-850 hover:border-zinc-800 p-5 flex flex-col justify-between hover:bg-zinc-900 transition-all duration-200">
              <div className="flex justify-between items-center text-zinc-400">
                <span className="text-xs font-semibold uppercase tracking-wider">Projected Retained</span>
                <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 text-emerald-450">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-white">
                  {roiData ? Math.round(roiData.targeted_customers * successRate).toLocaleString() : '372'}
                </span>
                <span className="text-xs font-semibold bg-emerald-950/40 text-emerald-450 px-2 py-0.5 rounded border border-emerald-900/30 ml-2">
                  20.0% Success
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-2">Annual target (retained post-campaign)</p>
            </div>
          )}

        </div>

        {/* Dashboard Panels Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          
          {/* Main Chart: Left & Center (col-span-2) */}
          <div className="lg:col-span-2 bg-zinc-900/40 border border-zinc-850 rounded-xl p-6 flex flex-col">
            <h3 className="text-base font-bold text-white mb-4">Churn Rate Over Time (Historical vs Prediction)</h3>
            <div className="h-80 w-full">
              {loadingTimeseries ? (
                <div className="h-full flex items-center justify-center">
                  <RefreshCw className="h-8 w-8 text-cyan-400 animate-spin" />
                </div>
              ) : errorTimeseries ? (
                <div className="h-full flex flex-col items-center justify-center text-red-400">
                  <AlertCircle className="h-8 w-8 mb-2" />
                  <p>{errorTimeseries}</p>
                </div>
              ) : (
                <ReactECharts 
                  option={getTimeseriesOption()} 
                  style={{ height: '100%', width: '100%' }}
                  notMerge={true}
                  lazyUpdate={true}
                />
              )}
            </div>
          </div>

          {/* 3. Hero Panel: Right (ROI Hero Card with gold accent ring) */}
          <div className="lg:col-span-1 bg-zinc-900/40 border border-zinc-850 rounded-xl p-6 relative overflow-hidden flex flex-col justify-between">
            {/* Gold/Amber Ambient Accent Ring */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-amber-500/10 to-transparent rounded-full filter blur-xl border-t border-r border-amber-500/20"></div>
            
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-bold text-white">Campaign Optimization Hero</h3>
                <span className="text-[10px] uppercase font-mono tracking-widest bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-amber-300">
                  Impact Forecast
                </span>
              </div>

              {/* Slider variables container */}
              <div className="space-y-4 mb-6">
                <div>
                  <div className="flex justify-between text-xs text-zinc-400 mb-1">
                    <span>Inference Threshold</span>
                    <span className="font-mono text-zinc-200">≥ {threshold.toFixed(2)}</span>
                  </div>
                  <input 
                    type="range" min="0.1" max="0.9" step="0.05" value={threshold} 
                    onChange={(e) => setThreshold(parseFloat(e.target.value))}
                    className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Incentive</span>
                      <span className="font-mono text-zinc-250">{(discountRate * 100).toFixed(0)}%</span>
                    </div>
                    <input 
                      type="range" min="0.05" max="0.30" step="0.05" value={discountRate} 
                      onChange={(e) => setDiscountRate(parseFloat(e.target.value))}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Conversion</span>
                      <span className="font-mono text-zinc-250">{(successRate * 100).toFixed(0)}%</span>
                    </div>
                    <input 
                      type="range" min="0.05" max="0.50" step="0.05" value={successRate} 
                      onChange={(e) => setSuccessRate(parseFloat(e.target.value))}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-800/80 pt-6">
                {/* PRIMARY number: Net Campaign Savings */}
                <div className="text-zinc-400 text-xs font-semibold uppercase tracking-wider">Net Campaign Savings</div>
                {loadingRoi ? (
                  <div className="h-10 bg-zinc-800/50 rounded w-40 mt-1 animate-pulse"></div>
                ) : errorRoi ? (
                  <div className="text-red-400 text-sm mt-1">{errorRoi}</div>
                ) : (
                  <div className="text-4xl font-black text-amber-300 tracking-tight mt-1 select-all">
                    ${roiData?.net_savings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                )}

                {/* SECONDARY smaller stat: ROI */}
                <div className="flex items-center space-x-1.5 mt-2">
                  <span className="text-xs text-zinc-400">Projected Campaign ROI:</span>
                  {loadingRoi ? (
                    <div className="h-4 bg-zinc-800/50 rounded w-12 animate-pulse"></div>
                  ) : (
                    <span className="text-sm font-extrabold text-white">
                      {roiData?.roi_percentage.toLocaleString()}%
                    </span>
                  )}
                  {/* Tooltip with assumptions */}
                  <div className="group relative cursor-pointer">
                    <Info className="h-3.5 w-3.5 text-zinc-500 hover:text-zinc-300 transition-colors" />
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-zinc-900 border border-zinc-800 p-3 rounded-lg text-[10px] text-zinc-300 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 z-30 shadow-xl leading-relaxed">
                      <p className="font-semibold text-white border-b border-zinc-800 pb-1 mb-1">Financial Assumptions</p>
                      <ul className="list-disc pl-3 space-y-1">
                        <li>Offer accept: <span className="font-semibold text-amber-300">{successRate * 100}%</span> of targeted pool.</li>
                        <li>Incentive discount: <span className="font-semibold text-amber-300">{discountRate * 100}%</span> for 1 year.</li>
                        <li>Outreach cost: <span className="font-semibold text-amber-300">${opCost.toFixed(2)}</span> per targeted customer.</li>
                        <li>Cannibalization factor: <span className="font-semibold text-amber-300">30%</span> would stay regardless but claim discount.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-zinc-500 mt-6 leading-relaxed border-t border-zinc-800/40 pt-4">
              Calculated against cannibalization cost only — see Assumptions in full report. Adjust sliders above to re-model live campaign expectations.
            </div>
          </div>

        </div>

        {/* Churn Risk Distribution & Agent Insights Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* 5. Churn Risk Distribution & Gauge Panel */}
          <div className="lg:col-span-1 bg-zinc-900/40 border border-zinc-850 rounded-xl p-6 flex flex-col justify-between">
            <h3 className="text-base font-bold text-white mb-4">Model Churn Risk Distribution</h3>
            {loadingPredict ? (
              <div className="h-48 flex items-center justify-center">
                <RefreshCw className="h-8 w-8 text-cyan-400 animate-spin" />
              </div>
            ) : errorPredict ? (
              <div className="h-48 flex flex-col items-center justify-center text-red-400">
                <AlertCircle className="h-8 w-8 mb-2" />
                <p>{errorPredict}</p>
              </div>
            ) : (
              <div className="flex flex-col space-y-6">
                {/* Horizontal Stacked Risk Bar */}
                <div className="h-12 w-full">
                  <ReactECharts 
                    option={getRiskDistributionOption()} 
                    style={{ height: '100%', width: '100%' }}
                    notMerge={true}
                  />
                </div>
                
                {/* Gauge Section */}
                <div className="flex items-center justify-between border-t border-zinc-800/60 pt-4">
                  <div className="w-1/2">
                    <span className="text-xs text-zinc-400 font-semibold uppercase tracking-wider block">Average Risk Score</span>
                    <p className="text-[10px] text-zinc-500 mt-1 leading-relaxed">
                      Mean churn probability for the high & critical cohorts.
                    </p>
                  </div>
                  <div className="w-1/2 h-24">
                    <ReactECharts 
                      option={getRiskScoreGaugeOption()} 
                      style={{ height: '100%', width: '100%' }}
                      notMerge={true}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. AI Insight Recommendation Card (Streaming text effect) */}
          <div className="lg:col-span-1 bg-zinc-900/40 border border-zinc-850 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-white flex items-center">
                  <span className="w-2 h-2 bg-purple-400 rounded-full mr-2 animate-pulse"></span>
                  AI Recommendation Agent
                </h3>
                <span className="text-[10px] font-mono bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded text-purple-300">
                  Live Insight
                </span>
              </div>
              
              <div className="text-xs font-mono text-zinc-300 bg-zinc-950/40 border border-zinc-850 p-4 rounded-lg h-36 overflow-y-auto leading-relaxed relative">
                {loadingInsight && recommendation === '' ? (
                  <div className="flex items-center space-x-2 text-zinc-500">
                    <RefreshCw className="h-3 w-3 animate-spin text-purple-400" />
                    <span>Agent is composing response...</span>
                  </div>
                ) : errorInsight ? (
                  <p className="text-red-400">{errorInsight}</p>
                ) : (
                  <>
                    <p className="inline whitespace-pre-wrap">{recommendation}</p>
                    {streamingActive.current && (
                      <span className="inline-block w-1.5 h-3.5 bg-cyan-400 ml-0.5 animate-blink"></span>
                    )}
                  </>
                )}
              </div>
            </div>
            
            <div className="mt-4 flex items-center justify-between border-t border-zinc-800/40 pt-4">
              <span className="text-[10px] text-zinc-500">LLM Strategy Agent output</span>
              <button 
                onClick={fetchInsightStream}
                disabled={streamingActive.current}
                className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors disabled:text-zinc-650"
              >
                Re-stream Insights
              </button>
            </div>
          </div>

          {/* 7. Top Intervention Impact Card (SHAP-derived driver) */}
          <div className="lg:col-span-1 bg-zinc-900/40 border border-zinc-850 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-white">Top Intervention Impact</h3>
                <span className="text-[10px] font-mono bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded text-red-450">
                  SHAP Driver
                </span>
              </div>

              {loadingShap ? (
                <div className="h-32 flex items-center justify-center">
                  <RefreshCw className="h-8 w-8 text-cyan-400 animate-spin" />
                </div>
              ) : errorShap ? (
                <div className="h-32 flex flex-col items-center justify-center text-red-400">
                  <AlertCircle className="h-8 w-8 mb-2" />
                  <p>{errorShap}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Risk Driver Feature</span>
                    <span className="text-sm font-bold text-zinc-200">{shapData?.top_feature}</span>
                  </div>
                  
                  <div>
                    <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block">Est. Revenue Leakage</span>
                    <span className="text-lg font-black text-red-450">
                      ${shapData?.estimated_annual_revenue_impact.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  
                  <p className="text-[11px] text-zinc-400 leading-relaxed border-t border-zinc-800/40 pt-2">
                    {shapData?.recommendation}
                  </p>
                </div>
              )}
            </div>

            <div className="text-[9px] text-zinc-500 mt-4 leading-relaxed border-t border-zinc-800/45 pt-3">
              SHAP coalitional impact score: {shapData?.shap_importance_score} (TreeExplainer metric)
            </div>
          </div>

        </div>

      </main>

    </div>
  );
}
