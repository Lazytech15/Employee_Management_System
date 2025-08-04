import { useState, useEffect } from "react"
import { Save, ArrowLeft, AlertCircle } from "lucide-react"
import { useToast } from "./Toast"

export function EmployeeForm({ employeeId, onSuccess, user }) {
  const [formData, setFormData] = useState({
    employee_id: "",
    first_name: "",
    middle_name: "",
    last_name: "",
    suffix: "",
    email: "",
    phone: "",
    address: "",
    birth_date: "",
    gender: "",
    civil_status: "",
    tin_number: "",
    sss_number: "",
    philhealth_number: "",
    pagibig_number: "",
    department_id: "",
    position: "",
    hire_date: "",
    employment_status: "active",
    basic_salary: "",
  })

  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const { showError, showSuccess } = useToast()

  useEffect(() => {
    loadDepartments()
    if (employeeId) {
      loadEmployee()
    }
  }, [employeeId, user])

  const loadDepartments = async () => {
    try {
      const data = await window.electronAPI.getDepartments({ userId: user.id })
      setDepartments(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error("Error loading departments:", error)
      showError("Failed to load departments")
    }
  }

  const loadEmployee = async () => {
    if (!employeeId) return

    try {
      const employee = await window.electronAPI.getEmployee({ id: employeeId, userId: user.id })
      if (employee) {
        setFormData({
          employee_id: employee.employee_id || "",
          first_name: employee.first_name || "",
          middle_name: employee.middle_name || "",
          last_name: employee.last_name || "",
          suffix: employee.suffix || "",
          email: employee.email || "",
          phone: employee.phone || "",
          address: employee.address || "",
          birth_date: employee.birth_date || "",
          gender: employee.gender || "",
          civil_status: employee.civil_status || "",
          tin_number: employee.tin_number || "",
          sss_number: employee.sss_number || "",
          philhealth_number: employee.philhealth_number || "",
          pagibig_number: employee.pagibig_number || "",
          department_id: employee.department_id?.toString() || "",
          position: employee.position || "",
          hire_date: employee.hire_date || "",
          employment_status: employee.employment_status || "active",
          basic_salary: employee.basic_salary?.toString() || "",
        })
      }
    } catch (error) {
      console.error("Error loading employee:", error)
      showError("Failed to load employee data")
    }
  }

  const validateForm = () => {
    const newErrors = {}

    if (!formData.first_name.trim()) newErrors.first_name = "First name is required"
    if (!formData.last_name.trim()) newErrors.last_name = "Last name is required"
    if (!formData.hire_date) newErrors.hire_date = "Hire date is required"
    if (!formData.employment_status) newErrors.employment_status = "Employment status is required"

    // Philippine-specific validations
    if (formData.tin_number && !/^\d{3}-\d{3}-\d{3}-\d{3}$/.test(formData.tin_number)) {
      newErrors.tin_number = "TIN format should be XXX-XXX-XXX-XXX"
    }
    if (formData.sss_number && !/^\d{2}-\d{7}-\d{1}$/.test(formData.sss_number)) {
      newErrors.sss_number = "SSS format should be XX-XXXXXXX-X"
    }
    if (formData.philhealth_number && !/^\d{2}-\d{9}-\d{1}$/.test(formData.philhealth_number)) {
      newErrors.philhealth_number = "PhilHealth format should be XX-XXXXXXXXX-X"
    }
    if (formData.pagibig_number && !/^\d{4}-\d{4}-\d{4}$/.test(formData.pagibig_number)) {
      newErrors.pagibig_number = "Pag-IBIG format should be XXXX-XXXX-XXXX"
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!validateForm()) return

    setLoading(true)
    try {
      const employeeData = {
        ...formData,
        department_id: formData.department_id ? Number.parseInt(formData.department_id) : null,
        basic_salary: formData.basic_salary ? Number.parseFloat(formData.basic_salary) : null,
      }

      // Remove employee_id from data for new employees (it will be auto-generated)
      if (!employeeId) {
        delete employeeData.employee_id
        // For new employees, set initial status based on user role
        if (user.role !== "superadmin") {
          employeeData.approval_status = "pending"
          employeeData.employment_status = "pending"
        }
      }

      if (employeeId) {
        await window.electronAPI.updateEmployee({ id: employeeId, employee: employeeData, userId: user.id })
        showSuccess("Employee updated successfully!")
      } else {
        await window.electronAPI.createEmployee({ employee: employeeData, userId: user.id })
        if (user.role === "superadmin") {
          showSuccess("Employee created and approved successfully!")
        } else {
          showSuccess("Employee created successfully! Awaiting superadmin approval.")
        }
      }

      onSuccess()
    } catch (error) {
      console.error("Error saving employee:", error)
      showError("Error saving employee: " + (error.message || "Unknown error"))
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }))
    }
  }

  const canEditEmployee = () => {
    return ["admin", "superadmin"].includes(user.role)
  }

  if (!canEditEmployee()) {
    return (
      <div className="p-8">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">You don't have permission to add or edit employees.</p>
          <button
            onClick={onSuccess}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="flex items-center mb-6">
        <button onClick={onSuccess} className="mr-4 p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{employeeId ? "Edit Employee" : "Add New Employee"}</h1>
          <p className="text-gray-600 mt-2">
            {employeeId ? "Update employee information" : "Enter employee details to add them to the system"}
          </p>
          {!employeeId && user.role !== "superadmin" && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-3">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> New employees will require superadmin approval before becoming active.
              </p>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Information */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">Personal Information</h2>

            {/* Show Employee ID only when editing */}
            {employeeId && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employee ID</label>
                <input
                  type="text"
                  value={formData.employee_id}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                />
                <p className="text-xs text-gray-500 mt-1">Employee ID is auto-generated and cannot be changed</p>
              </div>
            )}

            {/* Show notice for new employees */}
            {!employeeId && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Employee ID will be auto-generated</strong> when you save this employee based on their
                  department and year.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.first_name ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.first_name && <p className="text-red-500 text-sm mt-1">{errors.first_name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Middle Name</label>
                <input
                  type="text"
                  name="middle_name"
                  value={formData.middle_name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.last_name ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.last_name && <p className="text-red-500 text-sm mt-1">{errors.last_name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Suffix</label>
                <select
                  name="suffix"
                  value={formData.suffix}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select suffix</option>
                  <option value="Jr.">Jr.</option>
                  <option value="Sr.">Sr.</option>
                  <option value="II">II</option>
                  <option value="III">III</option>
                  <option value="IV">IV</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Civil Status</label>
                <select
                  name="civil_status"
                  value={formData.civil_status}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select status</option>
                  <option value="single">Single</option>
                  <option value="married">Married</option>
                  <option value="divorced">Divorced</option>
                  <option value="widowed">Widowed</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Birth Date</label>
              <input
                type="date"
                name="birth_date"
                value={formData.birth_date}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Complete address"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.email ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="+63 XXX XXX XXXX"
                />
              </div>
            </div>
          </div>

          {/* Employment & Government IDs */}
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">Employment Information</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <select
                  name="department_id"
                  value={formData.department_id}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select department</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Position</label>
                <input
                  type="text"
                  name="position"
                  value={formData.position}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Hire Date *</label>
                <input
                  type="date"
                  name="hire_date"
                  value={formData.hire_date}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.hire_date ? "border-red-500" : "border-gray-300"
                  }`}
                />
                {errors.hire_date && <p className="text-red-500 text-sm mt-1">{errors.hire_date}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Employment Status *</label>
                <select
                  name="employment_status"
                  value={formData.employment_status}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    errors.employment_status ? "border-red-500" : "border-gray-300"
                  }`}
                >
                  <option value="active">Active</option>
                  <option value="probation">Probation</option>
                  <option value="inactive">Inactive</option>
                  <option value="terminated">Terminated</option>
                </select>
                {errors.employment_status && <p className="text-red-500 text-sm mt-1">{errors.employment_status}</p>}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Basic Salary (PHP)</label>
              <input
                type="number"
                name="basic_salary"
                value={formData.basic_salary}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.00"
                step="0.01"
              />
            </div>

            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2 mt-8">Government IDs</h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">TIN Number</label>
              <input
                type="text"
                name="tin_number"
                value={formData.tin_number}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.tin_number ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="XXX-XXX-XXX-XXX"
              />
              {errors.tin_number && <p className="text-red-500 text-sm mt-1">{errors.tin_number}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SSS Number</label>
              <input
                type="text"
                name="sss_number"
                value={formData.sss_number}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.sss_number ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="XX-XXXXXXX-X"
              />
              {errors.sss_number && <p className="text-red-500 text-sm mt-1">{errors.sss_number}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PhilHealth Number</label>
              <input
                type="text"
                name="philhealth_number"
                value={formData.philhealth_number}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.philhealth_number ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="XX-XXXXXXXXX-X"
              />
              {errors.philhealth_number && <p className="text-red-500 text-sm mt-1">{errors.philhealth_number}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pag-IBIG Number</label>
              <input
                type="text"
                name="pagibig_number"
                value={formData.pagibig_number}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.pagibig_number ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="XXXX-XXXX-XXXX"
              />
              {errors.pagibig_number && <p className="text-red-500 text-sm mt-1">{errors.pagibig_number}</p>}
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-4 mt-8 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onSuccess}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{loading ? "Saving..." : "Save Employee"}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
