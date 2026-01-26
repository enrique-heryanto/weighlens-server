import { Router } from 'express';
import UserService from '../services/userService';
import { prisma } from '../config/db';
import UserController from '../controllers/userController';
import authenticateToken from '../middleware/authenticateToken';

const UserRouter = Router();

const userService = new UserService(prisma);

const userController = new UserController(userService);

// Route to get all readings for a specific user
UserRouter.get('/readings', authenticateToken, userController.getAllReadings);
UserRouter.post('/readings/download', authenticateToken, userController.downloadReadings);
// UserRouter.get('/reading-configs', authenticateToken, userController.getReadingConfigurations);

export default UserRouter;