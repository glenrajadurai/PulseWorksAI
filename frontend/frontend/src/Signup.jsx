import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router";
const NAVY = "#142D4E";

const Signup = () => {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await axios.post("http://localhost:3000/api/auth/signup", data);
      alert("Signup successful, redirecting you to login page");
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong during signup.");
    }
  };
  return (<>
    <div className="min-h-screen bg-white">
      <main className="flex min-h-screen items-center justify-center p-4">
        <form
          onSubmit={onSubmit}
          className="flex w-full max-w-[400px] flex-col rounded-lg border border-[#9AAAC0] p-8"
        >
          <h1 className="mb-8 text-center text-xl font-bold" style={{ color: NAVY }}>
            PulseWorks AI
          </h1>

          <label className="mb-1 text-sm" htmlFor="email">Name</label>
          <input
            id="name"
            name="name"
            type="name"
            autoComplete="name"
            placeholder="name"
            className="mb-5 h-10 w-full rounded-md border border-[#9AAAC0] px-3"
          />

          <label className="mb-1 text-sm" htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@college.edu"
            className="mb-5 h-10 w-full rounded-md border border-[#9AAAC0] px-3"
          />

          <label className="mb-1 text-sm" htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder=""
            className="h-10 w-full rounded-md border border-[#9AAAC0] px-3"
          />

          <button
            type="submit"
            className="mt-5 h-10 w-full rounded-md text-sm font-bold text-white"
            style={{ backgroundColor: NAVY }}
          >
            Sign Up
          </button>

          <p className="mt-5 text-center text-xs">
            New here?{" "}
            <button
              type="button"
              className="underline"
              onClick={() => navigate("/add")}
            >
              Create a workspace
            </button>
          </p>
        </form>

      </main>
    </div>

  </>
  )
};

export default Signup
