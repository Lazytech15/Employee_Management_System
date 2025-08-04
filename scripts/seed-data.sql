
INSERT OR IGNORE INTO departments (name, description) VALUES 
  ('Human Resources', 'Manages employee relations and policies'),
  ('Information Technology', 'Handles technology infrastructure and development'),
  ('Finance', 'Manages financial operations and accounting'),
  ('Operations', 'Oversees daily business operations'),
  ('Marketing', 'Handles marketing and promotional activities'),
  ('Sales', 'Manages sales and customer relationships'),
  ('Legal', 'Handles legal matters and compliance');


INSERT OR IGNORE INTO employees (
  employee_id, first_name, middle_name, last_name, suffix, email, phone,
  address, birth_date, gender, civil_status, tin_number, sss_number,
  philhealth_number, pagibig_number, department_id, position, hire_date,
  employment_status, basic_salary
) VALUES 
  ('EMP001', 'Juan', 'Santos', 'Dela Cruz', '', 'juan.delacruz@company.com', '+63 917 123 4567',
   'Quezon City, Metro Manila', '1990-05-15', 'male', 'married', '123-456-789-000', '12-3456789-0',
   '12-345678901-2', '1234-5678-9012', 1, 'HR Manager', '2020-01-15', 'active', 50000.00),
   
  ('EMP002', 'Maria', 'Garcia', 'Santos', '', 'maria.santos@company.com', '+63 918 234 5678',
   'Makati City, Metro Manila', '1988-08-22', 'female', 'single', '234-567-890-111', '23-4567890-1',
   '23-456789012-3', '2345-6789-0123', 2, 'Software Developer', '2019-03-10', 'active', 45000.00),
   
  ('EMP003', 'Jose', 'Miguel', 'Reyes', 'Jr.', 'jose.reyes@company.com', '+63 919 345 6789',
   'Pasig City, Metro Manila', '1985-12-03', 'male', 'married', '345-678-901-222', '34-5678901-2',
   '34-567890123-4', '3456-7890-1234', 3, 'Finance Officer', '2018-07-20', 'active', 40000.00),
   
  ('EMP004', 'Ana', 'Luz', 'Villanueva', '', 'ana.villanueva@company.com', '+63 920 456 7890',
   'Taguig City, Metro Manila', '1992-02-14', 'female', 'single', '456-789-012-333', '45-6789012-3',
   '45-678901234-5', '4567-8901-2345', 4, 'Operations Supervisor', '2021-09-05', 'active', 38000.00),
   
  ('EMP005', 'Roberto', 'Cruz', 'Mendoza', 'Sr.', 'roberto.mendoza@company.com', '+63 921 567 8901',
   'Mandaluyong City, Metro Manila', '1980-11-30', 'male', 'married', '567-890-123-444', '56-7890123-4',
   '56-789012345-6', '5678-9012-3456', 5, 'Marketing Specialist', '2017-04-12', 'active', 42000.00);

INSERT OR IGNORE INTO leave_requests (
  employee_id, leave_type, start_date, end_date, days_requested, reason, status
) VALUES 
  (1, 'Vacation Leave', '2024-02-15', '2024-02-19', 5, 'Family vacation', 'approved'),
  (2, 'Sick Leave', '2024-01-20', '2024-01-22', 3, 'Flu symptoms', 'approved'),
  (3, 'Emergency Leave', '2024-01-25', '2024-01-25', 1, 'Family emergency', 'pending'),
  (4, 'Personal Leave', '2024-02-10', '2024-02-12', 3, 'Personal matters', 'pending'),
  (5, 'Vacation Leave', '2024-03-01', '2024-03-05', 5, 'Rest and relaxation', 'pending');
