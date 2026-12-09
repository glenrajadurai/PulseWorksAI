import { Router } from "express";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import Task from "../src/models/Task.js";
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
router.get("/", (req, res) => {
    Task.find().then((result) => {
        res.json(result)
    }).catch((err) => {
        res.status(400).json(err)
    })
});

// /api/task/:id
router.get("/:id", (req, res) => {

    Task.findById(req.params.id).then((task) => {
        if (!task) return res.status(404).json({ message: "Task not found" })
        res.json(task)
    }).catch((err) => res.status(400).json({ error: err.message }))

    // const task=tasks.find((el)=>el.id === Number(req.params.id))
    // if (!task)
    //     res.status(404).json({message:"Task not found"})

    // res.json(task);
});

router.post("/", requireAuth, handleImageUpload, async (req, res) => {
    const { title, description = '', status = 'To do', owner } = req.body
    if (!title?.trim() || !owner?.trim()) {
        return res.status(400).json({ message: "Title and owner are required." });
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

router.post("/wsTask", (req, res) => {
    const { title, description = "", status = 'To do', owner, workSpaceId } = req.body
    Task.insertOne({
        title: title,
        description: description,
        status: status,
        owner: owner,
        userId: req.user.userId,
        workspaceId: workSpaceId,
        taskVisibility: "Public"
    }).then((result)=>{
        const workspaceHandler=req.app.get("workspaceHandler");
        workspaceHandler.broadCastEvent(workSpaceId,"new task",result);
        res.status(201).json(result)
    }).catch((err)=>{
        console.log(err)
        res.status(400).json({error:err})
    })
})

router.put("/:id", (req, res) => {
    Task.findByIdAndUpdate(
        req.params.id,
        { $set: req.body },
        {
            returnDocument: "after",
            runValidators: true
        }
    ).then((result) => {
        if (!result) {
            res.status(404).json({ message: "Task not found" })
        }
        res.json({ message: "Updated successfully", })
    }).catch((err) => {
        res.status(400).json({ error: err })
    })
    // const { title, description = "", status = "todo", owner } = req.body;
    // const id = Number(req.params.id);
    // const existingIndex = tasks.findIndex((el) => el.id === id);

    // if (existingIndex === -1) {
    //     return res.status(404).json({ message: "Task not found" });
    // }

    // tasks[existingIndex] = {
    //     ...tasks[existingIndex],
    //     ...(title !== undefined && { title }),
    //     ...(description !== undefined && { description }),
    //     ...(status !== undefined && { status }),
    //     ...(owner !== undefined && { owner })
    // };

    // res.json({
    //     message: "Task update",
    //     updatedTask: tasks[existingIndex]
    // });
});

router.delete("/:id", (req, res) => {
    Task.findByIdAndDelete(req.params.id).then((result) => {
        if (!result) {
            res.status(404).json({ message: "task not found" })
        }
        res.json({ message: "Deleted successfully" })
    }).catch((err) => {
        res.status(400).json({ error: err })
    })
    // const id = Number(req.params.id);
    // const taskIndex = tasks.findIndex((el) => el.id === id);

    // if (taskIndex === -1) {
    //     return res.status(404).json({ message: "Delete cannot be performed. Task not found" });
    // }

    // tasks = tasks.filter((el) => el.id !== id);
    // res.json({
    //     message: "Successfully deleted",
    //     tasks: tasks
    // });
});

// router.put("/:id",(req,res)=>{
//     const {title,description,status,owner}=req.body
// })

export default router;