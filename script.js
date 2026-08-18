const studentForm = document.getElementById("studentForm");

const studentId = document.getElementById("studentId");

const firstName = document.getElementById("first_name");

const lastName = document.getElementById("last_name");

const email = document.getElementById("email");

const phone = document.getElementById("phone");

const dateOfBirth = document.getElementById("date_of_birth");

const gender = document.getElementById("gender");

const department = document.getElementById("department_id");

const admissionYear =
    document.getElementById("admission_year");

const address = document.getElementById("address");

const message = document.getElementById("message");

const tableBody =
    document.getElementById("studentTableBody");

const searchInput =
    document.getElementById("searchInput");

const sortBy =
    document.getElementById("sortBy");

const sortOrder =
    document.getElementById("sortOrder");

const totalStudents =
    document.getElementById("totalStudents");

const totalDepartments =
    document.getElementById("totalDepartments");

const formTitle =
    document.getElementById("formTitle");

const submitText =
    document.getElementById("submitText");


/*
|--------------------------------------------------------------------------
| Load Departments
|--------------------------------------------------------------------------
*/

async function loadDepartments() {

    try {

        const response =
            await fetch("/api/departments");

        const result =
            await response.json();

        if (!result.success) {

            throw new Error(
                result.message || "Unable to load departments."
            );
        }

        department.innerHTML =
            `<option value="">Select Department</option>`;

        result.data.forEach(dep => {

            const option =
                document.createElement("option");

            option.value = dep.id;

            option.textContent = dep.name;

            department.appendChild(option);
        });

        totalDepartments.textContent =
            result.data.length;

    } catch (error) {

        showMessage(
            error.message,
            "error"
        );
    }
}


/*
|--------------------------------------------------------------------------
| Load Students
|--------------------------------------------------------------------------
*/

async function loadStudents() {

    try {

        const search =
            encodeURIComponent(
                searchInput.value.trim()
            );

        const sort =
            encodeURIComponent(
                sortBy.value
            );

        const order =
            encodeURIComponent(
                sortOrder.value
            );

        const response =
            await fetch(
                `/api/students?search=${search}&sortBy=${sort}&order=${order}`
            );

        const result =
            await response.json();

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load students."
            );
        }

        tableBody.innerHTML = "";

        totalStudents.textContent =
            result.count;

        if (result.data.length === 0) {

            tableBody.innerHTML = `
                <tr>
                    <td
                        colspan="8"
                        style="text-align:center;"
                    >
                        No students found.
                    </td>
                </tr>
            `;

            return;
        }

        result.data.forEach(student => {

            const row =
                document.createElement("tr");

            row.innerHTML = `
                <td>${escapeHTML(student.id)}</td>

                <td>
                    ${escapeHTML(student.first_name)}
                    ${escapeHTML(student.last_name)}
                </td>

                <td>
                    ${escapeHTML(student.email)}
                </td>

                <td>
                    ${escapeHTML(student.phone || "-")}
                </td>

                <td>
                    ${escapeHTML(student.gender)}
                </td>

                <td>
                    ${escapeHTML(student.department)}
                </td>

                <td>
                    ${escapeHTML(student.admission_year)}
                </td>

                <td>

                    <button
                        class="edit-btn"
                        onclick="editStudent(${student.id})"
                    >
                        Edit
                    </button>

                    <button
                        class="delete-btn"
                        onclick="deleteStudent(${student.id})"
                    >
                        Delete
                    </button>

                </td>
            `;

            tableBody.appendChild(row);
        });

    } catch (error) {

        showMessage(
            error.message,
            "error"
        );
    }
}


/*
|--------------------------------------------------------------------------
| Frontend Validation
|--------------------------------------------------------------------------
*/

function validateForm() {

    const first =
        firstName.value.trim();

    const last =
        lastName.value.trim();

    const mail =
        email.value.trim();

    const phoneValue =
        phone.value.trim();

    if (!/^[A-Za-z ]{2,50}$/.test(first)) {

        showMessage(
            "Enter a valid first name.",
            "error"
        );

        return false;
    }

    if (!/^[A-Za-z ]{2,50}$/.test(last)) {

        showMessage(
            "Enter a valid last name.",
            "error"
        );

        return false;
    }

    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)
    ) {

        showMessage(
            "Enter a valid email address.",
            "error"
        );

        return false;
    }

    if (
        phoneValue &&
        !/^[0-9]{10,15}$/.test(phoneValue)
    ) {

        showMessage(
            "Phone must contain 10 to 15 digits.",
            "error"
        );

        return false;
    }

    if (!department.value) {

        showMessage(
            "Please select a department.",
            "error"
        );

        return false;
    }

    return true;
}


