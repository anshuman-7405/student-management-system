require("dotenv").config();

const express = require("express");
const mysql = require("mysql2/promise");
const helmet = require("helmet");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 3000;

/*
|--------------------------------------------------------------------------
| Middleware
|--------------------------------------------------------------------------
*/

app.use(helmet());

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

/*
|--------------------------------------------------------------------------
| MySQL Connection Pool
|--------------------------------------------------------------------------
*/

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/*
|--------------------------------------------------------------------------
| Validation Functions
|--------------------------------------------------------------------------
*/

function validateStudent(data) {
  const errors = [];

  const firstName = String(data.first_name || "").trim();
  const lastName = String(data.last_name || "").trim();
  const email = String(data.email || "").trim();
  const phone = String(data.phone || "").trim();
  const dob = String(data.date_of_birth || "").trim();
  const gender = String(data.gender || "").trim();
  const departmentId = Number(data.department_id);
  const admissionYear = Number(data.admission_year);
  const address = String(data.address || "").trim();

  if (!firstName) {
    errors.push("First name is required.");
  } else if (!/^[A-Za-z ]{2,50}$/.test(firstName)) {
    errors.push("First name must contain only letters and spaces.");
  }

  if (!lastName) {
    errors.push("Last name is required.");
  } else if (!/^[A-Za-z ]{2,50}$/.test(lastName)) {
    errors.push("Last name must contain only letters and spaces.");
  }

  if (!email) {
    errors.push("Email is required.");
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("Please enter a valid email address.");
  }

  if (phone && !/^[0-9]{10,15}$/.test(phone)) {
    errors.push("Phone number must contain 10 to 15 digits.");
  }

  if (!dob) {
    errors.push("Date of birth is required.");
  }

  if (!["Male", "Female", "Other"].includes(gender)) {
    errors.push("Invalid gender.");
  }

  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    errors.push("Valid department is required.");
  }

  const currentYear = new Date().getFullYear();

  if (
    !Number.isInteger(admissionYear) ||
    admissionYear < 2000 ||
    admissionYear > currentYear
  ) {
    errors.push("Invalid admission year.");
  }

  if (address.length > 255) {
    errors.push("Address cannot exceed 255 characters.");
  }

  return {
    errors,
    data: {
      first_name: firstName,
      last_name: lastName,
      email,
      phone: phone || null,
      date_of_birth: dob,
      gender,
      department_id: departmentId,
      admission_year: admissionYear,
      address: address || null,
    },
  };
}

/*
|--------------------------------------------------------------------------
| Database Helper
|--------------------------------------------------------------------------
*/

async function departmentExists(departmentId) {
  const [rows] = await pool.execute("SELECT id FROM departments WHERE id = ?", [
    departmentId,
  ]);

  return rows.length > 0;
}

/*
|--------------------------------------------------------------------------
| GET Departments
|--------------------------------------------------------------------------
*/

