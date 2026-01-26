import 'dotenv/config';
import express, { Express, Request, Response, NextFunction } from 'express';
import passport from 'passport';
import errorHandler from './middleware/errorHandler';
import { Router } from 'express';
import { env } from './config/env';
import { NotFoundError } from './utils/errors';
import AuthRouter from './routes/authRoutes';
import UserRouter from './routes/userRoutes';
import { configureSecurity } from './config/security';
import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { createMqttClient } from './config/mqtt';
import { mqtt } from 'aws-iot-device-sdk-v2';
import * as cookie from 'cookie';
import DeviceService from './services/deviceService';
import { prisma } from './config/db';

const app: Express = express();
const PORT = env.PORT;

const router: Router = Router();

app.use(express.json());
app.use(cookieParser());

configureSecurity(app);

// Passport configuration
app.use(passport.initialize());

import './config/passport';

// hello world route
router.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.use('/', router);

app.use('/test/error', (req: Request, res: Response) => {
  // This route is for testing error handling
  throw new NotFoundError('This is a test error', { additional: 'data' });
});

app.use('/test/async', async (req: Request, res: Response) => {
  // This route is for testing async error handling
  await new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error('This is an async test error'));
    }, 500);
  });
});

app.use('/auth', AuthRouter);
app.use('/users', UserRouter);

// Catch all route for undefined endpoints
app.use((req: Request, res: Response) => {
  throw new NotFoundError('Endpoint not found', {
    method: req.method,
  });
});

// Error handling middleware
app.use(errorHandler);

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: [env.FRONTEND_URL, 'http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000', 'http://127.0.0.1:3001'],
    credentials: true,
  },
});

const deviceService = new DeviceService(prisma);

// MQTT Client Setup
createMqttClient().then((mqttClient) => {
  mqttClient.on('connect', () => {
    
    console.log('Connected to AWS IoT via MQTT');

    try {
      mqttClient.subscribe('weighlens/data', mqtt.QoS.AtLeastOnce, async (topic, payload) => {
        
        const text = Buffer.from(payload).toString('utf-8');
        const data = JSON.parse(text);
  
        console.log('Received MQTT message on topic:', topic, 'with data:', data);
  
        const deviceId = data.deviceId;
  
        const device = await deviceService.getDeviceById(deviceId);
  
        if(!device) {
          console.warn(`Received data for unknown device: ${deviceId}`);
          return;
        }
  
        // [note]:
        // we could actually save the reading to the database here if needed
        // but this is done by aws lambda now
  
        const userId = device.userId;
        io.to(`user_${userId}`).emit('newReading', data);
      });
    }
    catch (error) {
      console.error('Error subscribing to MQTT topic:', error);
    }
  });

  mqttClient.on('disconnect', () => {
    console.log('Disconnected from AWS IoT');

    // delay before reconnecting
    setTimeout(() => {
      mqttClient.connect();
    }, 5000);
  });

  mqttClient.connect();

}).catch((error) => {
  console.error('Error connecting to AWS IoT:', error);
});

// Socket.io authentication middleware
io.use((socket, next) => {
  // cookies
  const cookieHeader = socket.request.headers.cookie;

  if (!cookieHeader) return next(new Error('No cookie'));

  const cookies = cookie.parse(cookieHeader);

  socket.request.cookies = cookies;

  // use passport jwt strategy to authenticate socket connection
  passport.authenticate('jwt', { session: false }, (err: any, user: any, info: any) => {
    if (err) {
      return next(new Error('Authentication error'));
    }
    if (!user) {
      return next(new Error('Unauthorized'));
    }
    socket.data.user = user;
    return next();
  })(socket.request, {} as Response, next);
});

io.on("connect_error", err => {
  console.error("Socket connect error:", err.message);
});

// Socket.io connection handler
io.on('connection', (socket) => {

  const userId = socket.data.user.id;

  socket.join(`user_${userId}`);

  console.log(`User connected: ${socket.data.user.id}`);

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.data.user.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export { app };
