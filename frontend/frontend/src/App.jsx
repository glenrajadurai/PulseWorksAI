import { useState, useEffect } from "react";

const API_URL = "mongodb://localhost:27017/pulseworks-ai-sece";

const App = () => {
  const [tasks, setTasks] = useState([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    status: "To do",
    owner: ""
  });
  const [editingId, setEditingId] = useState(null);

  // 1. READ: Fetch all tasks
  const fetchTasks = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  // 2. CREATE or UPDATE on Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (editingId) {
      // UPDATE (PUT)
      try {
        await fetch(`${API_URL}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData)
        });
        setEditingId(null);
        resetForm();
        fetchTasks();
      } catch (error) {
        console.error("Error updating task:", error);
      }
    } else {
      // CREATE (POST)
      try {
        await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData)
        });
        resetForm();
        fetchTasks();
      } catch (error) {
        console.error("Error creating task:", error);
      }
    }
  };

  // 3. EDIT: populate form with selected task details
  const handleEdit = (task) => {
    setEditingId(task.id);
    setFormData({
      title: task.title,
      description: task.description || "",
      status: task.status || "To do",
      owner: task.owner || ""
    });
  };

  // 4. DELETE
  const handleDelete = async (id) => {
    try {
      await fetch(`${API_URL}`, {
        method: "DELETE"
      });
      fetchTasks();
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      status: "To do",
      owner: ""
    });
    setEditingId(null);
  };

  return (
    <div className="p-20" style={{ padding: "20px", maxWidth: "600px", margin: "0 auto", fontFamily: "sans-serif" }}>
      <h2 className="text-2xl flex justify-center">Task Management</h2>

      {/* FORM TO SUBMIT DETAILS */}
      <form onSubmit={handleSubmit} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "15px" }}>
        <h3>{editingId ? "Edit Task" : "Add New Task"}</h3>

        <div style={{ marginBottom: "10px" }}>
          <label>Title: </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
            className="border rounded-sm"
          />
        </div>

        <div style={{ marginBottom: "10px" }}>
          <label>Description: </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
            className="border rounded-sm"
          />
        </div>

        <div style={{ marginBottom: "10px" }}>
          <label>Status: </label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
            className="border rounded-sm"
          >
            <option value="To do">To do</option>
            <option value="In progress">In progress</option>
            <option value="Done">Done</option>
          </select>
        </div>

        <div style={{ marginBottom: "10px" }}>
          <label>Owner: </label>
          <input
            type="text"
            name="owner"
            value={formData.owner}
            onChange={handleChange}
            required
            style={{ width: "100%", padding: "6px", boxSizing: "border-box" }}
            className="border rounded-sm"
          />
        </div>

        <button type="submit" style={{ marginRight: "10px", padding: "6px 12px" }} className="bg-green-700 border-rounded">
          {editingId ? "Update Task" : "Add Task"}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm} style={{ padding: "6px 12px" }}>
            Cancel
          </button>
        )}
      </form>

      {/* TASK LIST (READ, EDIT, DELETE) */}
      <h3>Task List</h3>
      {tasks.length === 0 ? (
        <p>No tasks found.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {tasks.map((task) => (
            <li
              key={task.id}
              style={{
                border: "1px solid #ddd",
                marginBottom: "10px",
                padding: "10px",
                borderRadius: "4px"
              }}
            >
              <div>ID: {task.id}</div>
              <div>Title: {task.title}</div>
              <div>Description: {task.description || "—"}</div>
              <div>Status: {task.status}</div>
              <div>Owner: {task.owner}</div>

              <div style={{ marginTop: "10px" }}>
                <button className="bg-blue-500 rounded-sm"
                  onClick={() => handleEdit(task)}
                  style={{ marginRight: "10px", padding: "4px 8px" }}
                >
                  Edit
                </button>
                <button className="bg-red-500 rounded-sm"
                  onClick={() => handleDelete(task.id)}
                  style={{ padding: "4px 8px" }}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default App;
