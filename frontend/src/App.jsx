import React, { useState } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { Upload, BarChart3, MessageSquare, Image as ImageIcon, Link as LinkIcon, Hash } from 'lucide-react';
import './App.css';
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const App = () => {
  const [file, setFile] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState('Overall');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  // 1. File Upload Handle
  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    setFile(uploadedFile);

    const formData = new FormData();
    formData.append('file', uploadedFile);

    try {
      const res = await axios.post('http://localhost:8000/upload', formData);
      setUsers(res.data.users);
    } catch (err) {
      console.error("Upload error", err);
    }
  };

  // 2. Analysis Fetch
  const showAnalysis = async () => {
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:8000/analyze', { selected_user: selectedUser });
      setData(res.data);
    } catch (err) {
      console.error("Analysis error", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md p-6">
        <h1 className="text-xl font-bold mb-6 flex items-center gap-2">
          <MessageSquare className="text-green-500" /> WA Analyzer
        </h1>
        
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Upload Chat File</label>
          <input type="file" onChange={handleFileUpload} className="text-sm w-full" />
        </div>

        {users.length > 0 && (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">Select User</label>
            <select 
              className="w-full p-2 border rounded"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
            >
              {users.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
        )}

        <button 
          onClick={showAnalysis}
          disabled={!file || loading}
          className="w-full bg-green-500 text-white py-2 rounded hover:bg-green-600 disabled:bg-gray-300"
        >
          {loading ? 'Analyzing...' : 'Show Analysis'}
        </button>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {data ? (
          <div className="space-y-8">
            {/* Top Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <StatCard title="Total Messages" value={data.stats.messages} icon={<MessageSquare />} color="bg-blue-500" />
              <StatCard title="Total Words" value={data.stats.words} icon={<Hash />} color="bg-green-500" />
              <StatCard title="Media Shared" value={data.stats.media} icon={<ImageIcon />} color="bg-orange-500" />
              <StatCard title="Links Shared" value={data.stats.links} icon={<LinkIcon />} color="bg-purple-500" />
            </div>

            {/* Timelines */}
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Monthly Timeline</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.monthly_timeline}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="message" stroke="#10b981" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Wordcloud */}
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">Wordcloud</h2>
                <img 
                  src={`data:image/png;base64,${data.charts.wordcloud}`} 
                  alt="Wordcloud" 
                  className="w-full rounded"
                />
              </div>

              {/* Emoji Pie Chart */}
              <div className="bg-white p-6 rounded-lg shadow">
                <h2 className="text-lg font-semibold mb-4">Top Emojis</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.analysis.emojis.slice(0, 5)}
                        dataKey="count"
                        nameKey="emoji"
                        cx="50%" cy="50%"
                        outerRadius={80}
                        label
                      >
                        {data.analysis.emojis.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <Upload size={48} className="mb-4" />
            <p>Please upload a file and click "Show Analysis" to begin.</p>
          </div>
        )}
      </main>
    </div>
  );
};

// Reusable Stat Card Component
const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white p-6 rounded-lg shadow flex items-center gap-4">
    <div className={`${color} p-3 rounded-full text-white`}>{icon}</div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  </div>
);

export default App;