import { useLocation, useNavigate } from "react-router"
import axios from "axios";
const NAVY = "#142D4E"

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const handleSubmit = async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      const res = await axios.post("http://localhost:3000/api/auth/login", data);
      localStorage.setItem("token", res.data.token);
      navigate(location.state?.from?.pathname || "/task", { replace: true });
    } catch (error) {
      console.error("Login failed:", error);
    }//localstorage
  };
  return (<>
    <div className="min-h-screen bg-white">
      <main className="flex min-h-screen items-center justify-center p-4">
        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-[400px] flex-col rounded-lg border border-[#9AAAC0] p-8"
        >
          <h1 className="mb-8 text-center text-xl font-bold" style={{ color: NAVY }}>
            PulseWorks AI
          </h1>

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
            Log in
          </button>
        </form>

      </main>
    </div></>
  )
}

export default Login
