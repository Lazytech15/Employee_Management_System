const { app, BrowserWindow, ipcMain, dialog } = require("electron")
const path = require("path")
const fs = require("fs")
const sqlite3 = require("sqlite3").verbose()
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")

let mainWindow
let db
let dbPath // Changed from const to let
const JWT_SECRET = "your-secret-key-change-in-production"

// Get the application directory for storing the database
function getDatabasePath() {
  const appPath = app.getAppPath()
  const executableDir = path.dirname(process.execPath)

  const isDev = process.env.NODE_ENV === "development" || !app.isPackaged
  const dbDirectory = isDev ? appPath : executableDir

  console.log("App path:", appPath)
  console.log("Executable directory:", executableDir)
  console.log("Is development:", isDev)
  console.log("Database directory:", dbDirectory)

  dbPath = path.join(dbDirectory, "employee_management.db") // Updated line
  return dbPath
}

// Initialize SQLite database with proper error handling and synchronous operations
async function initDatabase() {
  return new Promise((resolve, reject) => {
    dbPath = getDatabasePath() // Updated line
    console.log("Database will be created at:", dbPath)

    // Ensure the directory exists and is writable
    const dbDir = path.dirname(dbPath)
    try {
      if (!fs.existsSync(dbDir)) {
        console.log("Creating directory:", dbDir)
        fs.mkdirSync(dbDir, { recursive: true })
      }

      // Test write permissions
      const testFile = path.join(dbDir, "test_write.tmp")
      fs.writeFileSync(testFile, "test", "utf8")
      fs.unlinkSync(testFile)
      console.log("✅ Directory is writable:", dbDir)
    } catch (error) {
      console.error("❌ Directory not writable:", error.message)
      // Fallback to user data directory if app directory is not writable
      const fallbackPath = path.join(app.getPath("userData"), "employee_management.db")
      console.log("🔄 Falling back to user data directory:", fallbackPath)

      const fallbackDir = path.dirname(fallbackPath)
      if (!fs.existsSync(fallbackDir)) {
        fs.mkdirSync(fallbackDir, { recursive: true })
      }

      // Update the database path to fallback location
      dbPath = fallbackPath // Updated line
    }

    // Create database connection
    db = new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE, (err) => {
      if (err) {
        console.error("Error opening database:", err.message)
        dialog.showErrorBox("Database Error", `Failed to open database: ${err.message}`)
        reject(err)
        return
      }
      console.log("✅ Connected to SQLite database at:", dbPath)
    })

    // Enable WAL mode for better concurrency
    db.run("PRAGMA journal_mode=WAL", (err) => {
      if (err) {
        console.error("Error setting WAL mode:", err.message)
      } else {
        console.log("✅ WAL mode enabled")
      }
    })

    // Create tables in the correct order to handle foreign key dependencies
    db.serialize(() => {
      console.log("🔧 Setting up database tables...")

      // Enable foreign keys
      db.run("PRAGMA foreign_keys = ON", (err) => {
        if (err) {
          console.error("Error enabling foreign keys:", err.message)
        } else {
          console.log("✅ Foreign keys enabled")
        }
      })

      // Create departments table first (no dependencies) - NOW WITH CODE COLUMN
      db.run(
        `CREATE TABLE IF NOT EXISTS departments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          code TEXT NOT NULL UNIQUE,
          description TEXT,
          manager_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (manager_id) REFERENCES employees (id)
        )`,
        (err) => {
          if (err) {
            console.error("Error creating departments table:", err.message)
          } else {
            console.log("✅ Departments table ready")
            checkAndAddCodeColumn()
          }
        },
      )

      // Create employees table (depends on departments) - WITH APPROVAL STATUS
      db.run(
        `CREATE TABLE IF NOT EXISTS employees (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          employee_id TEXT UNIQUE NOT NULL,
          first_name TEXT NOT NULL,
          middle_name TEXT,
          last_name TEXT NOT NULL,
          suffix TEXT,
          email TEXT UNIQUE,
          phone TEXT,
          address TEXT,
          birth_date TEXT,
          gender TEXT,
          civil_status TEXT,
          tin_number TEXT,
          sss_number TEXT,
          philhealth_number TEXT,
          pagibig_number TEXT,
          department_id INTEGER,
          position TEXT,
          hire_date TEXT,
          employment_status TEXT DEFAULT 'active',
          approval_status TEXT DEFAULT 'approved',
          basic_salary REAL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (department_id) REFERENCES departments (id)
        )`,
        (err) => {
          if (err) {
            console.error("Error creating employees table:", err.message)
          } else {
            console.log("✅ Employees table ready")
            checkAndAddApprovalStatusColumn()
          }
        },
      )

      // Create users table (depends on employees)
      db.run(
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT UNIQUE NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'user',
          employee_id INTEGER,
          is_active BOOLEAN DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (employee_id) REFERENCES employees (id)
        )`,
        (err) => {
          if (err) {
            console.error("Error creating users table:", err.message)
          } else {
            console.log("✅ Users table ready")
          }
        },
      )

      // Create activity logs table (depends on users)
      db.run(
        `CREATE TABLE IF NOT EXISTS activity_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          action TEXT NOT NULL,
          table_name TEXT,
          record_id INTEGER,
          old_values TEXT,
          new_values TEXT,
          ip_address TEXT,
          user_agent TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )`,
        (err) => {
          if (err) {
            console.error("Error creating activity_logs table:", err.message)
          } else {
            console.log("✅ Activity logs table ready")
          }
        },
      )

      // Create leave requests table (depends on employees)
      db.run(
        `CREATE TABLE IF NOT EXISTS leave_requests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          employee_id INTEGER NOT NULL,
          leave_type TEXT NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          days_requested INTEGER NOT NULL,
          reason TEXT,
          status TEXT DEFAULT 'pending',
          approved_by INTEGER,
          requested_by TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (employee_id) REFERENCES employees (id),
          FOREIGN KEY (approved_by) REFERENCES employees (id)
        )`,
        (err) => {
          if (err) {
            console.error("Error creating leave_requests table:", err.message)
          } else {
            console.log("✅ Leave requests table ready")
          }
        },
      )

      // Create attendance table (depends on employees)
      db.run(
        `CREATE TABLE IF NOT EXISTS attendance (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          employee_id INTEGER NOT NULL,
          date TEXT NOT NULL,
          time_in TEXT,
          time_out TEXT,
          break_start TEXT,
          break_end TEXT,
          overtime_hours REAL DEFAULT 0,
          status TEXT DEFAULT 'present',
          notes TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (employee_id) REFERENCES employees (id),
          UNIQUE(employee_id, date)
        )`,
        (err) => {
          if (err) {
            console.error("Error creating attendance table:", err.message)
          } else {
            console.log("✅ Attendance table ready")
          }
        },
      )

      // Insert default data after all tables are created
      setTimeout(() => {
        console.log("🔍 All tables created, inserting default data...")
        insertDefaultData()
        resolve()
      }, 1000)
    })
  })
}

// Function to check and add approval_status column to existing employees table
function checkAndAddApprovalStatusColumn() {
  db.all("PRAGMA table_info(employees)", (err, columns) => {
    if (err) {
      console.error("Error checking employees table structure:", err.message)
      return
    }

    const hasApprovalStatusColumn = columns.some((col) => col.name === "approval_status")

    if (!hasApprovalStatusColumn) {
      console.log("🔧 Adding approval_status column to employees table...")
      db.run("ALTER TABLE employees ADD COLUMN approval_status TEXT DEFAULT 'approved'", (err) => {
        if (err) {
          console.error("Error adding approval_status column:", err.message)
        } else {
          console.log("✅ Approval_status column added to employees table")
        }
      })
    } else {
      console.log("✅ Approval_status column already exists in employees table")
    }
  })
}

// Function to check and add code column to existing departments table
function checkAndAddCodeColumn() {
  db.all("PRAGMA table_info(departments)", (err, columns) => {
    if (err) {
      console.error("Error checking departments table structure:", err.message)
      return
    }

    const hasCodeColumn = columns.some((col) => col.name === "code")

    if (!hasCodeColumn) {
      console.log("🔧 Adding code column to departments table...")
      db.run("ALTER TABLE departments ADD COLUMN code TEXT", (err) => {
        if (err) {
          console.error("Error adding code column:", err.message)
        } else {
          console.log("✅ Code column added to departments table")
          updateExistingDepartmentCodes()
        }
      })
    } else {
      console.log("✅ Code column already exists in departments table")
      updateExistingDepartmentCodes()
    }
  })
}

// Function to update existing departments with codes
function updateExistingDepartmentCodes() {
  const departmentCodes = {
    "Human Resources": "HR",
    "Information Technology": "IT",
    Finance: "FIN",
    Operations: "OPS",
    Marketing: "MKT",
    Sales: "SAL",
    Legal: "LEG",
  }

  db.all("SELECT id, name, code FROM departments", (err, departments) => {
    if (err) {
      console.error("Error fetching departments for code update:", err.message)
      return
    }

    departments.forEach((dept) => {
      if (!dept.code && departmentCodes[dept.name]) {
        db.run("UPDATE departments SET code = ? WHERE id = ?", [departmentCodes[dept.name], dept.id], (err) => {
          if (err) {
            console.error(`Error updating code for department ${dept.name}:`, err.message)
          } else {
            console.log(`✅ Updated department ${dept.name} with code ${departmentCodes[dept.name]}`)
          }
        })
      }
    })
  })
}

// Insert default data with better error handling
function insertDefaultData() {
  console.log("📝 Setting up default data...")

  // Insert default departments with codes
  const departments = [
    ["Human Resources", "HR", "Manages employee relations and policies"],
    ["Information Technology", "IT", "Handles technology infrastructure and development"],
    ["Finance", "FIN", "Manages financial operations and accounting"],
    ["Operations", "OPS", "Oversees daily business operations"],
    ["Marketing", "MKT", "Handles marketing and promotional activities"],
    ["Sales", "SAL", "Manages sales and customer relationships"],
    ["Legal", "LEG", "Handles legal matters and compliance"],
  ]

  let departmentsInserted = 0
  departments.forEach(([name, code, description]) => {
    db.run(
      `INSERT OR IGNORE INTO departments (name, code, description) VALUES (?, ?, ?)`,
      [name, code, description],
      function (err) {
        if (err) {
          console.error(`Error inserting department ${name}:`, err.message)
        } else if (this.changes > 0) {
          console.log(`✅ Inserted department: ${name} (${code})`)
        }
        departmentsInserted++

        // After all departments are processed, create admin user
        if (departmentsInserted === departments.length) {
          createAdminUser()
        }
      },
    )
  })
}

function createAdminUser() {
  // Check if admin user already exists
  db.get("SELECT id FROM users WHERE username = 'admin'", (err, existingAdmin) => {
    if (err) {
      console.error("Error checking for admin user:", err.message)
      return
    }

    if (!existingAdmin) {
      // Insert default admin user with superadmin role
      const adminPassword = bcrypt.hashSync("admin123", 10)
      db.run(
        `INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)`,
        ["admin", "admin@company.com", adminPassword, "superadmin"],
        (err) => {
          if (err) {
            console.error("Error creating admin user:", err.message)
          } else {
            console.log("✅ Default admin user created (username: admin, password: admin123)")
            console.log("🎉 Database initialization completed successfully!")
            setTimeout(() => ensureAdminEmployee(), 1000)
          }
        },
      )
    } else {
      console.log("✅ Admin user already exists")
      // Update existing admin to superadmin if needed
      db.run("UPDATE users SET role = 'superadmin' WHERE username = 'admin' AND role != 'superadmin'", (err) => {
        if (err) {
          console.error("Error updating admin role:", err.message)
        } else {
          console.log("✅ Admin role updated to superadmin")
        }
      })
      console.log("🎉 Database initialization completed successfully!")
      setTimeout(() => ensureAdminEmployee(), 1000)
    }
  })
}

function ensureAdminEmployee() {
  db.get("SELECT * FROM users WHERE username = 'admin'", (err, adminUser) => {
    if (err || !adminUser) return

    if (!adminUser.employee_id) {
      // Get HR department ID (or create if doesn't exist)
      db.get("SELECT id FROM departments WHERE name = 'Human Resources'", (err, dept) => {
        const deptId = dept ? dept.id : 1 // Default to first department

        // Create an employee record for admin if it doesn't exist
        db.run(
          `INSERT INTO employees (employee_id, first_name, last_name, email, position, department_id, hire_date, employment_status, approval_status, basic_salary)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            "ADMIN001",
            "System",
            "Administrator",
            "admin@company.com",
            "System Administrator",
            deptId,
            new Date().toISOString().split("T")[0],
            "active",
            "approved",
            0,
          ],
          function (err) {
            if (err) {
              console.error("Error creating admin employee record:", err.message)
            } else {
              // Link the admin user to the employee record
              db.run(`UPDATE users SET employee_id = ? WHERE id = ?`, [this.lastID, adminUser.id], (err) => {
                if (err) {
                  console.error("Error linking admin user to employee:", err.message)
                } else {
                  console.log("✅ Admin user linked to employee record")
                }
              })
            }
          },
        )
      })
    }
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "assets", "icon.png"),
    titleBarStyle: "default",
    show: false,
    title: "Employee Management System - Philippines",
  })

  const isDev = process.env.NODE_ENV === "development"
  if (isDev) {
    mainWindow.loadURL("http://localhost:5173")
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"))
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.show()
    console.log("🚀 Application window ready")
  })

  mainWindow.on("closed", () => {
    mainWindow = null
  })
}

