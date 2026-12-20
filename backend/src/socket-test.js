import { response } from "express";
import http from "http";
import { Server } from "socket.io";

const server = http.createServer();

export const io = new Server(server);

io.on("connection", (socket) => {
    console.log("socket running" + socket.id);

    socket.on("send_message", (data) => {
        console.log("Recieved message:", data);
        socket.broadcast.emit("recieve message", {
            response: "Message recieved", data
        })
    })

    socket.on("disconnect", () => {
        console.log("User disconnected")
    })
})

server.listen(3000, () => {
    console.log("listening")
})