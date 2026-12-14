import React, { Component } from 'react';
import AppErrorPage from './AppErrorPage.jsx';

export default class AppErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('V-Eval interface error:', error, info);
  }

  handlePreloadError = (event) => {
    event.preventDefault();
    this.showError(event.payload || new Error('Unable to load page module'));
  };

  handleWindowError = (event) => {
    // Resource errors such as a missing image do not replace the whole page.
    if (event.error) this.showError(event.error);
  };

  handleRejection = (event) => {
    this.showError(event.reason);
  };

  showError(error) {
    console.error('V-Eval unhandled interface error:', error);
    this.setState({ hasError: true });
  }

  componentDidMount() {
    window.addEventListener('vite:preloadError', this.handlePreloadError);
    window.addEventListener('error', this.handleWindowError);
    window.addEventListener('unhandledrejection', this.handleRejection);
  }

  componentWillUnmount() {
    window.removeEventListener('vite:preloadError', this.handlePreloadError);
    window.removeEventListener('error', this.handleWindowError);
    window.removeEventListener('unhandledrejection', this.handleRejection);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return <AppErrorPage />;
  }
}