// Initialize app with proper async handling
app.whenReady().then(async () => {
  console.log("🔄 Initializing Employee Management System...")

  try {
    await initDatabase()
    console.log("✅ Database initialized successfully")
    createWindow()
  } catch (error) {
    console.error("❌ Failed to initialize database:", error)
    dialog.showErrorBox("Initialization Error", `Failed to initialize database: ${error.message}`)
    app.quit()
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    if (db) {
      db.close((err) => {
        if (err) {
          console.error("Error closing database:", err.message)
        } else {
          console.log("✅ Database connection closed")
        }
      })
    }
    app.quit()
  }
})

// Helper function to log activities
function logActivity(userId, action, tableName = null, recordId = null, oldValues = null, newValues = null) {
  if (!userId) {
    console.warn("Attempted to log activity without valid user ID:", action)
    return
  }

  const logData = {
    user_id: userId,
    action,
    table_name: tableName,
    record_id: recordId,
    old_values: oldValues ? JSON.stringify(oldValues) : null,
    new_values: newValues ? JSON.stringify(newValues) : null,
    ip_address: "127.0.0.1",
    user_agent: "Electron App",
  }

  db.run(
    `INSERT INTO activity_logs (user_id, action, table_name, record_id, old_values, new_values, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      logData.user_id,
      logData.action,
      logData.table_name,
      logData.record_id,
      logData.old_values,
      logData.new_values,
      logData.ip_address,
      logData.user_agent,
    ],
    (err) => {
      if (err) {
        console.error("Error logging activity:", err.message)
      }
    },
  )
}

// Authentication handlers
let currentUserSession = null

ipcMain.handle("login", async (event, credentials) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      resolve({ success: false, message: "Database not initialized" })
      return
    }

    const { username, password } = credentials

    db.get(
      `SELECT u.*, e.first_name, e.last_name, e.employee_id as employee_code, e.id as employee_db_id
       FROM users u 
       LEFT JOIN employees e ON u.employee_id = e.id 
       WHERE u.username = ? AND u.is_active = 1`,
      [username],
      (err, user) => {
        if (err) {
          console.error("Database error during login:", err.message)
          reject(err)
          return
        }

        if (!user || !bcrypt.compareSync(password, user.password_hash)) {
          if (user && user.id) {
            logActivity(user.id, `Failed login attempt for username: ${username}`)
          }
          resolve({ success: false, message: "Invalid credentials" })
          return
        }

        const token = jwt.sign({ userId: user.id, username: user.username, role: user.role }, JWT_SECRET, {
          expiresIn: "8h",
        })

        currentUserSession = {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          employee_id: user.employee_db_id,
          employee_code: user.employee_code,
          first_name: user.first_name,
          last_name: user.last_name,
        }

        if (user.id) {
          logActivity(user.id, "User logged in")
        }

        resolve({
          success: true,
          token,
          user: currentUserSession,
        })
      },
    )
  })
})

ipcMain.handle("getCurrentUser", async (event) => {
  return new Promise((resolve, reject) => {
    if (!currentUserSession) {
      resolve(null)
      return
    }

    db.get(
      `SELECT u.*, e.first_name, e.last_name, e.employee_id as employee_code, e.id as employee_db_id
       FROM users u 
       LEFT JOIN employees e ON u.employee_id = e.id 
       WHERE u.id = ? AND u.is_active = 1`,
      [currentUserSession.id],
      (err, user) => {
        if (err) {
          console.error("Error fetching current user:", err.message)
          reject(err)
          return
        }

        if (!user) {
          currentUserSession = null
          resolve(null)
          return
        }

        currentUserSession = {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          employee_id: user.employee_db_id,
          employee_code: user.employee_code,
          first_name: user.first_name,
          last_name: user.last_name,
        }

        resolve(currentUserSession)
      },
    )
  })
})

ipcMain.handle("logout", async (event, userId) => {
  if (userId) {
    logActivity(userId, "User logged out")
  }
  currentUserSession = null
  return { success: true }
})

// Employee operations - FIXED WITH PROPER RETURNS
ipcMain.handle("get-employees", async (event, { userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all(
      `SELECT e.*, d.name as department_name 
       FROM employees e 
       LEFT JOIN departments d ON e.department_id = d.id 
       ORDER BY e.last_name, e.first_name`,
      (err, rows) => {
        if (err) {
          console.error("Error fetching employees:", err.message)
          reject(err)
        } else {
          console.log(`✅ Fetched ${rows.length} employees`)
          resolve(rows || [])
        }
      },
    )
  })
})

ipcMain.handle("get-employee", async (event, { id, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.get(
      `SELECT e.*, d.name as department_name 
       FROM employees e 
       LEFT JOIN departments d ON e.department_id = d.id 
       WHERE e.id = ?`,
      [id],
      (err, row) => {
        if (err) {
          console.error("Error fetching employee:", err.message)
          reject(err)
        } else {
          if (userId) logActivity(userId, "Viewed employee details", "employees", id)
          resolve(row)
        }
      },
    )
  })
})

ipcMain.handle("create-employee", async (event, { employee, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    const { department_id } = employee
    if (!department_id) {
      reject(new Error("Department ID is required for auto-generation"))
      return
    }

    const currentYear = new Date().getFullYear()
    const yearSuffix = currentYear.toString().slice(-2)

    // First get the department code
    db.get("SELECT code FROM departments WHERE id = ?", [department_id], (err, deptRow) => {
      if (err) {
        console.error("Error getting department:", err.message)
        reject(err)
        return
      }

      if (!deptRow) {
        reject(new Error("Department not found"))
        return
      }

      if (!deptRow.code) {
        reject(new Error("Department does not have a code assigned. Please update the department with a code first."))
        return
      }

      const deptCode = deptRow.code
      const prefix = `${deptCode}${yearSuffix}`

      // Get the last employee ID for this department and year combination
      db.get(
        `SELECT employee_id FROM employees 
         WHERE employee_id LIKE '${prefix}%' 
         ORDER BY CAST(SUBSTR(employee_id, ${prefix.length + 1}) AS INTEGER) DESC LIMIT 1`,
        (err, row) => {
          if (err) {
            console.error("Error getting last employee ID:", err.message)
            reject(err)
            return
          }

          // Generate next employee ID for this department and year
          let nextId = `${prefix}001`
          if (row && row.employee_id) {
            const lastNumber = Number.parseInt(row.employee_id.substring(prefix.length))
            const nextNumber = lastNumber + 1
            nextId = `${prefix}${nextNumber.toString().padStart(3, "0")}`
          }

          // Insert employee with auto-generated ID
          const {
            first_name,
            middle_name,
            last_name,
            suffix,
            email,
            phone,
            address,
            birth_date,
            gender,
            civil_status,
            tin_number,
            sss_number,
            philhealth_number,
            pagibig_number,
            position,
            hire_date,
            employment_status,
            approval_status,
            basic_salary,
          } = employee

          db.run(
            `INSERT INTO employees (
              employee_id, first_name, middle_name, last_name, suffix, email, phone,
              address, birth_date, gender, civil_status, tin_number, sss_number,
              philhealth_number, pagibig_number, department_id, position, hire_date,
              employment_status, approval_status, basic_salary
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              nextId,
              first_name,
              middle_name,
              last_name,
              suffix,
              email,
              phone,
              address,
              birth_date,
              gender,
              civil_status,
              tin_number,
              sss_number,
              philhealth_number,
              pagibig_number,
              department_id,
              position,
              hire_date,
              employment_status || "active",
              approval_status || "approved",
              basic_salary,
            ],
            function (err) {
              if (err) {
                console.error("Error creating employee:", err.message)
                reject(err)
              } else {
                const newEmployee = { ...employee, employee_id: nextId }
                if (userId) logActivity(userId, "Created new employee", "employees", this.lastID, null, newEmployee)
                console.log(`✅ Created employee ${nextId} in department ${deptCode}`)
                resolve({ id: this.lastID, ...newEmployee })
              }
            },
          )
        },
      )
    })
  })
})

