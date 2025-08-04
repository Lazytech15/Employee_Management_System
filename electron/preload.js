const { contextBridge, ipcRenderer } = require("electron")

contextBridge.exposeInMainWorld("electronAPI", {
  // Authentication
  login: (credentials) => ipcRenderer.invoke("login", credentials),
  verifyToken: (token) => ipcRenderer.invoke("verify-token", token),
  logout: (userId) => ipcRenderer.invoke("logout", userId),
  getCurrentUser: () => ipcRenderer.invoke("getCurrentUser"),

  // Activity logs
  getActivityLogs: (params) => ipcRenderer.invoke("get-activity-logs", params),

  // Employee operations
  getEmployees: (params) => ipcRenderer.invoke("get-employees", params),
  getEmployee: (params) => ipcRenderer.invoke("get-employee", params),
  createEmployee: (params) => ipcRenderer.invoke("create-employee", params),
  updateEmployee: (params) => ipcRenderer.invoke("update-employee", params),
  deleteEmployee: (params) => ipcRenderer.invoke("delete-employee", params),

  // Department operations
  getDepartments: (params) => ipcRenderer.invoke("get-departments", params),

  // Leave operations
  getLeaveRequests: (params) => ipcRenderer.invoke("get-leave-requests", params),
  createLeaveRequest: (params) => ipcRenderer.invoke("create-leave-request", params),
  updateLeaveStatus: (params) => ipcRenderer.invoke("update-leave-status", params),

  // Role-based operations (for superadmin)
  getPendingEmployees: (params) => ipcRenderer.invoke("get-pending-employees", params),
  getPendingLeaves: (params) => ipcRenderer.invoke("get-pending-leaves", params),
  updateEmployeeStatus: (params) => ipcRenderer.invoke("update-employee-status", params),

  // User Management operations
  getUsers: (params) => ipcRenderer.invoke("get-users", params),
  createUser: (params) => ipcRenderer.invoke("create-user", params),
  updateUser: (params) => ipcRenderer.invoke("update-user", params),
  deleteUser: (params) => ipcRenderer.invoke("delete-user", params),

  // Database utilities
  getDatabaseInfo: () => ipcRenderer.invoke("get-database-info"),
  testDatabase: () => ipcRenderer.invoke("test-database"),
})
