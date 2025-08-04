import { useState, useEffect } from "react"
import { Calendar, Clock, CheckCircle, XCircle, Plus, AlertCircle } from "lucide-react"
import { useToast } from "./Toast"

export function LeaveManagement({ user }) {
  const [leaveRequests, setLeaveRequests] = useState([])
  const [employees, setEmployees] = useState([])
  const [showNewLeaveForm, setShowNewLeaveForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [newLeave, setNewLeave] = useState({
    employee_id: "",
    leave_type: "",
    start_date: "",
    end_date: "",
    reason: "",
  })
  const { showError, showSuccess } = useToast()

  useEffect(() => {
    if (user?.id) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    if (!user?.id) return

    try {
      setLoading(true)
      const [leaveData, employeeData] = await Promise.all([
        window.electronAPI.getLeaveRequests({ userId: user.id }),
        window.electronAPI.getEmployees({ userId: user.id }),
      ])
      setLeaveRequests(Array.isArray(leaveData) ? leaveData : [])
      setEmployees(Array.isArray(employeeData) ? employeeData : [])
    } catch (error) {
      console.error("Error loading data:", error)
      showError("Failed to load leave data: " + (error.message || "Unknown error"))
    } finally {
      setLoading(false)
    }
  }

  const calculateDays = (startDate, endDate) => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
  }

  const handleNewLeaveSubmit = async (e) => {
    e.preventDefault()

    if (!user?.id) {
      showError("User not authenticated")
      return
    }

    if (!newLeave.employee_id || !newLeave.leave_type || !newLeave.start_date || !newLeave.end_date) {
      showError("Please fill in all required fields")
      return
    }

    const days_requested = calculateDays(newLeave.start_date, newLeave.end_date)

    try {
      await window.electronAPI.createLeaveRequest({
        leaveRequest: {
          ...newLeave,
          employee_id: Number.parseInt(newLeave.employee_id),
          days_requested,
          requested_by: user.employee_id,
        },
        userId: user.id,
      })

      setNewLeave({
        employee_id: "",
        leave_type: "",
        start_date: "",
        end_date: "",
        reason: "",
      })
      setShowNewLeaveForm(false)
      await loadData()
      showSuccess("Leave request submitted successfully!")
    } catch (error) {
      console.error("Error creating leave request:", error)
      showError("Error creating leave request: " + (error.message || "Unknown error"))
    }
  }

  const handleStatusUpdate = async (id, status) => {
    if (!user?.id) {
      showError("User not authenticated")
      return
    }

    // Only superadmin can approve/reject leave requests
    if (user.role !== "superadmin") {
      showError("Only superadmin can approve or reject leave requests.")
      return
    }

    try {
      await window.electronAPI.updateLeaveStatus({
        id,
        status,
        approved_by: user.employee_id,
        userId: user.id,
      })
      await loadData()
      showSuccess(`Leave request ${status} successfully!`)
    } catch (error) {
      console.error("Error updating leave status:", error)
      showError("Error updating leave status: " + (error.message || "Unknown error"))
    }
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: "bg-yellow-100 text-yellow-800", icon: Clock },
      approved: { color: "bg-green-100 text-green-800", icon: CheckCircle },
      rejected: { color: "bg-red-100 text-red-800", icon: XCircle },
    }

    const config = statusConfig[status] || statusConfig.pending
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="h-3 w-3 mr-1" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  const leaveTypes = [
    "Vacation Leave",
    "Sick Leave",
    "Emergency Leave",
    "Maternity Leave",
    "Paternity Leave",
    "Bereavement Leave",
    "Personal Leave",
  ]

  const canCreateLeave = () => {
    return ["admin", "superadmin"].includes(user.role)
  }

  const canApproveLeave = () => {
    return user.role === "superadmin"
  }

  if (!user?.id || loading) {
    return (
      <div className="p-8">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-gray-600">
            {!user?.id ? "Authenticating user..." : "Loading leave requests..."}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Leave Management</h1>
          <p className="text-gray-600 mt-2">Manage employee leave requests and approvals</p>
          <div className="flex items-center space-x-4 mt-2">
            <p className="text-sm text-gray-500">
              Logged in as: {user.first_name} {user.last_name} ({user.role.toUpperCase()})
            </p>
            {user.role === "superadmin" && (
              <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full font-medium">
                Can Approve Leaves
              </span>
            )}
          </div>
        </div>
        {canCreateLeave() && (
          <button
            onClick={() => setShowNewLeaveForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>New Leave Request</span>
          </button>
        )}
      </div>

      {/* Permission Notice */}
      {!canCreateLeave() && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
            <p className="text-yellow-800">
              You can view leave requests but cannot create new ones. Contact an admin or superadmin to create leave
              requests.
            </p>
          </div>
        </div>
      )}

      {/* New Leave Request Form */}
      {showNewLeaveForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">New Leave Request</h2>
            <form onSubmit={handleNewLeaveSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee *</label>
                <select
                  value={newLeave.employee_id}
                  onChange={(e) => setNewLeave((prev) => ({ ...prev, employee_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select employee</option>
                  {employees
                    .filter((emp) => emp.employment_status === "active")
                    .map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name} ({emp.employee_id})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type *</label>
                <select
                  value={newLeave.leave_type}
                  onChange={(e) => setNewLeave((prev) => ({ ...prev, leave_type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select leave type</option>
                  {leaveTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    value={newLeave.start_date}
                    onChange={(e) => setNewLeave((prev) => ({ ...prev, start_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
                  <input
                    type="date"
                    value={newLeave.end_date}
                    onChange={(e) => setNewLeave((prev) => ({ ...prev, end_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                <textarea
                  value={newLeave.reason}
                  onChange={(e) => setNewLeave((prev) => ({ ...prev, reason: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Optional reason for leave"
                />
              </div>

              {newLeave.start_date && newLeave.end_date && (
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-sm text-blue-800">
                    Total days: {calculateDays(newLeave.start_date, newLeave.end_date)}
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowNewLeaveForm(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leave Requests Table */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Leave Requests</h2>
          {canApproveLeave() && (
            <p className="text-sm text-gray-600 mt-1">As superadmin, you can approve or reject leave requests.</p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Leave Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dates
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Days</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {leaveRequests.map((request) => (
                <tr key={request.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {request.first_name} {request.last_name}
                      </div>
                      <div className="text-sm text-gray-500">{request.employee_id_code}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{request.leave_type}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <div>{new Date(request.start_date).toLocaleDateString()}</div>
                      <div className="text-gray-500">to {new Date(request.end_date).toLocaleDateString()}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{request.days_requested}</td>
                  <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(request.status)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {request.status === "pending" && canApproveLeave() && (
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleStatusUpdate(request.id, "approved")}
                          className="text-green-600 hover:text-green-900 p-1 rounded"
                          title="Approve"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleStatusUpdate(request.id, "rejected")}
                          className="text-red-600 hover:text-red-900 p-1 rounded"
                          title="Reject"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    {request.status === "pending" && !canApproveLeave() && (
                      <span className="text-gray-500 text-sm">Awaiting Approval</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {leaveRequests.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <div className="text-gray-500 text-lg mt-4">No leave requests found</div>
            <p className="text-gray-400 mt-2">Leave requests will appear here when submitted</p>
          </div>
        )}
      </div>
    </div>
  )
}