ipcMain.handle("update-employee", async (event, { id, employee, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    // Get old employee data for logging
    db.get("SELECT * FROM employees WHERE id = ?", [id], (err, oldEmployee) => {
      if (err) {
        console.error("Error fetching employee for update:", err.message)
        reject(err)
        return
      }

      const {
        first_name,
        middle_name,
        last_name,
        suffix,
        email,
        phone,
        address,
        birth_date,
        gender,
        civil_status,
        tin_number,
        sss_number,
        philhealth_number,
        pagibig_number,
        department_id,
        position,
        hire_date,
        employment_status,
        basic_salary,
      } = employee

      db.run(
        `UPDATE employees SET 
         first_name = ?, middle_name = ?, last_name = ?, suffix = ?, email = ?, phone = ?,
         address = ?, birth_date = ?, gender = ?, civil_status = ?, tin_number = ?, sss_number = ?,
         philhealth_number = ?, pagibig_number = ?, department_id = ?, position = ?, hire_date = ?,
         employment_status = ?, basic_salary = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          first_name,
          middle_name,
          last_name,
          suffix,
          email,
          phone,
          address,
          birth_date,
          gender,
          civil_status,
          tin_number,
          sss_number,
          philhealth_number,
          pagibig_number,
          department_id,
          position,
          hire_date,
          employment_status,
          basic_salary,
          id,
        ],
        function (err) {
          if (err) {
            console.error("Error updating employee:", err.message)
            reject(err)
          } else {
            if (userId) logActivity(userId, "Updated employee", "employees", id, oldEmployee, employee)
            resolve({ updated: this.changes > 0 })
          }
        },
      )
    })
  })
})

ipcMain.handle("delete-employee", async (event, { id, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    // First get the employee data for logging
    db.get("SELECT * FROM employees WHERE id = ?", [id], (err, employee) => {
      if (err) {
        console.error("Error fetching employee for deletion:", err.message)
        reject(err)
        return
      }

      db.run("DELETE FROM employees WHERE id = ?", [id], function (err) {
        if (err) {
          console.error("Error deleting employee:", err.message)
          reject(err)
        } else {
          if (userId) logActivity(userId, "Deleted employee", "employees", id, employee, null)
          resolve({ deleted: this.changes > 0 })
        }
      })
    })
  })
})

// Department operations - FIXED WITH PROPER RETURNS
ipcMain.handle("get-departments", async (event, { userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all("SELECT * FROM departments ORDER BY name", (err, rows) => {
      if (err) {
        console.error("Error fetching departments:", err.message)
        reject(err)
      } else {
        console.log(`✅ Fetched ${rows.length} departments`)
        resolve(rows || [])
      }
    })
  })
})

// Leave operations - FIXED WITH PROPER RETURNS
ipcMain.handle("get-leave-requests", async (event, { userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all(
      `SELECT lr.*, e.first_name, e.last_name, e.employee_id as employee_id_code
       FROM leave_requests lr
       JOIN employees e ON lr.employee_id = e.id
       ORDER BY lr.created_at DESC`,
      (err, rows) => {
        if (err) {
          console.error("Error fetching leave requests:", err.message)
          reject(err)
        } else {
          console.log(`✅ Fetched ${rows.length} leave requests`)
          resolve(rows || [])
        }
      },
    )
  })
})

ipcMain.handle("create-leave-request", async (event, { leaveRequest, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    const { employee_id, leave_type, start_date, end_date, days_requested, reason, requested_by } = leaveRequest

    db.run(
      `INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, days_requested, reason, requested_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [employee_id, leave_type, start_date, end_date, days_requested, reason, requested_by],
      function (err) {
        if (err) {
          console.error("Error creating leave request:", err.message)
          reject(err)
        } else {
          if (userId) logActivity(userId, "Created leave request", "leave_requests", this.lastID, null, leaveRequest)
          resolve({ id: this.lastID, ...leaveRequest })
        }
      },
    )
  })
})

ipcMain.handle("update-leave-status", async (event, { id, status, approved_by, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    // Get old status for logging
    db.get("SELECT * FROM leave_requests WHERE id = ?", [id], (err, oldRequest) => {
      if (err) {
        console.error("Error fetching leave request for update:", err.message)
        reject(err)
        return
      }

      if (!oldRequest) {
        reject(new Error("Leave request not found"))
        return
      }

      db.run(
        `UPDATE leave_requests SET status = ?, approved_by = ? WHERE id = ?`,
        [status, approved_by, id],
        function (err) {
          if (err) {
            console.error("Error updating leave status:", err.message)
            reject(err)
          } else {
            console.log(`✅ Leave request ${id} updated: status=${status}, approved_by=${approved_by}`)

            if (userId) {
              logActivity(
                userId,
                `${status} leave request`,
                "leave_requests",
                id,
                { status: oldRequest.status, approved_by: oldRequest.approved_by },
                { status, approved_by },
              )
            }
            resolve({
              updated: this.changes > 0,
              id: id,
              status: status,
              approved_by: approved_by,
            })
          }
        },
      )
    })
  })
})

