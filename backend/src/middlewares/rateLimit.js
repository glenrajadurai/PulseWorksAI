import { rateLimit } from 'express-rate-limit'
const aiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each authenticated user to 5 requests per window

    keyGenerator: (req) => {
        return req.user.userId;
    },
    handler: (req, res) => {
        res.status(429).json({ message: "too many requests;try later" })
    }
    // message: "Too many requests from this IP, please try again after 15 minutes"
})

export default aiRateLimiter
