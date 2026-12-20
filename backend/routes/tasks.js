import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import Task from "../src/models/Task.js";
import WorkspaceUser from "../src/models/wsUserMap.js";
import requireAuth from "../src/middlewares/auth.js";

const router = Router()
const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        if (!file.mimetype.startsWith("image/")) {
            callback(new Error("Only image files are allowed."));
            return;
        }
        callback(null, true);
    }
});

const handleImageUpload = (req, res, next) => {
    imageUpload.single("image")(req, res, (error) => {
        if (!error) return next();
        if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
            return res.status(413).json({ message: "Image must be 5 MB or smaller." });
        }
        return res.status(400).json({ message: error.message });
    });
};

const uploadImageToCloudinary = (file) => {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
        throw new Error("Cloudinary credentials are not configured.");
    }

    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            { folder: "pulseworks/tasks", resource_type: "image" },
            (error, result) => {
                if (error) return reject(error);
                if (!result) return reject(new Error("Cloudinary returned no upload result."));
                resolve({ imageUrl: result.secure_url, imagePublicId: result.public_id });
            }
        );
        uploadStream.end(file.buffer);
    });
};

let tasks = [{
    id: 1,
    title: "study JS",
    status: "Done",
    description: "",
    owner: "Alex"
}, {
    id: 2,
    title: "create frontend modules",
    status: "Done",
    description: "",
    owner: "Alex"
}]

let nextId = 3

// /api/tasks/
router.get("/", async (req, res) => {
    try {
        const workspaceIds = await WorkspaceUser.distinct("workspaceId", { userId: req.user.userId });
        const filter = workspaceIds.length
            ? {
                $or: [
                    { userId: req.user.userId },
                    { workspaceId: { $in: workspaceIds }, taskVisibility: "Public" }
                ]
            }
            : { userId: req.user.userId };
        return res.json(await Task.find(filter));
    } catch (error) {
        console.error("Failed to load tasks:", error);
        return res.status(500).json({ message: "Failed to load tasks." });
    }
});

router.get("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "A valid task ID is required." });
    }
    try {
        const workspaceIds = await WorkspaceUser.distinct("workspaceId", { userId: req.user.userId });
        const task = await Task.findOne({
            _id: req.params.id,
            $or: [
                { userId: req.user.userId },
                { workspaceId: { $in: workspaceIds }, taskVisibility: "Public" }
            ]
        });
        if (!task) {
            return res.status(404).json({ message: "Task not found." });
        }
        return res.json(task);
    } catch (error) {
        console.error("Failed to load task:", error);
        return res.status(500).json({ message: "Failed to load task." });
    }
});

router.post("/", requireAuth, handleImageUpload, async (req, res) => {
    const { title, description = '', status = 'To do', owner } = req.body ?? {};
    if (typeof title !== "string" || !title.trim() || typeof owner !== "string" || !owner.trim()) {
        return res.status(400).json({ message: "Title and owner are required." });
    }
    if (typeof description !== "string") {
        return res.status(400).json({ message: "Description must be a string." });
    }

    let uploadedImage;
    if (req.file) {
        try {
            uploadedImage = await uploadImageToCloudinary(req.file);
        } catch (error) {
            console.error("Cloudinary image upload failed:", error);
            return res.status(502).json({ message: "Image upload failed. Check the Cloudinary configuration and try again." });
        }
    }

    try {
        const task = await Task.create({
            title: title.trim(),
            description,
            status,
            owner: owner.trim(),
            userId: req.user.userId,
            ...uploadedImage
        });
        return res.status(201).json(task);
    } catch (error) {
        if (uploadedImage?.imagePublicId) {
            try {
                await cloudinary.uploader.destroy(uploadedImage.imagePublicId);
            } catch (cleanupError) {
                console.error("Failed to remove the unlinked Cloudinary image:", cleanupError);
            }
        }
        console.error("Failed to create task:", error);
        return res.status(500).json({ message: "Failed to create task." });
    }
    // tasks=[...tasks,{
    //     id:nextId++,
    //     title:title,
    //     description:description,
    //     status:status,
    //     owner:owner
    // }]
})

router.post("/wsTask", async (req, res) => {
    const { title, description = "", status = "To do", owner, workSpaceId } = req.body ?? {};
    if (!mongoose.isValidObjectId(workSpaceId)
        || typeof title !== "string" || !title.trim()
        || typeof owner !== "string" || !owner.trim()
        || typeof description !== "string") {
        return res.status(400).json({ message: "Valid workspace, title, owner and description are required." });
    }

    try {
        const membership = await WorkspaceUser.findOne({
            userId: req.user.userId,
            workspaceId: workSpaceId
        });
        if (!membership) {
            return res.status(403).json({ message: "You are not a member of this workspace." });
        }

        const task = await Task.create({
            title: title.trim(),
            description,
            status,
            owner: owner.trim(),
            userId: req.user.userId,
            workspaceId: workSpaceId,
            taskVisibility: "Public"
        });
        req.app.get("workspaceHandler")?.broadCastEvent(workSpaceId, "new task", task);
        return res.status(201).json(task);
    } catch (error) {
        console.error("Failed to create workspace task:", error);
        return res.status(500).json({ message: "Failed to create workspace task." });
    }
})

router.put("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "A valid task ID is required." });
    }

    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const updates = {};
    for (const field of ["title", "description", "status", "owner"]) {
        if (Object.prototype.hasOwnProperty.call(body, field)) {
            updates[field] = body[field];
        }
    }
    if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "At least one editable task field is required." });
    }
    if (("title" in updates && (typeof updates.title !== "string" || !updates.title.trim()))
        || ("owner" in updates && (typeof updates.owner !== "string" || !updates.owner.trim()))
        || ("description" in updates && typeof updates.description !== "string")) {
        return res.status(400).json({ message: "Task fields have invalid values." });
    }
    if (typeof updates.title === "string") updates.title = updates.title.trim();
    if (typeof updates.owner === "string") updates.owner = updates.owner.trim();

    try {
        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.userId },
            { $set: updates },
            { new: true, runValidators: true }
        );
        if (!task) {
            return res.status(404).json({ message: "Task not found." });
        }
        return res.json({ message: "Task updated successfully.", task });
    } catch (error) {
        console.error("Failed to update task:", error);
        return res.status(400).json({ message: "Failed to update task." });
    }
});

router.delete("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "A valid task ID is required." });
    }
    try {
        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.userId
        });
        if (!task) {
            return res.status(404).json({ message: "Task not found." });
        }
        return res.json({ message: "Task deleted successfully." });
    } catch (error) {
        console.error("Failed to delete task:", error);
        return res.status(500).json({ message: "Failed to delete task." });
    }
});

// router.put("/:id",(req,res)=>{
//     const {title,description,status,owner}=req.body
// })

export default router;