// Role-based handlers for enhanced features
ipcMain.handle("get-pending-employees", async (event, { userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all(
      `SELECT e.*, d.name as department_name 
       FROM employees e 
       LEFT JOIN departments d ON e.department_id = d.id 
       WHERE e.approval_status = 'pending'
       ORDER BY e.created_at DESC`,
      (err, rows) => {
        if (err) {
          console.error("Error fetching pending employees:", err.message)
          reject(err)
        } else {
          console.log(`✅ Fetched ${rows.length} pending employees`)
          resolve(rows || [])
        }
      },
    )
  })
})

ipcMain.handle("get-pending-leaves", async (event, { userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all(
      `SELECT lr.*, e.first_name, e.last_name, e.employee_id as employee_id_code
       FROM leave_requests lr
       JOIN employees e ON lr.employee_id = e.id
       WHERE lr.status = 'pending'
       ORDER BY lr.created_at DESC`,
      (err, rows) => {
        if (err) {
          console.error("Error fetching pending leaves:", err.message)
          reject(err)
        } else {
          resolve(rows || [])
        }
      },
    )
  })
})

ipcMain.handle("update-employee-status", async (event, { id, status, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    // Get old employee data for logging
    db.get("SELECT * FROM employees WHERE id = ?", [id], (err, oldEmployee) => {
      if (err) {
        console.error("Error fetching employee for status update:", err.message)
        reject(err)
        return
      }

      db.run(
        `UPDATE employees SET approval_status = ?, employment_status = ? WHERE id = ?`,
        [status === "active" ? "approved" : "rejected", status, id],
        function (err) {
          if (err) {
            console.error("Error updating employee status:", err.message)
            reject(err)
          } else {
            if (userId) {
              logActivity(
                userId,
                `${status === "active" ? "Approved" : "Rejected"} employee`,
                "employees",
                id,
                { approval_status: oldEmployee.approval_status, employment_status: oldEmployee.employment_status },
                { approval_status: status === "active" ? "approved" : "rejected", employment_status: status },
              )
            }
            resolve({ updated: this.changes > 0 })
          }
        },
      )
    })
  })
})

