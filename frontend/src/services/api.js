import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api', 
});

// 1. Add Token to requests
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// 2. Handle Errors (The Fixed Version)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    // If Backend says "Unauthorized" (401)
    if (error.response && error.response.status === 401) {
      
      // CRITICAL FIX: Only redirect if we are NOT already on the login page
      if (window.location.pathname !== '/login') {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default API;