import {
  Users,
  UserPlus,
  BarChart3,
  Calendar,
  Home,
  Building2,
  Activity,
  LogOut,
  User,
  CheckSquare,
  Settings,
} from "lucide-react"

export function Sidebar({ currentView, onViewChange, user, onLogout }) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: Home, roles: ["user", "admin", "superadmin"] },
    { id: "employees", label: "Employees", icon: Users, roles: ["user", "admin", "superadmin"] },
    { id: "add-employee", label: "Add Employee", icon: UserPlus, roles: ["admin", "superadmin"] },
    { id: "leave", label: "Leave Management", icon: Calendar, roles: ["user", "admin", "superadmin"] },
    { id: "approvals", label: "Pending Approvals", icon: CheckSquare, roles: ["superadmin"], badge: true },
    { id: "reports", label: "Reports", icon: BarChart3, roles: ["admin", "superadmin"] },
    { id: "activity-logs", label: "Activity Logs", icon: Activity, roles: ["admin", "superadmin"] },
    { id: "user-management", label: "User Management", icon: Settings, roles: ["superadmin"] },
  ]

  const filteredMenuItems = menuItems.filter((item) => item.roles.includes(user.role))

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case "superadmin":
        return "bg-red-100 text-red-800"
      case "admin":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="w-64 bg-blue-900 text-white flex flex-col">
      <div className="p-6 border-b border-blue-800">
        <div className="flex items-center space-x-2">
          <Building2 className="h-8 w-8" />
          <div>
            <h1 className="text-xl font-bold">EMS Philippines</h1>
            <p className="text-blue-200 text-sm">Employee Management</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-blue-800">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-700 p-2 rounded-full">
            <User className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">
              {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.username}
            </p>
            <div className="flex items-center space-x-2">
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${getRoleBadgeColor(user.role)}`}>
                {user.role.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.id}>
                <button
                  onClick={() => onViewChange(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                    currentView === item.id
                      ? "bg-blue-700 text-white"
                      : "text-blue-100 hover:bg-blue-800 hover:text-white"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">New</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="p-4 border-t border-blue-800">
        <button
          onClick={onLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-blue-100 hover:bg-blue-800 hover:text-white transition-colors"
        >
          <LogOut className="h-5 w-5" />
          <span>Logout</span>
        </button>
        <p className="text-blue-200 text-sm text-center mt-4">© 2024 EMS Philippines</p>
      </div>
    </div>
  )
}
