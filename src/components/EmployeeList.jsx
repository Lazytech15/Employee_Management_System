import { useState, useEffect } from "react"
import { Search, Edit, Trash2, Plus, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react"
import { useToast } from "./Toast"

export function EmployeeList({ onEditEmployee, user, onAddEmployee }) {
  const [employees, setEmployees] = useState([])
  const [filteredEmployees, setFilteredEmployees] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { showError, showSuccess } = useToast()

  useEffect(() => {
    loadEmployees()
  }, [user])

  useEffect(() => {
    const filtered = employees.filter(
      (employee) =>
        `${employee.first_name} ${employee.last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.employee_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (employee.department_name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
        (employee.position?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false),
    )
    setFilteredEmployees(filtered)
  }, [employees, searchTerm])

  const loadEmployees = async () => {
    if (!user?.id) {
      setError("User not authenticated")
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const data = await window.electronAPI.getEmployees({ userId: user.id })

      if (Array.isArray(data)) {
        setEmployees(data)
      } else {
        console.error("Invalid employee data received:", data)
        setError("Invalid data format received")
        setEmployees([])
      }
    } catch (error) {
      console.error("Error loading employees:", error)
      setError(error.message || "Failed to load employees")
      setEmployees([])
      showError("Failed to load employees: " + (error.message || "Unknown error"))
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteEmployee = async (id) => {
    if (!user?.id) {
      showError("Please log in to perform this action.")
      return
    }

    // Only superadmin can delete employees
    if (user.role !== "superadmin") {
      showError("Only superadmin can delete employees.")
      return
    }

    if (window.confirm("Are you sure you want to delete this employee? This action cannot be undone.")) {
      try {
        await window.electronAPI.deleteEmployee({ id, userId: user.id })
        await loadEmployees()
        showSuccess("Employee deleted successfully!")
      } catch (error) {
        console.error("Error deleting employee:", error)

        if (error.message.includes("Database not initialized")) {
          showError("Database error. Please restart the application.")
        } else if (error.message.includes("FOREIGN KEY constraint")) {
          showError("Cannot delete employee: They may have related records (attendance, leave requests, etc.)")
        } else {
          showError(`Error deleting employee: ${error.message || "Unknown error"}`)
        }
      }
    }
  }

  const handleApproveEmployee = async (id, action) => {
    if (user.role !== "superadmin") {
      showError("Only superadmin can approve employees.")
      return
    }

    try {
      await window.electronAPI.updateEmployeeStatus({
        id,
        status: action === "approve" ? "active" : "rejected",
        userId: user.id,
      })
      await loadEmployees()
      showSuccess(`Employee ${action === "approve" ? "approved" : "rejected"} successfully!`)
    } catch (error) {
      console.error("Error updating employee status:", error)
      showError(`Error ${action}ing employee: ${error.message || "Unknown error"}`)
    }
  }

  const getStatusBadge = (status, approvalStatus) => {
    if (approvalStatus === "pending") {
      return (
        <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 flex items-center">
          <Clock className="h-3 w-3 mr-1" />
          Pending Approval
        </span>
      )
    }

    const statusColors = {
      active: "bg-green-100 text-green-800",
      inactive: "bg-red-100 text-red-800",
      probation: "bg-yellow-100 text-yellow-800",
      terminated: "bg-gray-100 text-gray-800",
      rejected: "bg-red-100 text-red-800",
    }

    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[status] || "bg-gray-100 text-gray-800"}`}
      >
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  const canDeleteEmployee = (employee) => {
    return user.role === "superadmin" && employee.employment_status !== "active"
  }

  const canEditEmployee = () => {
    return ["admin", "superadmin"].includes(user.role)
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-gray-600">Loading employees...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="flex flex-col items-center justify-center h-64">
          <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
          <div className="text-lg text-red-600 mb-2">Error Loading Employees</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={loadEmployees}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Employees</h1>
          <p className="text-gray-600 mt-2">Manage your organization's employees</p>
        </div>
        {["admin", "superadmin"].includes(user.role) && (
          <button
            onClick={onAddEmployee}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Employee</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search employees by name, ID, department, or position..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Position
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Hire Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {employee.first_name} {employee.middle_name ? `${employee.middle_name} ` : ""}
                        {employee.last_name} {employee.suffix || ""}
                      </div>
                      <div className="text-sm text-gray-500">{employee.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{employee.employee_id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {employee.department_name || "N/A"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{employee.position || "N/A"}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(employee.employment_status, employee.approval_status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {employee.hire_date ? new Date(employee.hire_date).toLocaleDateString() : "N/A"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      {employee.approval_status === "pending" && user.role === "superadmin" && (
                        <>
                          <button
                            onClick={() => handleApproveEmployee(employee.id, "approve")}
                            className="text-green-600 hover:text-green-900 p-1 rounded"
                            title="Approve Employee"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleApproveEmployee(employee.id, "reject")}
                            className="text-red-600 hover:text-red-900 p-1 rounded"
                            title="Reject Employee"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {canEditEmployee() && employee.approval_status !== "pending" && (
                        <button
                          onClick={() => onEditEmployee(employee.id)}
                          className="text-blue-600 hover:text-blue-900 p-1 rounded"
                          title="Edit Employee"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      )}
                      {canDeleteEmployee(employee) && (
                        <button
                          onClick={() => handleDeleteEmployee(employee.id)}
                          className="text-red-600 hover:text-red-900 p-1 rounded"
                          title="Delete Employee"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredEmployees.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg">No employees found</div>
            <p className="text-gray-400 mt-2">Try adjusting your search criteria</p>
          </div>
        )}
      </div>
    </div>
  )
}
