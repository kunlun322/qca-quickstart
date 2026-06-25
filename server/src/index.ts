import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';
import agentsRouter from './routes/agents.js';
import sessionsRouter from './routes/sessions.js';
import eventsRouter from './routes/events.js';
import filesRouter from './routes/files.js';
import environmentsRouter from './routes/environments.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.raw({ type: 'multipart/form-data', limit: '10mb' }));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 路由
app.use(authRouter);
app.use(agentsRouter);
app.use(sessionsRouter);
app.use(eventsRouter);
app.use(filesRouter);
app.use(environmentsRouter);

// 全局异常处理
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
