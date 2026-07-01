import { io } from "socket.io-client"

const socket = io("http://localhost:4821", {
  transports: ["websocket"],
  withCredentials: true
})

socket.on("connect", () => {
  console.log("Socket Connected:", socket.id);
})

socket.on("disconnect", () => {
  console.log("Socket Disconnected");
})

export default socket