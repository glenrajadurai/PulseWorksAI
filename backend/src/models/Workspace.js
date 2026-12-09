import mongoose from "mongoose";

const workSpaceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
}, { timestamps: true })

const workSpace = mongoose.model("Workspace", workSpaceSchema, "workSpaceMap");
export default workSpace;