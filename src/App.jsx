import { useState, useEffect } from "react"
import { LoginForm } from "./components/LoginForm"
import { Sidebar } from "./components/Sidebar"
import { Dashboard } from "./components/Dashboard"
import { EmployeeList } from "./components/EmployeeList"
import { EmployeeForm } from "./components/EmployeeForm"
import { LeaveManagement } from "./components/LeaveManagement"
import { Reports } from "./components/Reports"
import { ActivityLogs } from "./components/ActivityLogs"
import { useToast, ToastContainer } from "./components/Toast"
import { ApprovalsDashboard } from "./components/Approvalsdashboard"
import { UserManagement } from "./components/UserManagement"

function App() {
  const [user, setUser] = useState(null)
  const [currentView, setCurrentView] = useState("dashboard")
  const [editingEmployeeId, setEditingEmployeeId] = useState(null)
  const [loading, setLoading] = useState(true)
  const { toasts, removeToast, showError, showSuccess } = useToast()

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const checkAuthStatus = async () => {
    try {
      const currentUser = await window.electronAPI.getCurrentUser()
      if (currentUser) {
        setUser(currentUser)
      }
    } catch (error) {
      console.error("Error checking auth status:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (credentials) => {
    try {
      const result = await window.electronAPI.login(credentials)
      if (result.success) {
        setUser(result.user)
        showSuccess("Login successful!")
        return { success: true }
      } else {
        return { success: false, message: result.message }
      }
    } catch (error) {
      console.error("Login error:", error)
      return { success: false, message: "Login failed. Please try again." }
    }
  }

  const handleLogout = async () => {
    try {
      if (user?.id) {
        await window.electronAPI.logout(user.id)
      }
      setUser(null)
      setCurrentView("dashboard")
      setEditingEmployeeId(null)
      showSuccess("Logged out successfully!")
    } catch (error) {
      console.error("Logout error:", error)
      showError("Error during logout")
    }
  }

  const handleViewChange = (view) => {
    setCurrentView(view)
    setEditingEmployeeId(null)
  }

  const handleEditEmployee = (id) => {
    setEditingEmployeeId(id)
    setCurrentView("employee-form")
  }

  const handleAddEmployee = () => {
    setEditingEmployeeId(null)
    setCurrentView("employee-form")
  }

  const handleEmployeeFormSuccess = () => {
    setCurrentView("employees")
    setEditingEmployeeId(null)
  }

  const renderCurrentView = () => {
    if (!user) return null

    switch (currentView) {
      case "dashboard":
        return <Dashboard user={user} />
      case "employees":
        return (
          <EmployeeList user={user} onEditEmployee={handleEditEmployee} onAddEmployee={handleAddEmployee} />
        )
      case "employee-form":
        return <EmployeeForm employeeId={editingEmployeeId} user={user} onSuccess={handleEmployeeFormSuccess} />
      case "add-employee":
        return <EmployeeForm employeeId={null} user={user} onSuccess={handleEmployeeFormSuccess} />
      case "leave":
        return <LeaveManagement user={user} />
      case "approvals":
        return <ApprovalsDashboard user={user} />
      case "activity-logs":
        return <ActivityLogs user={user} />
      case "reports":
        return <Reports user={user} />
      case "user-management":
        return <UserManagement user={user} />
      default:
        return <Dashboard user={user} />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return <LoginForm onLogin={handleLogin} />
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar currentView={currentView} onViewChange={handleViewChange} user={user} onLogout={handleLogout} />
      <div className="flex-1 overflow-auto">{renderCurrentView()}</div>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  )
}


export default App
