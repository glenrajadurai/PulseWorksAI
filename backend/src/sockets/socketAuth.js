import { verifyToken } from "../config/jwt.js";

const socketAuth = (socket,next)=>{
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token) {
        return next(new Error("Not authenticated"));
    }
    try {
        socket.data.user = verifyToken(token);
        next();
    } catch {
        next(new Error("Invalid or expired token"));
    }
};
export default socketAuth;