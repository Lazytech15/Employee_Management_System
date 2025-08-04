"use client"

import { useState, useEffect } from "react"
import { AlertCircle, X, CheckCircle, Info, AlertTriangle } from "lucide-react"

// Toast notification component for temporary messages
export function Toast({ message, type = "error", isVisible, onClose, duration = 5000 }) {
  useEffect(() => {
    if (isVisible && duration > 0) {
      const timer = setTimeout(() => {
        onClose()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [isVisible, duration, onClose])

  if (!isVisible) return null

  const getToastStyles = () => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200 text-green-800"
      case "warning":
        return "bg-yellow-50 border-yellow-200 text-yellow-800"
      case "info":
        return "bg-blue-50 border-blue-200 text-blue-800"
      default:
        return "bg-red-50 border-red-200 text-red-800"
    }
  }

  const getIcon = () => {
    switch (type) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case "info":
        return <Info className="h-5 w-5 text-blue-500" />
      default:
        return <AlertCircle className="h-5 w-5 text-red-500" />
    }
  }

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className={`max-w-md p-4 rounded-lg border shadow-lg ${getToastStyles()}`}>
        <div className="flex items-start">
          <div className="flex-shrink-0 mr-3">{getIcon()}</div>
          <div className="flex-1">
            <p className="text-sm font-medium">{message}</p>
          </div>
          <button
            onClick={onClose}
            className="ml-3 flex-shrink-0 rounded-full p-1 hover:bg-black hover:bg-opacity-10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

// Error message component for form validation
export function ErrorMessage({ error, className = "" }) {
  if (!error) return null

  return (
    <div className={`flex items-center space-x-2 text-red-600 text-sm mt-1 ${className}`}>
      <AlertCircle className="h-4 w-4 flex-shrink-0" />
      <span>{error}</span>
    </div>
  )
}

// Inline alert component for form-level errors
export function Alert({ type = "error", title, message, onClose, className = "" }) {
  const getAlertStyles = () => {
    switch (type) {
      case "success":
        return "bg-green-50 border-green-200 text-green-800"
      case "warning":
        return "bg-yellow-50 border-yellow-200 text-yellow-800"
      case "info":
        return "bg-blue-50 border-blue-200 text-blue-800"
      default:
        return "bg-red-50 border-red-200 text-red-800"
    }
  }

  const getIcon = () => {
    switch (type) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case "info":
        return <Info className="h-5 w-5 text-blue-500" />
      default:
        return <AlertCircle className="h-5 w-5 text-red-500" />
    }
  }

  return (
    <div className={`rounded-lg border p-4 ${getAlertStyles()} ${className}`}>
      <div className="flex">
        <div className="flex-shrink-0 mr-3">{getIcon()}</div>
        <div className="flex-1">
          {title && <h3 className="text-sm font-medium mb-1">{title}</h3>}
          <p className="text-sm">{message}</p>
        </div>
        {onClose && (
          <div className="ml-3">
            <button
              onClick={onClose}
              className="rounded-full p-1 hover:bg-black hover:bg-opacity-10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// Hook for managing toast notifications
export function useToast() {
  const [toasts, setToasts] = useState([])

  const showToast = (message, type = "error", duration = 5000) => {
    const id = Date.now()
    const toast = {
      id,
      message,
      type,
      duration,
      isVisible: true,
    }

    setToasts((prev) => [...prev, toast])

    // Auto remove after duration
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }

    return id
  }

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }

  const showError = (message, duration) => showToast(message, "error", duration)
  const showSuccess = (message, duration) => showToast(message, "success", duration)
  const showWarning = (message, duration) => showToast(message, "warning", duration)
  const showInfo = (message, duration) => showToast(message, "info", duration)

  return {
    toasts,
    showToast,
    showError,
    showSuccess,
    showWarning,
    showInfo,
    removeToast,
  }
}

// Simple Error Boundary using function component with error handling
export function ErrorBoundary({ children }) {
  const [hasError, setHasError] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const handleError = (error) => {
      console.error("Error caught by boundary:", error)
      setHasError(true)
      setError(error)
    }

    window.addEventListener("error", handleError)
    window.addEventListener("unhandledrejection", handleError)

    return () => {
      window.removeEventListener("error", handleError)
      window.removeEventListener("unhandledrejection", handleError)
    }
  }, [])

  if (hasError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
            <AlertCircle className="h-6 w-6 text-red-600" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 text-center mb-2">Something went wrong</h2>
          <p className="text-gray-600 text-center mb-4">
            An unexpected error occurred. Please refresh the page and try again.
          </p>
          <button
            onClick={() => {
              setHasError(false)
              setError(null)
              window.location.reload()
            }}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Refresh Page
          </button>
          {process.env.NODE_ENV === "development" && error && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-gray-500">Error details (development only)</summary>
              <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">{error.toString()}</pre>
            </details>
          )}
        </div>
      </div>
    )
  }

  return children
}

// Utility function to parse and format error messages
export function parseError(error) {
  // Handle SQLite constraint errors
  if (error.message && error.message.includes("UNIQUE constraint failed")) {
    if (error.message.includes("employees.employee_id")) {
      return {
        title: "Duplicate Employee ID",
        message: "An employee with this ID already exists. Please use a different Employee ID.",
        type: "error",
        field: "employee_id",
      }
    }
    if (error.message.includes("employees.email")) {
      return {
        title: "Email Already Exists",
        message: "An employee with this email address already exists. Please use a different email.",
        type: "error",
        field: "email",
      }
    }
    if (error.message.includes("users.username")) {
      return {
        title: "Username Already Exists",
        message: "This username is already taken. Please choose a different username.",
        type: "error",
        field: "username",
      }
    }
  }

  // Handle validation errors
  if (error.message && error.message.includes("validation")) {
    return {
      title: "Validation Error",
      message: error.message,
      type: "warning",
    }
  }

  // Handle database connection errors
  if (error.message && error.message.includes("Database not initialized")) {
    return {
      title: "Database Error",
      message: "Unable to connect to the database. Please restart the application.",
      type: "error",
    }
  }

  // Handle network/connection errors
  if (error.message && error.message.includes("fetch")) {
    return {
      title: "Connection Error",
      message: "Unable to connect to the server. Please check your connection and try again.",
      type: "error",
    }
  }

  // Handle permission errors
  if (error.message && error.message.includes("permission")) {
    return {
      title: "Permission Denied",
      message: "You don't have permission to perform this action.",
      type: "warning",
    }
  }

  // Default error handling
  return {
    title: "Error",
    message: error.message || "An unexpected error occurred. Please try again.",
    type: "error",
  }
}

// Toast container component to render all toasts
export function ToastContainer({ toasts, onRemove }) {
  if (!toasts || toasts.length === 0) {
    return null
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          isVisible={toast.isVisible}
          onClose={() => onRemove(toast.id)}
          duration={0} // Duration handled by useToast hook
        />
      ))}
    </div>
  )
}