// Activity logs
ipcMain.handle("get-activity-logs", async (event, { userId, limit = 100 }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all(
      `SELECT al.*, u.username, e.first_name, e.last_name
       FROM activity_logs al
       JOIN users u ON al.user_id = u.id
       LEFT JOIN employees e ON u.employee_id = e.id
       ORDER BY al.created_at DESC
       LIMIT ?`,
      [limit],
      (err, rows) => {
        if (err) {
          console.error("Error fetching activity logs:", err.message)
          reject(err)
        } else {
          resolve(rows || [])
        }
      },
    )
  })
})

// User Management handlers
ipcMain.handle("get-users", async (event, { userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    db.all(
      `SELECT u.*, e.first_name, e.last_name, e.employee_id as employee_code, d.name as department_name
       FROM users u
       LEFT JOIN employees e ON u.employee_id = e.id
       LEFT JOIN departments d ON e.department_id = d.id
       ORDER BY u.username`,
      (err, rows) => {
        if (err) {
          console.error("Error fetching users:", err.message)
          reject(err)
        } else {
          console.log(`✅ Fetched ${rows.length} users`)
          resolve(rows || [])
        }
      },
    )
  })
})

ipcMain.handle("create-user", async (event, { user, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    const { username, email, password, role, employee_id } = user
    const hashedPassword = bcrypt.hashSync(password, 10)

    db.run(
      `INSERT INTO users (username, email, password_hash, role, employee_id)
       VALUES (?, ?, ?, ?, ?)`,
      [username, email, hashedPassword, role, employee_id || null],
      function (err) {
        if (err) {
          console.error("Error creating user:", err.message)
          reject(err)
        } else {
          if (userId) logActivity(userId, "Created new user", "users", this.lastID, null, { username, email, role })
          resolve({ id: this.lastID, username, email, role, employee_id })
        }
      },
    )
  })
})

