//await should be always called in an async function
import { Router } from "express"
import bcrypt from "bcrypt"
import User from "../src/models/User.js"
import jwt from "jsonwebtoken"

const router = Router();

router.post("/signup", async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
        return res.status(400).json({ message: "Name,email and password are registered" });
    if (password.length < 8)
        return res.status(400).json({ message: "password must be atleast 8 characters" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({
        message: "Account created",
        user: user
    });
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password)
        return res.status(400).json({ message: "invalid email or password" });
    const user = await User.findOne({ email: email })
    if (!user)
        return res.status(401).json({ message: "Invalid email or password" });
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch)
        return res.status(401).json({ message: "invalid email or password" });
    const token = jwt.sign(
        { userId: user._id, role: user.role },
        'some-random-long-string',
        { expiresIn: "1d" }
    );
    res.json({ token, user });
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