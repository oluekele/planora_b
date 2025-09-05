import express from "express";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import cors from "cors";
import authRouter from "./routes/auth.router.js";
import usersRouter from "./routes/user.router.js";
dotenv.config();
const app = express();
const PORT = process.env.PORT || 4000;
app.use(cors({ origin: ["http://localhost:3000", "http://localhost:3001"],
    credentials: true, }));
app.use(bodyParser.json());
const middleware = (req, res, next) => {
    console.log("Middleware executed");
    next();
};
app.use(middleware);
app.get("/", (req, res) => {
    res.send("Hello from Docker + TypeScript + Express!");
});
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', usersRouter);
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
//# sourceMappingURL=index.js.map