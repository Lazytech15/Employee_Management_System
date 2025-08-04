"use client"

import { useState, useEffect } from "react"
import { Download, FileText, Users, Calendar, TrendingUp } from "lucide-react"

export function Reports() {
  const [reportData, setReportData] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    departmentBreakdown: [],
    leaveStats: [],
    recentHires: 0,
  })
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState({ userId: 1 }) // Assuming a default user for now

  useEffect(() => {
    loadReportData()
  }, [])

  const loadReportData = async () => {
    try {
      setLoading(true)
      const [employees, departments, leaveRequests] = await Promise.all([
        window.electronAPI.getEmployees({ userId: user.userId }),
        window.electronAPI.getDepartments({ userId: user.userId }),
        window.electronAPI.getLeaveRequests({ userId: user.userId }),
      ])

      // Calculate department breakdown
      const deptBreakdown = departments.map((dept) => ({
        name: dept.name,
        count: employees.filter((emp) => emp.department_id === dept.id).length,
      }))

      // Calculate leave statistics
      const leaveTypes = ["Vacation Leave", "Sick Leave", "Emergency Leave", "Maternity Leave", "Paternity Leave"]
      const leaveStats = leaveTypes.map((type) => ({
        type,
        count: leaveRequests.filter((req) => req.leave_type === type).length,
      }))

      // Calculate recent hires (last 30 days)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      const recentHires = employees.filter((emp) => new Date(emp.hire_date) >= thirtyDaysAgo).length

      setReportData({
        totalEmployees: employees.length,
        activeEmployees: employees.filter((emp) => emp.employment_status === "active").length,
        departmentBreakdown: deptBreakdown,
        leaveStats,
        recentHires,
      })
    } catch (error) {
      console.error("Error loading report data:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateEmployeeReport = () => {
    // This would generate and download a CSV/PDF report
    alert("Employee report generation feature would be implemented here")
  }

  const generateLeaveReport = () => {
    // This would generate and download a leave report
    alert("Leave report generation feature would be implemented here")
  }

  const generatePayrollReport = () => {
    // This would generate and download a payroll report
    alert("Payroll report generation feature would be implemented here")
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-gray-600">Loading reports...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
        <p className="text-gray-600 mt-2">Generate and view comprehensive employee reports</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Employees</p>
              <p className="text-3xl font-bold text-blue-600">{reportData.totalEmployees}</p>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Employees</p>
              <p className="text-3xl font-bold text-green-600">{reportData.activeEmployees}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Recent Hires</p>
              <p className="text-3xl font-bold text-purple-600">{reportData.recentHires}</p>
              <p className="text-xs text-gray-500">Last 30 days</p>
            </div>
            <Calendar className="h-8 w-8 text-purple-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Departments</p>
              <p className="text-3xl font-bold text-orange-600">{reportData.departmentBreakdown.length}</p>
            </div>
            <FileText className="h-8 w-8 text-orange-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Department Breakdown */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Department Breakdown</h2>
          <div className="space-y-4">
            {reportData.departmentBreakdown.map((dept, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-gray-700">{dept.name}</span>
                <div className="flex items-center space-x-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${(dept.count / reportData.totalEmployees) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{dept.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Leave Statistics */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Leave Statistics</h2>
          <div className="space-y-4">
            {reportData.leaveStats.map((stat, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-gray-700">{stat.type}</span>
                <span className="text-sm font-medium text-gray-900">{stat.count} requests</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Report Generation */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Generate Reports</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={generateEmployeeReport}
            className="flex items-center justify-center space-x-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors"
          >
            <Download className="h-5 w-5 text-gray-600" />
            <span className="text-gray-700">Employee Report</span>
          </button>

          <button
            onClick={generateLeaveReport}
            className="flex items-center justify-center space-x-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
          >
            <Download className="h-5 w-5 text-gray-600" />
            <span className="text-gray-700">Leave Report</span>
          </button>

          <button
            onClick={generatePayrollReport}
            className="flex items-center justify-center space-x-2 p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
          >
            <Download className="h-5 w-5 text-gray-600" />
            <span className="text-gray-700">Payroll Report</span>
          </button>
        </div>
      </div>
    </div>
  )
}
