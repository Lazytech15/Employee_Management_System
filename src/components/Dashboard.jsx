import { useState, useEffect } from "react"
import { Users, UserCheck, Calendar, TrendingUp, Clock, CheckSquare } from "lucide-react"

export function Dashboard({ user }) {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    pendingEmployees: 0,
    pendingLeaves: 0,
    departments: 0,
    approvedLeaves: 0,
  })

  useEffect(() => {
    loadDashboardData()
  }, [user])

  const loadDashboardData = async () => {
    try {
      const [employees, departments, leaveRequests] = await Promise.all([
        window.electronAPI.getEmployees({ userId: user.id }),
        window.electronAPI.getDepartments({ userId: user.id }),
        window.electronAPI.getLeaveRequests({ userId: user.id }),
      ])

      const employeeArray = Array.isArray(employees) ? employees : []
      const departmentArray = Array.isArray(departments) ? departments : []
      const leaveArray = Array.isArray(leaveRequests) ? leaveRequests : []

      setStats({
        totalEmployees: employeeArray.length,
        activeEmployees: employeeArray.filter((emp) => emp.employment_status === "active").length,
        pendingEmployees: employeeArray.filter((emp) => emp.approval_status === "pending").length,
        pendingLeaves: leaveArray.filter((leave) => leave.status === "pending").length,
        departments: departmentArray.length,
        approvedLeaves: leaveArray.filter((leave) => leave.status === "approved").length,
      })
    } catch (error) {
      console.error("Error loading dashboard data:", error)
    }
  }

  const getStatCards = () => {
    const baseCards = [
      {
        title: "Total Employees",
        value: stats.totalEmployees,
        icon: Users,
        color: "bg-blue-500",
        textColor: "text-blue-600",
      },
      {
        title: "Active Employees",
        value: stats.activeEmployees,
        icon: UserCheck,
        color: "bg-green-500",
        textColor: "text-green-600",
      },
      {
        title: "Departments",
        value: stats.departments,
        icon: TrendingUp,
        color: "bg-purple-500",
        textColor: "text-purple-600",
      },
    ]

    // Add role-specific cards
    if (user.role === "superadmin") {
      baseCards.splice(2, 0, {
        title: "Pending Employees",
        value: stats.pendingEmployees,
        icon: Clock,
        color: "bg-yellow-500",
        textColor: "text-yellow-600",
      })
      baseCards.push({
        title: "Pending Leaves",
        value: stats.pendingLeaves,
        icon: Calendar,
        color: "bg-red-500",
        textColor: "text-red-600",
      })
    } else {
      baseCards.push({
        title: "Leave Requests",
        value: stats.pendingLeaves + stats.approvedLeaves,
        icon: Calendar,
        color: "bg-indigo-500",
        textColor: "text-indigo-600",
      })
    }

    return baseCards
  }

  const getQuickActions = () => {
    const baseActions = [
      {
        title: "View Employees",
        description: "Browse and search employee records",
        available: true,
      },
    ]

    if (["admin", "superadmin"].includes(user.role)) {
      baseActions.unshift({
        title: "Add New Employee",
        description: "Register a new employee in the system",
        available: true,
      })
    }

    if (user.role === "superadmin") {
      baseActions.push({
        title: "Review Approvals",
        description: "Approve pending employees and leave requests",
        available: stats.pendingEmployees > 0 || stats.pendingLeaves > 0,
        urgent: true,
      })
    }

    baseActions.push({
      title: "Generate Report",
      description: "Create employee reports and analytics",
      available: ["admin", "superadmin"].includes(user.role),
    })

    return baseActions.filter((action) => action.available)
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome to Employee Management System Philippines</p>
        <div className="flex items-center space-x-4 mt-2">
          <p className="text-sm text-gray-500">
            Logged in as: {user.first_name} {user.last_name}
          </p>
          <span
            className={`text-xs px-2 py-1 rounded-full font-medium ${
              user.role === "superadmin"
                ? "bg-red-100 text-red-800"
                : user.role === "admin"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-gray-100 text-gray-800"
            }`}
          >
            {user.role.toUpperCase()}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {getStatCards().map((card, index) => {
          const Icon = card.icon
          return (
            <div key={index} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{card.title}</p>
                  <p className={`text-3xl font-bold ${card.textColor}`}>{card.value}</p>
                </div>
                <div className={`${card.color} p-3 rounded-full`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            {getQuickActions().map((action, index) => (
              <button
                key={index}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  action.urgent ? "border-red-200 bg-red-50 hover:bg-red-100" : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className={`font-medium ${action.urgent ? "text-red-900" : "text-gray-900"}`}>
                  {action.title}
                  {action.urgent && (
                    <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">Urgent</span>
                  )}
                </div>
                <div className={`text-sm ${action.urgent ? "text-red-600" : "text-gray-600"}`}>
                  {action.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">System Information</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">System Version</span>
              <span className="font-medium">2.0.0</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Database Status</span>
              <span className="text-green-600 font-medium">Connected</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Your Role</span>
              <span className="font-medium capitalize">{user.role}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-gray-600">Last Backup</span>
              <span className="font-medium">Today</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-gray-600">Compliance</span>
              <span className="text-green-600 font-medium">Philippines Labor Code</span>
            </div>
          </div>
        </div>
      </div>

      {/* Role-specific notifications */}
      {user.role === "superadmin" && (stats.pendingEmployees > 0 || stats.pendingLeaves > 0) && (
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckSquare className="h-5 w-5 text-yellow-600 mr-2" />
            <div>
              <h3 className="text-yellow-800 font-medium">Pending Approvals</h3>
              <p className="text-yellow-700 text-sm">
                You have {stats.pendingEmployees} pending employee{stats.pendingEmployees !== 1 ? "s" : ""} and{" "}
                {stats.pendingLeaves} pending leave request{stats.pendingLeaves !== 1 ? "s" : ""} awaiting your
                approval.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
