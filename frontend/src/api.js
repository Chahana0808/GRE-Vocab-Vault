import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

export const getWords = (params) => API.get('/words', { params });
export const getStats = () => API.get('/words/stats');
export const addWord = (data) => API.post('/words', data);
export const updateWord = (id, data) => API.put(`/words/${id}`, data);
export const deleteWord = (id) => API.delete(`/words/${id}`);
