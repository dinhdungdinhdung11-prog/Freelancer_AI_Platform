import { useState } from 'react';
import api from '../api';

function Profile() {
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);

    // Tạm fix cứng ID = 1 (Hitori Goto) để test.
    const freelancerId = 1;

    const handleExtractCV = async () => {
        setLoading(true);
        setResult(null);
        try {
            const response = await api.post(`freelancers/${freelancerId}/extract_cv/`);
            setResult({ type: 'success', data: response.data });
        } catch (error) {
            setResult({ type: 'error', message: "Có lỗi xảy ra hoặc CV chưa được tải lên Django!" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
            <h2>Hồ sơ của Hitori Goto</h2>
            <p>Trạng thái CV: Đã tải lên hệ thống</p>

            <button
                onClick={handleExtractCV}
                disabled={loading}
                style={{
                    padding: '10px 20px',
                    backgroundColor: loading ? '#ccc' : '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: loading ? 'not-allowed' : 'pointer'
                }}
            >
                {loading ? '🤖 AI đang đọc và phân tích CV...' : '✨ Dùng AI Trích xuất Kỹ năng'}
            </button>

            {result && result.type === 'success' && (
                <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#e8f5e9', borderRadius: '5px' }}>
                    <h3 style={{ color: '#2e7d32' }}>Phân tích thành công!</h3>
                    <p><strong>Tóm tắt ứng viên:</strong> {result.data.message}</p>
                </div>
            )}

            {result && result.type === 'error' && (
                <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#ffebee', borderRadius: '5px', color: '#c62828' }}>
                    {result.message}
                </div>
            )}
        </div>
    );
}

export default Profile;