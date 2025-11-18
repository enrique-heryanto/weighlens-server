import { Request, Response, NextFunction } from 'express';
import UserService from '../services/userService';

class UserController {
    constructor(private userService: UserService) {}

    public getAllReadings = async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.params.userId;

        try {
            const readings = await this.userService.getAllReadingsForUser(userId);
            const readingConfigsArray = await this.userService.getUserReadingConfigurations(userId);
            
            // Convert readingConfigs array to object for efficient lookups
            const readingConfigs = readingConfigsArray.reduce((acc, config) => {
                acc[config.readingType] = config;
                return acc;
            }, {} as Record<string, any>);

            res.status(200).json({
                status: 'success',
                message: 'Readings retrieved successfully',
                data: {
                    readings,
                    readingConfigs,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    public getReadingConfigurations = async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.params.userId;

        try {
            const readingConfigsArray = await this.userService.getUserReadingConfigurations(userId);
            
            // Convert readingConfigs array to object for efficient lookups
            const readingConfigs = readingConfigsArray.reduce((acc, config) => {
                acc[config.readingType] = config;
                return acc;
            }, {} as Record<string, any>);

            res.status(200).json({
                status: 'success',
                message: 'Reading configurations retrieved successfully',
                data: { readingConfigs },
            });
        } catch (error) {
            next(error);
        }
    }
}

export default UserController;