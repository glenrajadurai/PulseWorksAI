import express from "express";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import request from "supertest";

process.env.JWT_SECRET = "test-only-jwt-secret-that-is-at-least-32-bytes";

const taskModel = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    findOneAndUpdate: jest.fn(),
    findOneAndDelete: jest.fn()
};
const workspaceUserModel = {
    distinct: jest.fn(),
    findOne: jest.fn()
};

jest.unstable_mockModule("../models/Task.js", () => ({ default: taskModel }));
jest.unstable_mockModule("../models/wsUserMap.js", () => ({ default: workspaceUserModel }));

const [{ default: taskRouter }, { default: requireAuth }, { signToken }] = await Promise.all([
    import("../../routes/tasks.js"),
    import("../middlewares/auth.js"),
    import("../config/jwt.js")
]);

const app = express();
app.use(express.json());
app.use("/api/tasks", requireAuth, taskRouter);

const authHeader = (userId) => `Bearer ${signToken({ userId })}`;

describe("Task access controls", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        workspaceUserModel.distinct.mockResolvedValue([]);
    });

    test("lists only the authenticated user's tasks and member workspace tasks", async () => {
        const tasks = [{ _id: "own" }, { _id: "shared" }];
        taskModel.find.mockResolvedValue(tasks);
        const userId = "user-123";

        const response = await request(app)
            .get("/api/tasks")
            .set("Authorization", authHeader(userId))
            .expect(200);

        expect(workspaceUserModel.distinct).toHaveBeenCalledWith("workspaceId", { userId });
        expect(taskModel.find).toHaveBeenCalledWith({ userId });
        expect(response.body).toEqual(tasks);
    });

    test("limits task updates to the owner and editable fields", async () => {
        const taskId = "64b7abdecf2160b649ab6085";
        const userId = "owner-123";
        taskModel.findOneAndUpdate.mockResolvedValue({ _id: taskId, title: "Changed" });

        await request(app)
            .put(`/api/tasks/${taskId}`)
            .set("Authorization", authHeader(userId))
            .send({ title: "Changed", userId: "attacker", taskVisibility: "Public" })
            .expect(200);

        expect(taskModel.findOneAndUpdate).toHaveBeenCalledWith(
            { _id: taskId, userId },
            { $set: { title: "Changed" } },
            { new: true, runValidators: true }
        );
    });

    test("limits task deletion to the owner", async () => {
        const taskId = "64b7abdecf2160b649ab6085";
        const userId = "owner-123";
        taskModel.findOneAndDelete.mockResolvedValue(null);

        await request(app)
            .delete(`/api/tasks/${taskId}`)
            .set("Authorization", authHeader(userId))
            .expect(404);

        expect(taskModel.findOneAndDelete).toHaveBeenCalledWith({ _id: taskId, userId });
    });

    test("requires membership before creating a workspace task", async () => {
        const workspaceId = "64b7abdecf2160b649ab6085";
        const userId = "member-123";
        const payload = {
            title: "Workspace task",
            owner: "Member",
            workSpaceId: workspaceId,
            userId: "attacker"
        };
        workspaceUserModel.findOne.mockResolvedValueOnce(null).mockResolvedValueOnce({});
        taskModel.create.mockResolvedValue({ _id: "task-123" });

        await request(app)
            .post("/api/tasks/wsTask")
            .set("Authorization", authHeader(userId))
            .send(payload)
            .expect(403);

        await request(app)
            .post("/api/tasks/wsTask")
            .set("Authorization", authHeader(userId))
            .send(payload)
            .expect(201);

        expect(taskModel.create).toHaveBeenCalledWith({
            title: "Workspace task",
            description: "",
            status: "To do",
            owner: "Member",
            userId,
            workspaceId,
            taskVisibility: "Public"
        });
    });
});
