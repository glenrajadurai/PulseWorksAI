import { Outlet } from "react-router";
import Navbar from "./Navbar";

const HomeLayout=()=>{
    return(
        <>
        <Navbar></Navbar>
        <Outlet></Outlet>
        </>
    )
}
export default HomeLayout