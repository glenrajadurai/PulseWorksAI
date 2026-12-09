import jwt from "jsonwebtoken"

const socketAuth=(socket,next)=>{
    const token = socket.handshake.auth?.token;
    if (!token){
        return next(new Error("Not authenticated"));
    }
    try {
        socket.data.user = jwt.verify(token,'some-random-long-string');
        next();
    } catch (error) {
        next(new Error("Invalid or expired token"));
    }
};
export default socketAuth;