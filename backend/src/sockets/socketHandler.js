import mongoose from "mongoose";
import Map from "../models/wsUserMap.js";
import WorkspaceMessage from "../models/WorkspaceMessage.js";

const socketHandler = (io) =>{
    io.on("connection", (socket) => {
        const userId = socket.data.user.userId;
        socket.join(`user${userId}`)
        console.log("A user connected with id" + socket.id);

        socket.on("send_message", (data) => {
            console.log("Recieved message:", data);
            socket.emit("recieve message", {
                response: "Message recieved", data
            })
        })

        socket.on("join_workspace", async (data, acknowledge) => {
            const workspaceId = data?.workspaceId;
            if (!mongoose.isValidObjectId(workspaceId)) {
                if (typeof acknowledge === "function") acknowledge({ error: "A valid workspace ID is required." });
                return;
            }

            try {
                const membership = await Map.findOne({ userId, workspaceId });
                if (!membership) {
                    if (typeof acknowledge === "function") acknowledge({ error: "You are not a member of this workspace." });
                    return;
                }

                await socket.join(`workspace${workspaceId}`);
                if (typeof acknowledge === "function") acknowledge({ success: true });
            } catch (error) {
                console.error("Failed to join workspace chat:", error);
                if (typeof acknowledge === "function") acknowledge({ error: "Unable to join workspace chat." });
            }
        });

        socket.on("leave_workspace", async (data) => {
            if (mongoose.isValidObjectId(data?.workspaceId)) {
                await socket.leave(`workspace${data.workspaceId}`);
            }
        });

        socket.on("send_workspace_message", async (data, acknowledge) => {
            const workspaceId = data?.workspaceId;
            const message = typeof data?.message === "string" ? data.message.trim() : "";
            if (!mongoose.isValidObjectId(workspaceId) || !message || message.length > 2000) {
                if (typeof acknowledge === "function") acknowledge({ error: "A valid workspace and message (up to 2000 characters) are required." });
                return;
            }

            try {
                const membership = await Map.findOne({ userId, workspaceId });
                if (!membership) {
                    if (typeof acknowledge === "function") acknowledge({ error: "You are not a member of this workspace." });
                    return;
                }

                const savedMessage = await WorkspaceMessage.create({ workspaceId, senderId: userId, message });
                await savedMessage.populate("senderId", "name");
                const messageData = savedMessage.toObject();
                io.to(`workspace${workspaceId}`).emit("workspace_message", messageData);
                if (typeof acknowledge === "function") acknowledge({ success: true });
            } catch (error) {
                console.error("Failed to send workspace message:", error);
                if (typeof acknowledge === "function") acknowledge({ error: "Unable to send message." });
            }
        });

        socket.on("disconnect", () => {
            console.log("User disconnected")
        })
    })
}
export default socketHandler;