const Message = require("../models/Message");
const users = {};
module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log("User Connected:", socket.id);

    // Register User
    socket.on("register", (userId) => {
      users[userId] = socket.id;

      console.log(users);
    });

    // Send Message
    socket.on("sendMessage", async (data) => {
      try {
        const { senderId, receiverId, message, images } = data;

        // Save message to DB
        const newMessage = await Message.create({
          senderId,
          receiverId,
          message: message?.trim() || "",
          images: images || [],
        });

        const receiverSocket = users[receiverId];

        if (receiverSocket) {
          io.to(receiverSocket).emit("receiveMessage", newMessage);
        }

      
        socket.emit("messageSent", newMessage);
      } catch (error) {
        console.error("Error saving socket message:", error.message);
        socket.emit("messageError", { message: "Failed to send message" });
      }
    });

    // Disconnect
    socket.on("disconnect", () => {
      for (const userId in users) {
        if (users[userId] === socket.id) {
          delete users[userId];
          break;
        }
      }

      console.log("Disconnected:", socket.id);
    });
  });
};