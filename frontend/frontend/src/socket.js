import { io } from "socket.io-client"
import { apiUrl } from "./api"

const socket=io(apiUrl,{
    autoConnect:false,
    auth:{
        token:localStorage.getItem("token")
    }
})

export default socket