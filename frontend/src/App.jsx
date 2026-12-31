import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = import.meta.env.VITE_API_URL;
const LOGIN_PHOTO_URL =
    "https://i.pinimg.com/564x/70/48/d8/7048d82f03cadb42672f3359fa4c63b6.jpg";

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );
    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [message, setMessage] = useState("");
    const [popup, setPopup] = useState({ open: false, title: "", text: "" });

    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editCourse, setEditCourse] = useState("");

    const showPopup = (title, text) => {
        setPopup({ open: true, title, text });
    };

    const closePopup = () => {
        setPopup({ open: false, title: "", text: "" });
    };

    // Fetch existing students on reload if a token is already stored
    useEffect(() => {
        if (token) {
            fetchStudents(token);
        }
    }, []);

    // Login and receive JWT token
    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/login`,
                { username, password }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setMessage("Login successful!");

            await fetchStudents(receivedToken);
        } catch (error) {
            setMessage(
                error.response?.data?.message || "Login failed"
            );
        }
    };

    // Fetch students using JWT token
    const fetchStudents = async (jwtToken = token) => {
        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students || []);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to fetch students"
            );
        }
    };

    // Add a student (with duplicate check + backend 409 handling)
    const addStudent = async (e) => {
        e.preventDefault();

        const normalizedName = name.trim().toLowerCase();
        const normalizedCourse = course.trim().toLowerCase();

        const alreadyExists = students.some(
            (s) =>
                s.name?.trim().toLowerCase() === normalizedName &&
                s.course?.trim().toLowerCase() === normalizedCourse
        );

        if (alreadyExists) {
            showPopup(
                "Duplicate Record",
                `Student "${name.trim()}" in "${course.trim()}" already exists.`
            );
            return;
        }

        try {
            await axios.post(
                `${API}/students`,
                { name: name.trim(), course: course.trim() },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setName("");
            setCourse("");
            setMessage("Student added successfully!");

            await fetchStudents();
        } catch (error) {
            const status = error.response?.status;
            const backendMsg = error.response?.data?.message || "";

            if (
                status === 409 ||
                backendMsg.toLowerCase().includes("already exist") ||
                backendMsg.toLowerCase().includes("duplicate")
            ) {
                showPopup(
                    "Duplicate Record",
                    backendMsg || "Student already exists."
                );
            } else {
                setMessage(backendMsg || "Unable to add student");
            }
        }
    };

    // Start editing a student row
    const startEdit = (student) => {
        setEditingId(student.id);
        setEditName(student.name);
        setEditCourse(student.course);
    };

    // Cancel editing
    const cancelEdit = () => {
        setEditingId(null);
        setEditName("");
        setEditCourse("");
    };

    // Save edited student
    const saveEdit = async (id) => {
        const trimmedName = editName.trim();
        const trimmedCourse = editCourse.trim();

        if (!trimmedName || !trimmedCourse) {
            setMessage("Name and course are required");
            return;
        }

        const duplicate = students.some(
            (s) =>
                s.id !== id &&
                s.name?.trim().toLowerCase() === trimmedName.toLowerCase() &&
                s.course?.trim().toLowerCase() === trimmedCourse.toLowerCase()
        );

        if (duplicate) {
            showPopup(
                "Duplicate Record",
                `Student "${trimmedName}" in "${trimmedCourse}" already exists.`
            );
            return;
        }

        try {
            await axios.put(
                `${API}/students/${id}`,
                { name: trimmedName, course: trimmedCourse },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            cancelEdit();
            setMessage("Student updated successfully!");
            await fetchStudents();
        } catch (error) {
            const status = error.response?.status;
            const backendMsg = error.response?.data?.message || "";

            if (
                status === 409 ||
                backendMsg.toLowerCase().includes("already exist") ||
                backendMsg.toLowerCase().includes("duplicate")
            ) {
                showPopup(
                    "Duplicate Record",
                    backendMsg || "Student already exists."
                );
            } else {
                setMessage(backendMsg || "Unable to update student");
            }
        }
    };

    // Delete a student
    const deleteStudent = async (id) => {
        try {
            await axios.delete(
                `${API}/students/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (editingId === id) {
                cancelEdit();
            }

            await fetchStudents();
            setMessage("Student deleted successfully!");
        } catch (error) {
            setMessage(
                error.response?.data?.message || "Delete failed"
            );
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        cancelEdit();
        setMessage("Logged out successfully");
    };

    return (
        <div className="container">
            <h1>Secure Student Management</h1>

            <p className="message">{message}</p>

            {popup.open && (
                <div className="modal-backdrop" onClick={closePopup}>
                    <div
                        className="modal-card"
                        role="dialog"
                        aria-modal="true"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3>{popup.title}</h3>
                        <p>{popup.text}</p>
                        <button type="button" onClick={closePopup}>
                            OK
                        </button>
                    </div>
                </div>
            )}

            {!token ? (
                <div className="login-layout">
                    <div className="login-photo">
                        <img
                            src={LOGIN_PHOTO_URL}
                            alt="Students studying together"
                        />
                    </div>

                    <form onSubmit={handleLogin} className="login">
                        <h2>User Login</h2>

                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />

                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />

                        <button type="submit">Login</button>
                    </form>
                </div>
            ) : (
                <div>
                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>Logout</button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    <form onSubmit={addStudent} className="add-form">
                        <h3>Add New Student</h3>

                        <input
                            placeholder="Student Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />

                        <input
                            placeholder="Course"
                            value={course}
                            onChange={(e) => setCourse(e.target.value)}
                            required
                        />

                        <button type="submit">Add Student</button>
                    </form>

                    <h3>Student List</h3>

                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map((student) => (
                                <tr key={student.id}>
                                    <td>{student.id}</td>
                                    <td>
                                        {editingId === student.id ? (
                                            <input
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                                required
                                            />
                                        ) : (
                                            student.name
                                        )}
                                    </td>
                                    <td>
                                        {editingId === student.id ? (
                                            <input
                                                value={editCourse}
                                                onChange={(e) => setEditCourse(e.target.value)}
                                                required
                                            />
                                        ) : (
                                            student.course
                                        )}
                                    </td>
                                    <td>
                                        {editingId === student.id ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => saveEdit(student.id)}
                                                >
                                                    Save
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={cancelEdit}
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => startEdit(student)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteStudent(student.id)}
                                                >
                                                    Delete
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default App;