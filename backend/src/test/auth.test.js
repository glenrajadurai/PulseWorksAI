import requireAuth from "../middlewares/auth.js";
import {beforeAll, describe, expect,jest,test} from "@jest/globals"

describe("Testing authentication requirement middleware",()=>{
    beforeAll(()=>{
        let req,res,next;
        req={
            headers:{
                authorization:"tokenGoesHere"
            }
        } 
        res={
        status:jest.fn().mockReturnThis(),
        json:jest.fn(),}
    })
    test("Auth head is missing",()=>{
        req={
            headers:{
                authorization:"tokenGoesHere"
            }
        }
        requireAuth(req,res,next);
        expect(res.status).toBe(401)
        expect(res.json).toHaveBeenCalledWith({message:"Login required"})
        expect(next).not.toHaveBeenCalled();

    });
    test("Auth token is valid",()=>{
        let token="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjBlNzU5YmI0YzQxODdiOWFhMDRiYWUiLCJpYXQiOjE3OTY3MjMzOTcsImV4cCI6MTc5NjgwOTc5N30.eD9Cl9JRfs-WRhbLVk5M41z1s2shwlr36rYZIQ55n-8";
        req={headers:{
            authorization:`Bearer ${token}`
        }}
        requireAuth(req,res,next)
        expect(next).toHaveBeenCalledTimes(1);
    })
});