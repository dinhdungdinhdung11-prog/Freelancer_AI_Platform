import axios from 'axios';

// Khởi tạo cầu nối sang Django chạy ở cổng 8000
const api = axios.create({
    baseURL: 'http://127.0.0.1:8000/api/',
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    }
});

export default api;