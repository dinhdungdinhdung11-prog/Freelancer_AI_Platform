import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import axios from '../api';

// Load Stripe outside of component to avoid recreating Stripe object on every render
const stripePromise = loadStripe('pk_test_placeholder'); // Replace with your actual public key

const CheckoutForm = ({ amount, onSuccess, onClose }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const { error: submitError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/wallet`,
      },
      redirect: 'if_required', // Handle success without redirect if possible
    });

    if (submitError) {
      setError(submitError.message);
      setProcessing(false);
    } else {
      // Success!
      onSuccess();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
      <div className="bg-white/[0.03] p-8 rounded-[2rem] border border-white/5 flex justify-between items-center mb-8">
        <span className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Deposit Amount</span>
        <span className="text-3xl font-black text-white">${parseFloat(amount).toFixed(2)}</span>
      </div>

      <div className="stripe-element-container p-6 bg-white/[0.02] rounded-2xl border border-white/10">
        <PaymentElement 
            options={{
                layout: 'tabs',
                theme: 'night',
                variables: {
                    colorPrimary: '#10b981',
                    colorBackground: '#0a1110',
                    colorText: '#ffffff',
                    colorDanger: '#ef4444',
                    fontFamily: 'Inter, system-ui, sans-serif',
                    spacingUnit: '4px',
                    borderRadius: '12px',
                }
            }}
        />
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-2xl text-center font-bold animate-shake">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="py-4 text-slate-500 font-bold hover:text-white transition-colors text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="py-4 bg-emerald-500 text-slate-950 font-black rounded-2xl shadow-xl shadow-emerald-500/10 hover:bg-emerald-400 hover:-translate-y-1 transition-all active:translate-y-0 disabled:opacity-50"
        >
          {processing ? 'Processing...' : 'Pay Now'}
        </button>
      </div>
    </form>
  );
};

const PaymentModal = ({ amount, onClose, onSuccess }) => {
  const [clientSecret, setClientSecret] = useState('');

  useEffect(() => {
    // Create PaymentIntent as soon as the modal opens
    const getClientSecret = async () => {
      try {
        const { data } = await axios.post('/payments/create-payment-intent/', { amount });
        setClientSecret(data.clientSecret);
      } catch (err) {
        console.error('Failed to get client secret', err);
      }
    };
    getClientSecret();
  }, [amount]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#050808]/95 backdrop-blur-md animate-fade-in">
      <div className="bg-[#0a1110] w-full max-w-xl rounded-[3rem] p-10 md:p-14 border border-white/10 shadow-[0_0_100px_rgba(16,185,129,0.1)] animate-scale-up relative overflow-hidden">
        
        {/* Decor */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-500 to-transparent"></div>
        
        {!clientSecret ? (
          <div className="py-20 flex flex-col items-center gap-6">
            <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
            <p className="text-emerald-500 font-black uppercase tracking-widest text-xs">Initializing Secure Payment...</p>
          </div>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <div className="mb-10 text-center">
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Complete Payment</h2>
                <p className="text-slate-500 text-sm font-medium">Powered by Stripe • Secure & Encrypted</p>
            </div>
            <CheckoutForm amount={amount} onSuccess={onSuccess} onClose={onClose} />
          </Elements>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;
