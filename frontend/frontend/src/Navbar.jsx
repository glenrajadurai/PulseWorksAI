import { NavLink } from "react-router"

const Navbar = () =>{
    return (
        <div className="bg-gray text-blcak px-4 py-2 flex justify-center">
            PULSEWORKS
        <div className="flex gap-3">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/task">Tasks</NavLink>
        </div>
        </div>
    )
}
export default Navbar