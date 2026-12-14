import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import 'katex/dist/katex.min.css'
import App from './App.jsx'
import { ThemeProvider } from '@mui/material/styles'
import vevalMuiTheme from './theme/muiTheme.js'
import { ToastProvider } from './context/ToastContext.jsx'
import FormValidationBoundary from './components/common/FormValidationBoundary.jsx'
import GlobalLoadingIndicator from './components/common/GlobalLoadingIndicator.jsx'
import AppErrorBoundary from './components/common/AppErrorBoundary.jsx'
import AppErrorPage from './components/common/AppErrorPage.jsx'

const previewError = import.meta.env.DEV && new URLSearchParams(window.location.search).get('preview') === 'error';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppErrorBoundary>
      {previewError ? <AppErrorPage /> : (
      <ThemeProvider theme={vevalMuiTheme}>
        <ToastProvider>
          <GlobalLoadingIndicator />
          <FormValidationBoundary><App /></FormValidationBoundary>
        </ToastProvider>
      </ThemeProvider>
      )}
    </AppErrorBoundary>
  </StrictMode>,
)

