require("dotenv").config();
const express = require("express");
const app = express();
const cors = require("cors");
const cookieParser = require("cookie-parser");

const { errorMiddleware } = require("./middlewares/errorMiddleware");

const userRouter      = require("./routers/userRouter");
const projectRouter   = require("./routers/projectRouter");
const contractRouter  = require("./routers/contractRouter");
const chatRouter      = require("./routers/chatRouter");
const workspaceRouter = require("./routers/workspaceRouter");
const paymentRouter = require("./routers/paymentRouter");
const allowedOrigins = [
  "http://localhost:5173",
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
}));

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", paymentRouter);
app.use("/api", userRouter);
app.use("/api", projectRouter);
app.use("/api", contractRouter);
app.use("/api", chatRouter);
app.use("/api", workspaceRouter);
app.use("/api/client", require("./routers/clientRouter"));
app.use(errorMiddleware);
module.exports = app;