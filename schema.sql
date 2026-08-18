CREATE DATABASE IF NOT EXISTS student_management;

USE student_management;

DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS departments;

CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,

    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,

    email VARCHAR(150) NOT NULL UNIQUE,

    phone VARCHAR(15),

    date_of_birth DATE NOT NULL,

    gender ENUM('Male', 'Female', 'Other') NOT NULL,

    department_id INT NOT NULL,

    admission_year YEAR NOT NULL,

    address VARCHAR(255),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_student_department
        FOREIGN KEY (department_id)
        REFERENCES departments(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

INSERT INTO departments (name)
VALUES
('Computer Science'),
('Information Technology'),
('Electronics'),
('Mechanical Engineering'),
('Civil Engineering');

INSERT INTO students
(
    first_name,
    last_name,
    email,
    phone,
    date_of_birth,
    gender,
    department_id,
    admission_year,
    address
)
VALUES
(
    'Rahul',
    'Sharma',
    'rahul@example.com',
    '9876543210',
    '2003-05-15',
    'Male',
    1,
    2024,
    'Jaipur, Rajasthan'
),
(
    'Priya',
    'Verma',
    'priya@example.com',
    '9876543211',
    '2004-08-20',
    'Female',
    2,
    2024,
    'Delhi'
);
