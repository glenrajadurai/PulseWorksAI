import { verifyToken } from "../config/jwt.js";

const requireAuth = (req, res, next) => {
    const header = req.headers.authorization;
    const match = typeof header === "string" ? header.match(/^Bearer ([^\s]+)$/i) : null;
    if (!match) {
        return res.status(401).json({ message: "Login required" });
    }
    try {
        req.user = verifyToken(match[1]);
        next();
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};
export default requireAuth;
