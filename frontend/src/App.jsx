import { useState, useEffect } from 'react';
import api from './api'; // Import file cấu hình Axios vừa tạo
import './App.css'; // Giữ lại file CSS mặc định cho đẹp nhé

function App() {
  // state lưu trữ danh sách công việc và trạng thái loading
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // useEffect sẽ chạy 1 lần duy nhất ngay khi trang web vừa bật lên
  useEffect(() => {
    // Gọi sang Django: GET http://127.0.0.1:8000/api/jobs/
    api.get('jobs/')
      .then((response) => {
        setJobs(response.data); // Cất dữ liệu JSON vào state
        setLoading(false);
      })
      .catch((err) => {
        console.error("Lỗi rùi:", err);
        setError("Không thể kết nối tới Backend. Hãy kiểm tra server Django!");
        setLoading(false);
      });
  }, []);

  // Giao diện lúc đang chờ lấy dữ liệu
  if (loading) return <h2>Đang kết nối tới AI Platform... ⏳</h2>;

  // Giao diện nếu có lỗi
  if (error) return <h2 style={{ color: 'red' }}>{error}</h2>;

  // Giao diện chính thức khi đã có data
  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>🚀 Danh sách Dự án (Lấy từ Django)</h1>

      {jobs.length === 0 ? (
        <p>Chưa có công việc nào trong Database.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {jobs.map((job) => (
            <div
              key={job.id}
              style={{
                border: '1px solid #ddd',
                padding: '15px',
                borderRadius: '8px',
                textAlign: 'left',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              <h2 style={{ marginTop: 0, color: '#007bff' }}>{job.title}</h2>
              <p><strong>💰 Ngân sách:</strong> {Number(job.budget).toLocaleString('vi-VN')} VNĐ</p>
              <p><strong>📅 Ngày đăng:</strong> {new Date(job.created_at).toLocaleDateString('vi-VN')}</p>

              {/* Nếu API của bạn có lồng sẵn mảng requirements thì in ra luôn */}
              {job.requirements && job.requirements.length > 0 && (
                <div>
                  <strong>🛠 Kỹ năng yêu cầu:</strong>
                  <ul>
                    {job.requirements.map((req, index) => (
                      <li key={index}>{req.skill_name || "Kỹ năng"} (Trọng số: {req.weight})</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;