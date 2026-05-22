import React, { useState, useEffect } from 'react';
import axios from '../api';

import { toast } from 'react-hot-toast';
const MoMoPaymentModal = ({ amount, orderInfo, onClose, onSuccess }) => {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState(''); // Store orderId for simulation
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds

  useEffect(() => {
    const initPayment = async () => {
      try {
        const { data } = await axios.post('/payments/momo-create/', {
          amount,
          order_info: orderInfo
        });
        setOrderId(data.orderId);
        // MoMo returns qrCodeUrl in sandbox or payUrl
        setQrCodeUrl(data.qrCodeUrl || data.payUrl || `MOCK_QR_${data.orderId}`);
      } catch (err) {
        console.error('MoMo Init Error', err);
        setError(err.response?.data?.error || 'Không thể khởi tạo thanh toán MoMo');
      } finally {
        setLoading(false);
      }
    };

    initPayment();
  }, [amount, orderInfo]);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Polling for payment status
  useEffect(() => {
    if (!qrCodeUrl || timeLeft <= 0) return;
    
    const checkStatus = setInterval(async () => {
        try {
            const { data } = await axios.get('/payments/wallet/');
            // If balance increased, assume success (simplified for demo)
            // In a real app, you'd check a specific transaction status
            if (data.recent_transactions[0]?.status === 'COMPLETED') {
                onSuccess();
                clearInterval(checkStatus);
            }
        } catch (err) {
            console.error('Status check error', err);
        }
    }, 5000);

    return () => clearInterval(checkStatus);
  }, [qrCodeUrl, timeLeft, onSuccess]);

  const handleSimulateSuccess = async () => {
    try {
      await axios.post('/payments/mock-payment-success/', {
        orderId: orderId,
        amount: amount
      });
      onSuccess();
    } catch (err) {
      console.error('Simulation failed', err);
      toast.error('Không thể giả lập thanh toán: ' + (err.response?.data?.error || err.message));
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-2xl overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50">
          <h2 className="text-xl font-bold text-slate-800">Thanh toán bằng MoMo</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-8">
          {loading ? (
            <div className="flex flex-col items-center py-20">
              <div className="w-12 h-12 border-4 border-pink-500/20 border-t-pink-500 rounded-full animate-spin"></div>
              <p className="mt-4 text-slate-500 font-medium">Đang tạo mã QR...</p>
            </div>
          ) : error ? (
            <div className="text-center py-20">
              <p className="text-red-500 font-bold mb-4">{error}</p>
              <button onClick={onClose} className="px-6 py-2 bg-slate-200 rounded-lg font-bold">Quay lại</button>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row gap-10 items-center">
              {/* QR Code Column */}
              <div className="flex-1 flex flex-col items-center border-r md:pr-10 border-slate-100">
                <div className="p-4 bg-white border-2 border-pink-500 rounded-2xl mb-4 shadow-inner">
                    {/* In a real app, use the qrCodeUrl from MoMo or generate it from payUrl */}
                    <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrCodeUrl)}`} 
                        alt="MoMo QR Code"
                        className="w-50 h-50"
                    />
                </div>
                <div className="text-center">
                    <p className="text-slate-400 text-sm mb-1 font-medium">Quét mã bằng ứng dụng MoMo</p>
                    <div className="inline-flex items-center gap-2 bg-pink-50 px-4 py-1.5 rounded-full text-pink-600 font-bold text-xs uppercase tracking-widest">
                        <span className="w-2 h-2 bg-pink-500 rounded-full animate-pulse"></span>
                        Đang chờ thanh toán
                    </div>
                </div>
              </div>

              {/* Instructions Column */}
              <div className="flex-1">
                <h3 className="font-bold text-slate-800 mb-6">Thực hiện theo hướng dẫn sau để thanh toán</h3>
                <ol className="space-y-6">
                  <li className="flex gap-4">
                    <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0">1</span>
                    <p className="text-slate-600 text-sm leading-relaxed">Mở ứng dụng <strong>MoMo</strong> trên điện thoại của bạn</p>
                  </li>
                  <li className="flex gap-4">
                    <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0">2</span>
                    <p className="text-slate-600 text-sm leading-relaxed">Chọn biểu tượng <strong>"Quét mã"</strong> ở góc trên bên phải màn hình</p>
                  </li>
                  <li className="flex gap-4">
                    <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500 shrink-0">3</span>
                    <p className="text-slate-600 text-sm leading-relaxed">Quét mã QR và chọn <strong>"Xác nhận"</strong> để hoàn tất thanh toán</p>
                  </li>
                </ol>

                <div className="mt-10 pt-10 border-t border-slate-100 text-center">
                    <p className="text-slate-400 text-xs font-medium uppercase tracking-[0.2em] mb-2">Mã QR sẽ hết hạn sau</p>
                    <div className="text-3xl font-black text-slate-800 tabular-nums">
                        {timeLeft > 0 ? (
                            <>
                                <span className={timeLeft < 60 ? 'text-red-500' : ''}>{formatTime(timeLeft)}</span> <span className="text-sm font-bold text-slate-400">giây</span>
                            </>
                        ) : (
                            <span className="text-red-500 text-lg">Mã QR đã hết hạn</span>
                        )}
                    </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t flex justify-between items-center">
            <button 
                onClick={handleSimulateSuccess}
                className="px-6 py-2.5 bg-emerald-500 text-white font-black rounded-lg hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 text-xs uppercase tracking-widest"
            >
                Xác nhận thanh toán (Demo)
            </button>
            <button 
                onClick={onClose}
                className="px-8 py-2.5 text-slate-500 font-bold hover:bg-slate-200 rounded-lg transition-colors text-xs uppercase tracking-widest"
            >
                Hủy giao dịch
            </button>
        </div>
      </div>
    </div>
  );
};

export default MoMoPaymentModal;
