import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { GoogleOAuthProvider } from '@react-oauth/google'
import './i18n'

const clientId = '535459234396-4ja3s3fcoa0fffkqihk718tr9brscaut.apps.googleusercontent.com'
console.log("Senior Debug: Google Client ID is", clientId);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={clientId}>
      <App />
    </GoogleOAuthProvider>
  </StrictMode>,
)
