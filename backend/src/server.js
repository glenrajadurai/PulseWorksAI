import express from "express"
import taskRouter from "../routes/tasks.js"
import authRouter from "../routes/auth.js"
import cors from "cors"
import mongoose from "mongoose";
import { v2 as cloudinary } from 'cloudinary';
import requireAuth from "./middlewares/auth.js";
import aiRouter from "../routes/ai.js"
import aiRateLimiter from "./middlewares/rateLimit.js"
import workSpace from "../routes/workSpace.js"
import http from "http"
// import { Server } from "http";
import {Server} from "socket.io" 
import socketAuth from "./sockets/socketAuth.js";
import socketHandler from "./sockets/socketHandler.js";
import workspaceHandler from "./sockets/workspaceHandler.js";
import logger from "./config/logger.js";
import morgan from "morgan"
// import { stream } from "winston";
// import { write } from "fs";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
});

const app = express();
const server = http.createServer(app)
const io = new Server(server, { cors: { origin: true } });
socketHandler(io);

io.use(socketAuth);
const workspaceSocketHandler = workspaceHandler(io);
app.set("workspaceHandler", workspaceSocketHandler);

app.use(
    morgan("combined",{
        stream:{
            write:(message)=>{
                logger.http(message.trim());
            }
        }
    })
)

// io.on("connection", (socket) => {
//     console.log("socket running" + socket.id);

//     socket.on("send_message", (data) => {
//         console.log("Recieved message:", data);
//         socket.broadcast.emit("recieve message", {
//             response: "Message recieved", data
//         })
//     })

//     socket.on("join_room", (roomId) => {
//         if (roomId) {
//             socket.join()
//         }
//     })

//     socket.on("disconnect", () => {
//         console.log("User disconnected")
//     })
// })

app.use(express.json());
app.use(cors())
// app.set("etag", false);
//middleware
app.use((req, res, next) => {
    logger.info("HTTP request received", { method: req.method, path: req.path });
    next();
});

app.get("/api/health", (req, res) => {
    res.json({
        application: "Pulse",
        status: "running"
    });
});

app.use("/api/tasks", requireAuth, taskRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", requireAuth, aiRateLimiter, aiRouter);
app.use("/api/workspace", requireAuth, workSpace)


const PORT = process.env.PORT || 3000;

let shuttingDown = false;
const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Shutdown requested", { signal });
    io.close(async (error) => {
        if (error) {
            logger.error("Could not close the HTTP server", { message: error.message, stack: error.stack });
            process.exitCode = 1;
        }
        try {
            await mongoose.disconnect();
            logger.info("Application shutdown complete");
        } catch (error) {
            logger.error("Application shutdown failed", { message: error.message, stack: error.stack });
            process.exitCode = 1;
        }
    });
};

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);

mongoose.connect(process.env.MONGO_URI).then(() => {
    logger.info("MongoDB connected");
    server.listen(PORT, "0.0.0.0", () => {
        logger.info("API listening", { port: PORT });
    });
}).catch((error) => {
    logger.error("Could not start the application", { message: error.message, stack: error.stack });
    process.exit(1);
});


app.get("/", (req, res) => {
    // Task.find({user.js})
    // res.json({
    //     // text: "hello"
    // });
});
export default io