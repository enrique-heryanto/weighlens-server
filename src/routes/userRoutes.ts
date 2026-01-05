import { Router } from 'express';
import UserService from '../services/userService';
import { prisma } from '../config/db';
import UserController from '../controllers/userController';

const UserRouter = Router();

const userService = new UserService(prisma);

// for now, don't authenticate to allow testing
const userController = new UserController(userService);

// Route to get all readings for a specific user
UserRouter.get('/:userId/readings', userController.getAllReadings);
UserRouter.post('/:userId/readings/download', userController.downloadReadings);
// UserRouter.get('/:userId/reading-configs', userController.getReadingConfigurations);

export default UserRouter;