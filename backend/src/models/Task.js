import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    owner: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: false,
        trim: true
    },
    status: {
        type: String,
        enum: ["To do", "In progress", "Done"],
        default: "To do"
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    imageUrl: {
        type: String,
        trim: true
    },
    imagePublicId: {
        type: String,
        trim: true
    },
    taskVisibility: {
        type: String,
        required: true,
        default: "Private"
    },
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: false
    },
})

//(Model,schema,db collection name)
const Task = mongoose.model("Task", taskSchema, "Tasks");

export default Task;