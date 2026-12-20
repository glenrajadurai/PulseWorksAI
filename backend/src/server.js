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
import { validateJwtSecret } from "./config/jwt.js";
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
validateJwtSecret();
const server = http.createServer(app)
const frontendOrigins = [
    "http://localhost:5173",
    "http://0.0.0.0:5173",
    process.env.CLIENT_URL,
    process.env.FRONTEND_URL
].filter(Boolean).map((origin) => new URL(origin).origin);
const corsOptions = { origin: frontendOrigins, credentials: true };
const io = new Server(server, { cors: corsOptions });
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
app.use(cors(corsOptions))
// app.set("etag", false);
//middleware
app.use((req, res, next) => {
    logger.info("HTTP request received", { method: req.method, path: req.path });
    next();
});

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

app.get("/api/health", (_req, res) => {
    const databaseConnected = mongoose.connection.readyState === 1;
    res.status(databaseConnected ? 200 : 503).json({
        application: "Pulse",
        status: databaseConnected ? "running" : "starting"
    });
});

app.use("/api/tasks", requireAuth, taskRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", requireAuth, aiRateLimiter, aiRouter);
app.use("/api/workspace", requireAuth, workSpace)


const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";

let shuttingDown = false;
const closeServer = () => new Promise((resolve) => {
    if (!server.listening) {
        resolve();
        return;
    }

    io.close((error) => {
        if (error) {
            logger.error("Could not close the HTTP server", { message: error.message, stack: error.stack });
            process.exitCode = 1;
        }
        resolve();
    });
});

const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("Shutdown requested", { signal });
    await closeServer();
    try {
        await mongoose.disconnect();
        logger.info("Application shutdown complete");
    } catch (error) {
        logger.error("Application shutdown failed", { message: error.message, stack: error.stack });
        process.exitCode = 1;
    }
};

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);

server.on("error", (error) => {
    logger.error("HTTP server failed", { message: error.message, stack: error.stack });
    process.exitCode = 1;
    shutdown("HTTP server failure");
});

server.listen(PORT, HOST, () => {
    logger.info("API listening", { host: HOST, port: PORT });

    const mongoUri = process.env.MONGO_URI?.trim();
    if (!mongoUri) {
        logger.error("Could not connect to MongoDB: MONGO_URI is required");
        process.exitCode = 1;
        shutdown("missing MONGO_URI");
        return;
    }

    mongoose.connect(mongoUri)
        .then(async () => {
            if (shuttingDown) {
                await mongoose.disconnect();
                return;
            }
            logger.info("MongoDB connected");
        })
        .catch(async (error) => {
            logger.error("Could not connect to MongoDB", { message: error.message, stack: error.stack });
            process.exitCode = 1;
            await shutdown("MongoDB connection failure");
        });
});


app.get("/", (req, res) => {
    // Task.find({user.js})
    // res.json({
    //     // text: "hello"
    // });
});
export default io