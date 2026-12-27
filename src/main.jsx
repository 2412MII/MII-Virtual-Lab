import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/manrope/index.css';
import './styles/global.css';
import './styles/equipment.css';
import './styles/workbench.css';
import { App } from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
