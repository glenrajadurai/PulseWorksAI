import Map from "../models/wsUserMap.js";
const workspaceHandler = (io) => {
    const joinRoom = async (userId, workspaceId) => {
        const membership = await Map.findOne({ userId, workspaceId });
        if (!membership) {
            throw new Error("User is not mapped to workspace.");
        }
        await io.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`);
    }

    const leaveRoom = async (userId, workspaceId) => {
        const membership = await Map.findOne({ userId, workspaceId });
        if (membership) {
            throw new Error("Remove the user's workspace membership before leaving its room.");
        }
        await io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`);
    }

    const broadCastEvent = (workspaceId, eventType, metaData) => {
        io.to(`workspace${workspaceId}`).emit(eventType, metaData);
    }

    return {
        joinRoom,
        leaveRoom,
        broadCastEvent
    }
}
export default workspaceHandler;