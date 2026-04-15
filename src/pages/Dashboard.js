import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Dashboard() {
  const [file, setFile] = useState(null);
  const [text, setText] = useState('');
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const loadSummaries = async () => {
    try {
      const res = await api.get('/summarize');
      setSummaries(res.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
      }
    }
  };

  useEffect(() => { loadSummaries(); }, []);

  const handleSummarize = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData();
    if (file) formData.append('document', file);
    if (text) formData.append('text', text);
    
    try {
      await api.post('/summarize', formData);
      setFile(null);
      setText('');
      // Reset file input UI manually if needed, but state is clear
      const fileInput = document.querySelector('.file-input');
      if (fileInput) fileInput.value = '';
      loadSummaries();
    } catch (err) {
      alert('Summarization failed: ' + (err.response?.data?.error || err.message));
    }
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div className="dashboard-container">
      <div className="header">
        <h2>Document Summarizer</h2>
        <button onClick={handleLogout} style={{ width: 'auto', padding: '0.5rem 1rem' }}>Logout</button>
      </div>

      <div className="card">
        <h3>New Summary</h3>
        <form onSubmit={handleSummarize} style={{ marginTop: '1rem' }}>
          <input type="file" className="file-input" onChange={e => setFile(e.target.files[0])} accept=".pdf,.docx" />
          <textarea placeholder="Or paste text here..." value={text} onChange={e => setText(e.target.value)} />
          <button type="submit" disabled={loading}>{loading ? 'Processing...' : 'Summarize'}</button>
        </form>
      </div>

      <div className="card">
        <h3>History</h3>
        <div style={{ marginTop: '1rem' }}>
          {summaries.map(s => (
            <div key={s._id} className="summary-item">
              <h4>{s.originalFilename} - {new Date(s.createdAt).toLocaleDateString()}</h4>
              <p>{s.summaryText}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
