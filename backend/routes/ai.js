//await should be always called in an async function
import { Router } from "express"
import { analyzeContent } from "../src/ai/gemini-test.js"
import Task from "../src/models/Task.js"
//ai in frontend
const router = Router();

router.post("/analyse", async (req, res) => {
    const content = req.body?.content;
    if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ message: "Content is required" });
    }

    try {
        const result = await analyzeContent(content.trim());
        return res.json({ result });
    } catch (error) {
        console.error("AI analysis failed:", error);
        return res.status(502).json({ message: error.message || "AI analysis failed" });
    }
});

router.post("/analyse/:taskId", async (req, res) => {
    try {
        const task = await Task.findOne({
            _id: req.params.taskId,
            userId: req.user.userId
        });
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        const content = `Summarize this task in plain text:\nTitle: ${task.title}\nStatus: ${task.status}\nOwner: ${task.owner}\nDescription: ${task.description || "None"}`;
        const result = await analyzeContent(content);
        return res.json({ result });
    } catch (error) {
        console.error("Task analysis failed:", error);
        return res.status(502).json({ message: error.message || "AI analysis failed" });
    }
});

export default router