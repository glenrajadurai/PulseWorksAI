import { Router } from "express";
import mongoose from "mongoose";
import WorkSpace from "../src/models/Workspace.js";
import Map from "../src/models/wsUserMap.js";
import User from "../src/models/User.js";
import WorkspaceMessage from "../src/models/WorkspaceMessage.js";

const router = Router();

router.get("/", async (req, res) => {
    try {
        const memberships = await Map.find({ userId: req.user.userId })
            .populate({ path: "workspaceId", select: "name createdAt" })
            .lean();
        const workspaces = memberships
            .filter((membership) => membership.workspaceId)
            .map((membership) => ({
                id: membership.workspaceId._id,
                name: membership.workspaceId.name,
                createdAt: membership.workspaceId.createdAt,
                role: membership.role
            }));
        return res.json(workspaces);
    } catch (error) {
        console.error("Failed to load workspaces:", error);
        return res.status(500).json({ message: "Failed to load workspaces." });
    }
});

router.post("/add", async (req, res) => {
    const content = req.body?.content;
    const workspaceName = content?.name;
    const userId = req.user.userId;
    if (!workspaceName) {
        return res.status(400).json({ message: "Workspace name is required." });
    }

    let result;
    try {
        result = await WorkSpace.create({ name: workspaceName, userId });
        const MapResult = await Map.create({
            userId,
            workspaceId: result._id,
            role: "Owner"
        });
        return res.status(201).json({ message: "Workspace created successfully.", result, MapResult });
    } catch (error) {
        if (result) {
            try {
                await WorkSpace.deleteOne({ _id: result._id });
            } catch (cleanupError) {
                console.error("Failed to remove workspace after membership creation failed:", cleanupError);
            }
        }
        console.error("Failed to create workspace:", error);
        return res.status(500).json({ message: "Failed to create workspace." });
    }
});

router.post("/addUser/:workspaceId", async (req, res) => {
    const { workspaceId } = req.params;
    const content = req.body?.content ?? req.body;
    const email = content?.email?.trim();
    if (!mongoose.isValidObjectId(workspaceId) || !email) {
        return res.status(400).json({ message: "A valid workspace ID and email are required." });
    }

    try {
        const workSpace = await WorkSpace.findById(workspaceId);
        if (!workSpace) {
            return res.status(404).json({ message: "Workspace not found." });
        }

        const userId = req.user.userId;
        const ownerMembership = await Map.findOne({
            userId,
            workspaceId,
            role: "Owner"
        });
        if (!ownerMembership) {
            return res.status(403).json({ message: "Only workspace owners can add members." });
        }

        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        const MapResult = await Map.create({
            userId: user._id,
            workspaceId,
            role: "Member"
        });
        return res.status(201).json({ message: "User added to workspace.", MapResult });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "User is already a workspace member." });
        }
        console.error("Failed to add workspace member:", error);
        return res.status(500).json({ message: "Failed to add user to workspace." });
    }
});

router.get("/:workspaceId/messages", async (req, res) => {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "A valid workspace ID is required." });
    }

    try {
        const membership = await Map.findOne({ userId: req.user.userId, workspaceId });
        if (!membership) {
            return res.status(403).json({ message: "You are not a member of this workspace." });
        }

        const messages = await WorkspaceMessage.find({ workspaceId })
            .sort({ createdAt: -1 })
            .limit(100)
            .populate("senderId", "name")
            .lean();
        return res.json({ messages: messages.reverse() });
    } catch (error) {
        console.error("Failed to load workspace messages:", error);
        return res.status(500).json({ message: "Failed to load workspace messages." });
    }
});

export default router;