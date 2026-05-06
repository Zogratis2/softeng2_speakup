import React from 'react';
import Button from "../../components/Button/Button";
import './ErrorBoundary.css';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            countdown: 30, // Countdown timer in seconds
            autoReloadEnabled: true // Flag to enable/disable auto-reload
        };
        this.timerInterval = null;
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        // Log the error
        console.error('Error caught by boundary:', error, errorInfo);
        this.setState({ errorInfo });
        this.setThemeColor("#0078D7")

        // Save to localStorage
        const errors = JSON.parse(localStorage.getItem('app_errors') || '[]');
        errors.push({
            message: error.message,
            stack: error.stack,
            timestamp: new Date().toISOString(),
            url: window.location.href
        });
        localStorage.setItem('app_errors', JSON.stringify(errors.slice(-10))); // Keep last 10 errors

        // Start auto-reload countdown
        this.startAutoReload();
    }

    componentWillUnmount() {
        // Clear timer when component unmounts
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
    }

    startAutoReload = () => {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }

        this.timerInterval = setInterval(() => {
            this.setState(prevState => ({
                countdown: prevState.countdown - 1
            }), () => {
                if (this.state.countdown <= 0 && this.state.autoReloadEnabled) {
                    // Clear interval and reload
                    clearInterval(this.timerInterval);
                    window.location.reload();
                }
            });
        }, 1000);
    };

    handleReload = () => {
        // Clear timer and reload immediately
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
        window.location.reload();
    };

    handleCancelAutoReload = () => {
        // Cancel auto-reload and clear timer
        this.setState({ autoReloadEnabled: false });
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    };

    handleCopyError = () => {
        const errorText = `${this.state.error?.stack || this.state.error?.message}\n\n${this.state.errorInfo?.componentStack || ''}`;
        navigator.clipboard.writeText(errorText);
    };

    handleClearErrors = () => {
        localStorage.removeItem('app_errors');
        this.setState({ hasError: false, error: null, errorInfo: null });
        // Cancel auto-reload if clearing errors
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }
    };

    setThemeColor = (color) => {
        let themeColor = document.querySelector('meta[name="theme-color"]');

        if (!themeColor) {
            // Create meta tag if it doesn't exist
            themeColor = document.createElement('meta');
            themeColor.setAttribute('name', 'theme-color');
            document.head.appendChild(themeColor);
        }

        themeColor.setAttribute('content', color);
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="error-boundary-container">
                    <div className="error-boundary-content">
                        <h1>:(</h1>
                        <p>The app crashed and it needs to reload.</p>

                        {/* Auto-reload countdown */}
                        {this.state.autoReloadEnabled && this.state.countdown > 0 && (
                            <div className="auto-reload-info">
                                <p className="countdown-timer">
                                    Reloading in {this.state.countdown} {this.state.countdown == 1 ? "second" : "seconds" }...
                                </p>
                            </div>
                        )}

                        <div className="error-details">
                            <h3>Error Details:</h3>
                            <pre className="error-message">
                                {this.state.error?.message || 'Unknown error'}
                            </pre>

                            {this.state.error?.stack && (
                                <>
                                    <h3>Stack Trace:</h3>
                                    <pre className="error-stack">
                                        {this.state.error.stack}
                                    </pre>
                                </>
                            )}

                            {this.state.errorInfo?.componentStack && (
                                <>
                                    <h3>Component Stack:</h3>
                                    <pre className="error-stack">
                                        {this.state.errorInfo.componentStack}
                                    </pre>
                                </>
                            )}
                        </div>

                        <div className="error-actions">
                            <Button
                                variant="primary"
                                text={this.state.autoReloadEnabled ? `Reload Now (${this.state.countdown}s)` : "Reload Page"}
                                onClick={this.handleReload}
                                extraClass="error-boundary-primary-button"
                            />
                            <Button
                                variant="secondary"
                                text="Copy Error"
                                onClick={this.handleCopyError}
                                extraClass="error-boundary-secondary-button"
                            />
                            {localStorage.getItem('app_errors') && (
                                <Button
                                    variant="secondary"
                                    text="Clear Error Log"
                                    onClick={this.handleClearErrors}
                                    extraClass="error-boundary-secondary-button"
                                />
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;