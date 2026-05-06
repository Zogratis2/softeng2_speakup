// src/App.jsx
import { BrowserRouter as Router } from 'react-router-dom';
import './App.css';
import "../public/fonts/fonts.css";
import { ThemeProvider } from "./contexts/ThemeContext";
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/Toast/Toast';
import AppContent from './AppContent';

function App() {
  return (
    <Router>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;