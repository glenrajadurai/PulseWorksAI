import { Router } from "express"
import bcrypt from "bcrypt"
import User from "../src/models/User.js"
import { rateLimit } from "express-rate-limit"
import { signToken } from "../src/config/jwt.js"

const router = Router();
const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
});

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email
});

router.post("/signup", authRateLimit, async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
        return res.status(400).json({ message: "A name, valid email and password are required." });
    }
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ message: "Password must be 8–72 bytes long." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    try {
        const user = await User.create({ name, email, passwordHash });
        return res.status(201).json({ message: "Account created.", user: publicUser(user) });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }
        throw error;
    }
});

router.post("/login", authRateLimit, async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) {
        return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
        return res.status(401).json({ message: "Invalid email or password." });
    }
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
        return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken({ userId: user._id.toString() });
    return res.json({ token, user: publicUser(user) });
});

export default router
// const testFn=async()=>{
//     try{
//         const data=await p1
//         console.log(data)
//     }catch(err){
//         console.log("Error",err)
//     }
// }
// testFn()