ipcMain.handle("update-user", async (event, { id, user, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    // Get old user data for logging
    db.get("SELECT * FROM users WHERE id = ?", [id], (err, oldUser) => {
      if (err) {
        console.error("Error fetching user for update:", err.message)
        reject(err)
        return
      }

      const { username, email, role, employee_id, is_active } = user
      let updateQuery = `UPDATE users SET username = ?, email = ?, role = ?, employee_id = ?, is_active = ? WHERE id = ?`
      let params = [username, email, role, employee_id || null, is_active, id]

      // If password is provided, hash it and include in update
      if (user.password && user.password.trim() !== "") {
        const hashedPassword = bcrypt.hashSync(user.password, 10)
        updateQuery = `UPDATE users SET username = ?, email = ?, password_hash = ?, role = ?, employee_id = ?, is_active = ? WHERE id = ?`
        params = [username, email, hashedPassword, role, employee_id || null, is_active, id]
      }

      db.run(updateQuery, params, function (err) {
        if (err) {
          console.error("Error updating user:", err.message)
          reject(err)
        } else {
          if (userId) logActivity(userId, "Updated user", "users", id, oldUser, user)
          resolve({ updated: this.changes > 0 })
        }
      })
    })
  })
})

ipcMain.handle("delete-user", async (event, { id, userId }) => {
  return new Promise((resolve, reject) => {
    if (!db) {
      reject(new Error("Database not initialized"))
      return
    }

    // Prevent deletion of the current user
    if (currentUserSession && currentUserSession.id === id) {
      reject(new Error("Cannot delete your own user account"))
      return
    }

    // Get user data for logging
    db.get("SELECT * FROM users WHERE id = ?", [id], (err, user) => {
      if (err) {
        console.error("Error fetching user for deletion:", err.message)
        reject(err)
        return
      }

      db.run("DELETE FROM users WHERE id = ?", [id], function (err) {
        if (err) {
          console.error("Error deleting user:", err.message)
          reject(err)
        } else {
          if (userId) logActivity(userId, "Deleted user", "users", id, user, null)
          resolve({ deleted: this.changes > 0 })
        }
      })
    })
  })
})

// Database info and testing
ipcMain.handle("get-database-info", async () => {
  const dbPath = getDatabasePath()
  return {
    path: dbPath,
    exists: fs.existsSync(dbPath),
    size: fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0,
  }
})

ipcMain.handle("test-database", async () => {
  return new Promise((resolve) => {
    if (!db) {
      resolve({ success: false, error: "Database not initialized" })
      return
    }

    db.get("SELECT COUNT(*) as count FROM sqlite_master WHERE type='table'", (err, result) => {
      if (err) {
        resolve({ success: false, error: err.message })
      } else {
        resolve({ success: true, tableCount: result.count })
      }
    })
  })
})
