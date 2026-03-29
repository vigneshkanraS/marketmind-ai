import axios from 'axios';

const BASE_URL = 'http://localhost:8000';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Health check
export const checkHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

// Radar endpoints
export const getRadarSignals = async () => {
  const response = await api.get('/radar/signals');
  return response.data;
};

// Pattern endpoints
export const getPatterns = async (symbol: string) => {
  const response = await api.get(`/patterns/${symbol}`);
  return response.data;
};

// Chat endpoints
export const sendChatMessage = async (message: string, portfolio: any[]) => {
  const response = await api.post('/api/chat/send', {
    message,
    portfolio
  });
  return response.data;
};

// FII/DII endpoints
export const getFIIData = async () => {
  const response = await api.get('/api/fii/data');
  return response.data;
};

// Video endpoints
export const generateVideo = async (payload: any) => {
  const response = await api.post('/api/video/generate', payload, {
    responseType: 'blob',
    timeout: 120000,
  });
  return response.data;
};