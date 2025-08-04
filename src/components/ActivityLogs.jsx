import { useState, useEffect } from "react"
import { Activity, Search, Filter, Calendar, User, Database } from "lucide-react"

export function ActivityLogs({ user }) {
  const [logs, setLogs] = useState([])
  const [filteredLogs, setFilteredLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterAction, setFilterAction] = useState("")

  useEffect(() => {
    loadActivityLogs()
  }, [])

  useEffect(() => {
    let filtered = logs

    if (searchTerm) {
      filtered = filtered.filter(
        (log) =>
          log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
          log.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (log.first_name && log.first_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (log.last_name && log.last_name.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    if (filterAction) {
      filtered = filtered.filter((log) => log.action.includes(filterAction))
    }

    setFilteredLogs(filtered)
  }, [logs, searchTerm, filterAction])

  const loadActivityLogs = async () => {
    try {
      setLoading(true)
      const data = await window.electronAPI.getActivityLogs({ userId: user.userId, limit: 500 })
      setLogs(data)
    } catch (error) {
      console.error("Error loading activity logs:", error)
    } finally {
      setLoading(false)
    }
  }

  const getActionIcon = (action) => {
    if (action.includes("login") || action.includes("logout")) return User
    if (action.includes("Created") || action.includes("Updated") || action.includes("Deleted")) return Database
    if (action.includes("Viewed")) return Activity
    return Activity
  }

  const getActionColor = (action) => {
    if (action.includes("login")) return "text-green-600 bg-green-100"
    if (action.includes("logout")) return "text-gray-600 bg-gray-100"
    if (action.includes("Created")) return "text-blue-600 bg-blue-100"
    if (action.includes("Updated")) return "text-yellow-600 bg-yellow-100"
    if (action.includes("Deleted")) return "text-red-600 bg-red-100"
    if (action.includes("Viewed")) return "text-purple-600 bg-purple-100"
    return "text-gray-600 bg-gray-100"
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString("en-PH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  const uniqueActions = [
    ...new Set(
      logs.map((log) => {
        if (log.action.includes("Created")) return "Created"
        if (log.action.includes("Updated")) return "Updated"
        if (log.action.includes("Deleted")) return "Deleted"
        if (log.action.includes("Viewed")) return "Viewed"
        if (log.action.includes("login")) return "Login"
        if (log.action.includes("logout")) return "Logout"
        return "Other"
      }),
    ),
  ].sort()

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-gray-600">Loading activity logs...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Activity Logs</h1>
        <p className="text-gray-600 mt-2">Monitor all system activities and user actions</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Search logs..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <select
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
            >
              <option value="">All Actions</option>
              {uniqueActions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2" />
            Total: {filteredLogs.length} entries
          </div>
        </div>
      </div>

      {/* Activity Logs Table */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Table
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Record ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.map((log) => {
                const ActionIcon = getActionIcon(log.action)
                const actionColor = getActionColor(log.action)

                return (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className={`p-2 rounded-full ${actionColor} mr-3`}>
                          <ActionIcon className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-medium text-gray-900">{log.action}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{log.username}</div>
                        {log.first_name && log.last_name && (
                          <div className="text-sm text-gray-500">
                            {log.first_name} {log.last_name}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{log.table_name || "-"}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{log.record_id || "-"}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(log.created_at)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <div className="max-w-xs">
                        {log.new_values && (
                          <details className="cursor-pointer">
                            <summary className="text-blue-600 hover:text-blue-800">View Changes</summary>
                            <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                              <pre className="whitespace-pre-wrap">
                                {JSON.stringify(JSON.parse(log.new_values), null, 2)}
                              </pre>
                            </div>
                          </details>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filteredLogs.length === 0 && (
          <div className="text-center py-12">
            <Activity className="mx-auto h-12 w-12 text-gray-400" />
            <div className="text-gray-500 text-lg mt-4">No activity logs found</div>
            <p className="text-gray-400 mt-2">Activity logs will appear here as users interact with the system</p>
          </div>
        )}
      </div>
    </div>
  )
}
