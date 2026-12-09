import { useState } from "react";
import { useNavigate } from "react-router";
import api from "./api";

const AddWorkspace = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    try {
      await api.post("/api/workspace/add", { name });
      navigate("/");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Failed to create workspace.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-[400px] flex-col rounded-lg border border-[#9AAAC0] p-8"
      >
        <h1 className="mb-6 text-center text-xl font-bold">Create a workspace</h1>
        <label className="mb-1 text-sm" htmlFor="workspace-name">Workspace name</label>
        <input
          id="workspace-name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          className="mb-5 h-10 w-full rounded-md border border-[#9AAAC0] px-3"
        />
        {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          className="h-10 w-full rounded-md bg-[#142D4E] text-sm font-bold text-white"
        >
          Create workspace
        </button>
      </form>
    </main>
  );
};

export default AddWorkspace;
