const express = require("express");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const path = require("path");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.io
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  },
});


require("./socket/socket")(io);

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
  })
);

app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

async function dbConnection() {
  try {
    await mongoose.connect(
      process.env.DB_URL || "mongodb://127.0.0.1:27017/swift_savers"
    );

    console.log("DB Connected successfully");
  } catch (error) {
    console.error("DB Connection Error:", error.message);
  }
}

// Routes
const authRoutes = require("./routes/authRoutes");
app.use("/api", authRoutes);

const doctorRoutes = require("./routes/doctorRoutes");
app.use("/api", doctorRoutes);

const idSearchRoutes = require("./routes/idSearchRoutes");
app.use("/api", idSearchRoutes);

const folderRoutes = require("./routes/folderRoutes");
app.use("/api", folderRoutes);

const recordRoutes = require("./routes/recordRoutes");
app.use("/api", recordRoutes);

const appoinRoutes = require("./routes/appointmentRoutes");
app.use("/api", appoinRoutes);

const locationsRoutes = require("./routes/locations");
app.use("/api", locationsRoutes);

const messageRoutes = require("./routes/messageRoutes");
app.use("/api", messageRoutes);

const chatRoutes = require("./routes/chatRoutes");
app.use("/api/chat", chatRoutes);

const port = process.env.PORT || 3000;

dbConnection();


server.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});