/*
|--------------------------------------------------------------------------
| Add / Update Student
|--------------------------------------------------------------------------
*/

studentForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        clearMessage();

        if (!validateForm()) {
            return;
        }

        const data = {

            first_name:
                firstName.value.trim(),

            last_name:
                lastName.value.trim(),

            email:
                email.value.trim(),

            phone:
                phone.value.trim(),

            date_of_birth:
                dateOfBirth.value,

            gender:
                gender.value,

            department_id:
                Number(department.value),

            admission_year:
                Number(admissionYear.value),

            address:
                address.value.trim()
        };

        const id =
            studentId.value;

        const method =
            id ? "PUT" : "POST";

        const url =
            id
                ? `/api/students/${id}`
                : "/api/students";

        try {

            const response =
                await fetch(url, {

                    method,

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify(data)
                });

            const result =
                await response.json();

            if (!response.ok) {

                if (result.errors) {

                    throw new Error(
                        result.errors.join(" ")
                    );
                }

                throw new Error(
                    result.message ||
                    "Operation failed."
                );
            }

            showMessage(
                result.message,
                "success"
            );

            resetForm();

            await loadStudents();

        } catch (error) {

            showMessage(
                error.message,
                "error"
            );
        }
    }
);


/*
|--------------------------------------------------------------------------
| Edit Student
|--------------------------------------------------------------------------
*/

async function editStudent(id) {

    try {

        const response =
            await fetch(
                `/api/students/${id}`
            );

        const result =
            await response.json();

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load student."
            );
        }

        const student =
            result.data;

        studentId.value =
            student.id;

        firstName.value =
            student.first_name;

        lastName.value =
            student.last_name;

        email.value =
            student.email;

        phone.value =
            student.phone || "";

        dateOfBirth.value =
            student.date_of_birth;

        gender.value =
            student.gender;

        department.value =
            student.department_id;

        admissionYear.value =
            student.admission_year;

        address.value =
            student.address || "";

        formTitle.textContent =
            "Edit Student";

        submitText.textContent =
            "Update Student";

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (error) {

        showMessage(
            error.message,
            "error"
        );
    }
}


/*
|--------------------------------------------------------------------------
| Delete Student
|--------------------------------------------------------------------------
*/

async function deleteStudent(id) {

    const confirmed =
        confirm(
            "Are you sure you want to delete this student?"
        );

    if (!confirmed) {
        return;
    }

    try {

        const response =
            await fetch(
                `/api/students/${id}`,
                {
                    method: "DELETE"
                }
            );

        const result =
            await response.json();

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to delete student."
            );
        }

        showMessage(
            result.message,
            "success"
        );

        await loadStudents();

    } catch (error) {

        showMessage(
            error.message,
            "error"
        );
    }
}


/*
|--------------------------------------------------------------------------
| Reset Form
|--------------------------------------------------------------------------
*/

function resetForm() {

    studentForm.reset();

    studentId.value = "";

    formTitle.textContent =
        "Add Student";

    submitText.textContent =
        "Add Student";

    clearMessage();
}


/*
|--------------------------------------------------------------------------
| Message
|--------------------------------------------------------------------------
*/

function showMessage(text, type) {

    message.textContent = text;

    message.className =
        `message ${type}`;

    setTimeout(() => {

        clearMessage();

    }, 5000);
}

function clearMessage() {

    message.textContent = "";

    message.className =
        "message";
}


/*
|--------------------------------------------------------------------------
| Prevent XSS when displaying database values
|--------------------------------------------------------------------------
*/

function escapeHTML(value) {

    const div =
        document.createElement("div");

    div.textContent =
        String(value ?? "");

    return div.innerHTML;
}


/*
|--------------------------------------------------------------------------
| Search on Enter
|--------------------------------------------------------------------------
*/

searchInput.addEventListener(
    "keydown",
    event => {

        if (event.key === "Enter") {

            loadStudents();
        }
    }
);


/*
|--------------------------------------------------------------------------
| Initial Application Load
|--------------------------------------------------------------------------
*/

document.addEventListener(
    "DOMContentLoaded",
    async () => {

        await loadDepartments();

        await loadStudents();

    }
);
