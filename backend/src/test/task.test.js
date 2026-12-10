import express from "express"
import mongoose from "mongoose";
import taskRouter from "../routes/tasks.js"
import authRouter from "../routes/auth.js"

import requireAuth from "./middlewares/auth.js";
import {describe, expect, test} from "@jest/globals"
import {MongoMemoryServer} from "mongodb-memory-server";
import request from supertest;
import jwt from "jsonwebtoken";

const app = express();
app.use(express.json())
app.use("/api/tasks",requireAuth,taskRouter)

const mongodb=MongoMemoryServer.create();
const dbURI=mongodb.getUri();
mongoose.connect("mongodb://localhost:27017/pulseworks-ai-sece")
    let owner="6b0e759bb4c4187b9aa04bae"

// const token=jwt.sign(
//     { userId:owner,role:"Member"},
//     'some-random-long-string',
//     {expiresIn:"1d"}
// )
const token="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjBlNzU5YmI0YzQxODdiOWFhMDRiYWUiLCJpYXQiOjE3OTY3ODY5MzEsImV4cCI6MTc5Njg3MzMzMX0.nqt3yYrPuKqmiG1uOzTq6l4NzY_yqOdhwuliSRFmjGM";
describe("test taks based api calls/path",()=>{

    test("Need to create a new task without error",async ()=>{
        const response=await request(app).
            post("/api/tasks/").
            set({"Authorization":"Bearer <token>"}).
            send(
                {
                    "title":"Task 1 from test API",
                    "owner":owner
                }
            );
        
        expect(response.body.title).toBe("Task 1 from the test API")
        expect(response.body.userId).toBe(owner);
    });

    test("Task title is missing/empty",async ()=>{
        const response=await request(app).
            post("/api/tasks").
            set({"Authorization":`Bearer <token>`}).
            receive(
                {
                    "title":{}
                }
            )
        expect(response.body.title).not.toBeNull("enter task with title")
        expect(response.body.userId).toBe(owner);
    })
})