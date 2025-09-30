import React, { useState, useMemo } from 'react';
import { Calculator, Clock, TrendingUp, AlertCircle, Calendar, FileDown, BarChart3, Plus, Trash2 } from 'lucide-react';

const ProductionPredictor = () => {
  const historicalData = {
    cutting: { avg: 145, min: 11, max: 322, samples: 45 },
    cnc_comet: { avg: 98, min: 15, max: 187, samples: 38 },
    cnc_pbx: { avg: 112, min: 7, max: 338, samples: 52 },
    cnc_satellite: { avg: 67, min: 7, max: 152, samples: 41 },
    connecting: { avg: 24, min: 2, max: 100, samples: 58 },
    gasket: { avg: 22, min: 3, max: 98, samples: 56 },
    hardware: { avg: 14, min: 1, max: 45, samples: 52 },
    finalAssembly: { avg: 12, min: 2, max: 67, samples: 48 }
  };

  const [orders, setOrders] = useState([
    { id: 1, name: '', quantity: '', productType: 'window', priority: 'normal', cncStation: 'cnc_comet' }
  ]);
  const [results, setResults] = useState(null);
  const [activeTab, setActiveTab] = useState('input');

  const productRequirements = {
    window: ['cutting', 'cnc', 'connecting', 'gasket', 'hardware', 'finalAssembly'],
    door: ['cutting', 'cnc', 'connecting', 'gasket', 'hardware', 'finalAssembly'],
    facade: ['cutting', 'cnc', 'connecting', 'finalAssembly'],
    construction: ['cutting', 'cnc', 'hardware', 'finalAssembly']
  };

  const workstationNames = {
    cutting: 'Cutting',
    cnc_comet: 'CNC - Comet',
    cnc_pbx: 'CNC - PBX',
    cnc_satellite: 'CNC - Satellite',
    connecting: 'Connecting',
    gasket: 'Gasket',
    hardware: 'Hardware',
    finalAssembly: 'Final Assembly'
  };

  const addOrder = () => {
    setOrders([...orders, {
      id: Date.now(),
      name: '',
      quantity: '',
      productType: 'window',
      priority: 'normal',
      cncStation: 'cnc_comet'
    }]);
  };

  const removeOrder = (id) => {
    if (orders.length > 1) {
      setOrders(orders.filter(o => o.id !== id));
    }
  };

  const updateOrder = (id, field, value) => {
    setOrders(orders.map(o => o.id === id ? { ...o, [field]: value } : o));
  };

  const calculateProduction = () => {
    const validOrders = orders.filter(o => o.quantity && parseInt(o.quantity) > 0);
    if (validOrders.length === 0) return;

    const today = new Date();
    const orderResults = validOrders.map(order => {
      const qty = parseInt(order.quantity);
      const requiredStations = productRequirements[order.productType];
      const priorityMultiplier = order.priority === 'high' ? 0.8 : order.priority === 'low' ? 1.2 : 1;
      
      let totalDays = 0;
      const stationDetails = [];
      let bottleneck = { station: '', days: 0 };

      requiredStations.forEach(station => {
        let data, stationName;
        
        if (station === 'cnc') {
          data = historicalData[order.cncStation];
          stationName = workstationNames[order.cncStation];
        } else {
          data = historicalData[station];
          stationName = workstationNames[station];
        }
        
        const daysNeeded = Math.ceil((qty / data.avg) * priorityMultiplier);
        const minDays = Math.ceil((qty / data.max) * priorityMultiplier);
        const maxDays = Math.ceil((qty / data.min) * priorityMultiplier);
        
        totalDays += daysNeeded;
        
        if (daysNeeded > bottleneck.days) {
          bottleneck = { station: stationName, days: daysNeeded };
        }
        
        stationDetails.push({
          name: stationName,
          days: daysNeeded,
          minDays,
          maxDays,
          avgDaily: data.avg
        });
      });

      const completionDate = new Date(today);
      completionDate.setDate(completionDate.getDate() + totalDays);

      return {
        orderId: order.id,
        orderName: order.name || `Order #${order.id}`,
        totalDays,
        stationDetails,
        quantity: qty,
        productType: order.productType,
        priority: order.priority,
        cncStation: order.cncStation,
        completionDate: completionDate.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        }),
        bottleneck
      };
    });

    const totalProductionDays = Math.max(...orderResults.map(r => r.totalDays));
    const allStations = new Set();
    orderResults.forEach(r => r.stationDetails.forEach(s => allStations.add(s.name)));

    setResults({
      orders: orderResults,
      totalProductionDays,
      completionDate: new Date(today.getTime() + totalProductionDays * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      }),
      allStations: Array.from(allStations)
    });
    
    setActiveTab('results');
  };

  const generatePDF = () => {
    if (!results) return;
    
    const content = `
PRODUCTION TIME ESTIMATE REPORT
Generated: ${new Date().toLocaleString()}
================================================

SUMMARY:
Total Production Time: ${results.totalProductionDays} days
Estimated Completion: ${results.completionDate}
Number of Orders: ${results.orders.length}

ORDERS:
${results.orders.map((order, idx) => `
${idx + 1}. ${order.orderName}
   Product: ${order.productType.toUpperCase()}
   Quantity: ${order.quantity} units
   Priority: ${order.priority.toUpperCase()}
   CNC Station: ${workstationNames[order.cncStation]}
   Estimated Time: ${order.totalDays} days
   Completion Date: ${order.completionDate}
   Bottleneck: ${order.bottleneck.station} (${order.bottleneck.days} days)
   
   Workstation Breakdown:
${order.stationDetails.map(s => `   - ${s.name}: ${s.days} days (${s.minDays}-${s.maxDays} days range)`).join('\n')}
`).join('\n')}

================================================
Note: Estimates based on historical production data.
Actual times may vary based on current workload and material availability.
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `production-estimate-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getMaterialRequirements = () => {
    if (!results) return null;
    
    const materials = {
      window: { glass: 2, frame: 1, hardware: 1, gasket: 4 },
      door: { panel: 1, frame: 1, hardware: 2, gasket: 4 },
      facade: { panels: 5, frame: 2, hardware: 3 },
      construction: { beams: 4, connectors: 8, hardware: 2 }
    };

    const totalMaterials = {};
    results.orders.forEach(order => {
      const reqs = materials[order.productType];
      Object.entries(reqs).forEach(([mat, qty]) => {
        totalMaterials[mat] = (totalMaterials[mat] || 0) + (qty * order.quantity);
      });
    });

    return totalMaterials;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Calculator className="w-8 h-8 text-indigo-600" />
              <h1 className="text-3xl font-bold text-gray-800">Production Time Predictor</h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('input')}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  activeTab === 'input' 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Input
              </button>
              <button
                onClick={() => results && setActiveTab('results')}
                disabled={!results}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  activeTab === 'results' 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50'
                }`}
              >
                Results
              </button>
              <button
                onClick={() => results && setActiveTab('calendar')}
                disabled={!results}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  activeTab === 'calendar' 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50'
                }`}
              >
                Calendar
              </button>
              <button
                onClick={() => results && setActiveTab('analysis')}
                disabled={!results}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  activeTab === 'analysis' 
                    ? 'bg-indigo-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50'
                }`}
              >
                Analysis
              </button>
            </div>
          </div>

          {activeTab === 'input' && (
            <div>
              <p className="text-gray-600 mb-6">
                Add multiple orders and calculate production time based on historical data
              </p>

              <div className="space-y-4 mb-6">
                {orders.map((order, idx) => (
                  <div key={order.id} className="border-2 border-gray-200 rounded-lg p-6 relative">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold text-gray-700">Order #{idx + 1}</h3>
                      {orders.length > 1 && (
                        <button
                          onClick={() => removeOrder(order.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                    
                    <div className="grid md:grid-cols-5 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Order Name
                        </label>
                        <input
                          type="text"
                          value={order.name}
                          onChange={(e) => updateOrder(order.id, 'name', e.target.value)}
                          className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          placeholder="Optional"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Quantity
                        </label>
                        <input
                          type="number"
                          value={order.quantity}
                          onChange={(e) => updateOrder(order.id, 'quantity', e.target.value)}
                          className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                          placeholder="Units"
                          min="1"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Product Type
                        </label>
                        <select
                          value={order.productType}
                          onChange={(e) => updateOrder(order.id, 'productType', e.target.value)}
                          className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="window">Window</option>
                          <option value="door">Door</option>
                          <option value="facade">Facade</option>
                          <option value="construction">Construction</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          CNC Station
                        </label>
                        <select
                          value={order.cncStation}
                          onChange={(e) => updateOrder(order.id, 'cncStation', e.target.value)}
                          className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="cnc_comet">Comet</option>
                          <option value="cnc_pbx">PBX</option>
                          <option value="cnc_satellite">Satellite</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Priority
                        </label>
                        <select
                          value={order.priority}
                          onChange={(e) => updateOrder(order.id, 'priority', e.target.value)}
                          className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="low">Low</option>
                          <option value="normal">Normal</option>
                          <option value="high">High</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={addOrder}
                  className="flex items-center gap-2 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-lg transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  Add Another Order
                </button>
                <button
                  onClick={calculateProduction}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-colors shadow-lg"
                >
                  Calculate Production Time
                </button>
              </div>
            </div>
          )}

          {activeTab === 'results' && results && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">Production Results</h2>
                <button
                  onClick={generatePDF}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition-colors"
                >
                  <FileDown className="w-5 h-5" />
                  Export Report
                </button>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl">
                  <div className="text-sm text-green-700 font-semibold mb-2">Total Production Time</div>
                  <div className="text-4xl font-bold text-green-700">{results.totalProductionDays} days</div>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl">
                  <div className="text-sm text-blue-700 font-semibold mb-2">Completion Date</div>
                  <div className="text-xl font-bold text-blue-700">{results.completionDate}</div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl">
                  <div className="text-sm text-purple-700 font-semibold mb-2">Total Orders</div>
                  <div className="text-4xl font-bold text-purple-700">{results.orders.length}</div>
                </div>
              </div>

              {results.orders.map((order, idx) => (
                <div key={idx} className="bg-white border-2 border-gray-200 rounded-xl p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">{order.orderName}</h3>
                      <p className="text-gray-600 capitalize">
                        {order.quantity} {order.productType}(s) - {order.priority} priority
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">Estimated Time</div>
                      <div className="text-2xl font-bold text-indigo-600">{order.totalDays} days</div>
                    </div>
                  </div>

                  <div className="bg-red-50 border-l-4 border-red-400 p-3 rounded mb-4">
                    <div className="text-sm font-semibold text-red-700">
                      Bottleneck: {order.bottleneck.station} ({order.bottleneck.days} days)
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {order.stationDetails.map((station, sIdx) => (
                      <div key={sIdx} className="bg-gray-50 p-4 rounded-lg">
                        <div className="font-semibold text-gray-800 mb-2">{station.name}</div>
                        <div className="text-2xl font-bold text-indigo-600">{station.days}d</div>
                        <div className="text-xs text-gray-500">
                          Range: {station.minDays}-{station.maxDays} days
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'calendar' && results && (
            <div>
              <div className="flex items-center gap-3 mb-6">
                <Calendar className="w-7 h-7 text-indigo-600" />
                <h2 className="text-2xl font-bold text-gray-800">Production Timeline</h2>
              </div>

              <div className="space-y-4">
                {results.orders.map((order, idx) => (
                  <div key={idx} className="bg-white border-2 border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-bold text-gray-800">{order.orderName}</h3>
                      <span className="bg-indigo-100 text-indigo-700 px-4 py-2 rounded-full font-semibold">
                        {order.completionDate}
                      </span>
                    </div>
                    
                    <div className="relative">
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-200"></div>
                      {order.stationDetails.map((station, sIdx) => (
                        <div key={sIdx} className="relative pl-8 pb-6 last:pb-0">
                          <div className="absolute left-0 top-2 w-4 h-4 bg-indigo-600 rounded-full -ml-1.5"></div>
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="font-semibold text-gray-800">{station.name}</div>
                                <div className="text-sm text-gray-600">
                                  {station.avgDaily} units/day average
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold text-indigo-600">{station.days} days</div>
                                <div className="text-xs text-gray-500">
                                  {station.minDays}-{station.maxDays}d range
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'analysis' && results && (
            <div>
              <div className="flex items-center gap-3 mb-6">
                <BarChart3 className="w-7 h-7 text-indigo-600" />
                <h2 className="text-2xl font-bold text-gray-800">Production Analysis</h2>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">Bottleneck Analysis</h3>
                  {results.orders.map((order, idx) => (
                    <div key={idx} className="mb-3 pb-3 border-b last:border-0">
                      <div className="font-semibold text-gray-700">{order.orderName}</div>
                      <div className="text-red-600">⚠ {order.bottleneck.station} - {order.bottleneck.days} days</div>
                    </div>
                  ))}
                  <div className="mt-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800">
                    <AlertCircle className="w-4 h-4 inline mr-2" />
                    Focus on optimizing these stations to reduce overall production time
                  </div>
                </div>

                <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">Material Requirements</h3>
                  {Object.entries(getMaterialRequirements() || {}).map(([material, qty]) => (
                    <div key={material} className="flex justify-between items-center mb-2 pb-2 border-b">
                      <span className="capitalize font-semibold text-gray-700">{material}</span>
                      <span className="text-lg font-bold text-indigo-600">{qty} units</span>
                    </div>
                  ))}
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
                    Ensure materials are available before production start
                  </div>
                </div>
              </div>

              <div className="bg-white border-2 border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">CNC Station Usage</h3>
                <div className="grid md:grid-cols-3 gap-4">
                  {['cnc_comet', 'cnc_pbx', 'cnc_satellite'].map(station => {
                    const count = results.orders.filter(o => o.cncStation === station).length;
                    const percentage = ((count / results.orders.length) * 100).toFixed(0);
                    return (
                      <div key={station} className="bg-gray-50 p-4 rounded-lg">
                        <div className="font-semibold text-gray-800 mb-2">
                          {workstationNames[station]}
                        </div>
                        <div className="text-3xl font-bold text-indigo-600">{count}</div>
                        <div className="text-sm text-gray-600">{percentage}% of orders</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductionPredictor;