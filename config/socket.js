// helpers/socket.js
const { Server } = require("socket.io");
const Notification = require("../models/Notification");
let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "*", // put your frontend URL here
      methods: ["GET", "POST"]
    }
  });

  io.on("connection", (socket) => {
    console.log("🔌 Client connected:", socket.id);

    // Admin joins admin room
    socket.on("registerAdmin", () => {
      socket.join("admins");
      console.log(`👑 Admin registered: ${socket.id}`);
    });
    
    // Admin Deletes Notification
    socket.on("deleteNotif", async ( notifId ) => {
        try {
            await Notification.findByIdAndDelete(notifId);
            console.log(`🗑️ Notification ${notifId} deleted`);
        } catch (error) {
            console.error('Error deleting notification:', error);
        }
    })

    socket.on("disconnect", () => {
      console.log("❌ Client disconnected:", socket.id);
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error("Socket.io not initialized! Call initSocket(server) in index.js first.");
  }
  return io;
}

module.exports = { initSocket, getIO };