app.get("/api/departments", async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `
            SELECT id, name
            FROM departments
            ORDER BY name ASC
            `,
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch departments.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| GET Students
| Search + Sorting + Pagination
|--------------------------------------------------------------------------
*/

app.get("/api/students", async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();

    const allowedSortColumns = {
      id: "s.id",
      first_name: "s.first_name",
      last_name: "s.last_name",
      email: "s.email",
      department: "d.name",
      admission_year: "s.admission_year",
    };

    const sortBy = allowedSortColumns[req.query.sortBy] || "s.id";

    const sortOrder =
      String(req.query.order || "").toUpperCase() === "DESC" ? "DESC" : "ASC";

    let sql = `
            SELECT
                s.id,
                s.first_name,
                s.last_name,
                s.email,
                s.phone,
                DATE_FORMAT(s.date_of_birth, '%Y-%m-%d') AS date_of_birth,
                s.gender,
                s.department_id,
                d.name AS department,
                s.admission_year,
                s.address,
                s.created_at,
                s.updated_at
            FROM students s
            INNER JOIN departments d
                ON s.department_id = d.id
        `;

    const params = [];

    if (search) {
      sql += `
                WHERE
                    s.first_name LIKE ?
                    OR s.last_name LIKE ?
                    OR s.email LIKE ?
                    OR s.phone LIKE ?
                    OR d.name LIKE ?
                    OR CAST(s.admission_year AS CHAR) LIKE ?
            `;

      const keyword = `%${search}%`;

      params.push(keyword, keyword, keyword, keyword, keyword, keyword);
    }

    sql += `
            ORDER BY ${sortBy} ${sortOrder}
        `;

    const [rows] = await pool.execute(sql, params);

    res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch students.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| GET Single Student
|--------------------------------------------------------------------------
*/

app.get("/api/students/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const [rows] = await pool.execute(
      `
            SELECT
                s.id,
                s.first_name,
                s.last_name,
                s.email,
                s.phone,
                DATE_FORMAT(s.date_of_birth, '%Y-%m-%d') AS date_of_birth,
                s.gender,
                s.department_id,
                d.name AS department,
                s.admission_year,
                s.address
            FROM students s
            INNER JOIN departments d
                ON s.department_id = d.id
            WHERE s.id = ?
            `,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch student.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| CREATE Student
|--------------------------------------------------------------------------
*/

app.post("/api/students", async (req, res) => {
  try {
    const validation = validateStudent(req.body);

    if (validation.errors.length > 0) {
      return res.status(400).json({
        success: false,
        errors: validation.errors,
      });
    }

    const data = validation.data;

    const exists = await departmentExists(data.department_id);

    if (!exists) {
      return res.status(400).json({
        success: false,
        message: "Selected department does not exist.",
      });
    }

    const [result] = await pool.execute(
      `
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
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
      [
        data.first_name,
        data.last_name,
        data.email,
        data.phone,
        data.date_of_birth,
        data.gender,
        data.department_id,
        data.admission_year,
        data.address,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Student created successfully.",
      studentId: result.insertId,
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email address already exists.",
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        success: false,
        message: "Invalid department.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to create student.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| UPDATE Student
|--------------------------------------------------------------------------
*/

app.put("/api/students/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const validation = validateStudent(req.body);

    if (validation.errors.length > 0) {
      return res.status(400).json({
        success: false,
        errors: validation.errors,
      });
    }

    const data = validation.data;

    const departmentExistsResult = await departmentExists(data.department_id);

    if (!departmentExistsResult) {
      return res.status(400).json({
        success: false,
        message: "Selected department does not exist.",
      });
    }

    const [result] = await pool.execute(
      `
            UPDATE students
            SET
                first_name = ?,
                last_name = ?,
                email = ?,
                phone = ?,
                date_of_birth = ?,
                gender = ?,
                department_id = ?,
                admission_year = ?,
                address = ?
            WHERE id = ?
            `,
      [
        data.first_name,
        data.last_name,
        data.email,
        data.phone,
        data.date_of_birth,
        data.gender,
        data.department_id,
        data.admission_year,
        data.address,
        id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    res.json({
      success: true,
      message: "Student updated successfully.",
    });
  } catch (error) {
    console.error(error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email address already exists.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update student.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| DELETE Student
|--------------------------------------------------------------------------
*/

app.delete("/api/students/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    const [result] = await pool.execute("DELETE FROM students WHERE id = ?", [
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    res.json({
      success: true,
      message: "Student deleted successfully.",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Unable to delete student.",
    });
  }
});

/*
|--------------------------------------------------------------------------
| Global Error Handler
|--------------------------------------------------------------------------
*/

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

/*
|--------------------------------------------------------------------------
| Start Server
|--------------------------------------------------------------------------
*/

async function startServer() {
  try {
    const connection = await pool.getConnection();

    console.log("MySQL database connected successfully.");

    connection.release();

    app.listen(PORT, () => {
      console.log(
        `Student Management System running at http://localhost:${PORT}`,
      );
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);

    process.exit(1);
  }
}

startServer();
