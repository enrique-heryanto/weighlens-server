import { Request, Response, NextFunction } from 'express';
import UserService from '../services/userService';

class UserController {
    constructor(private userService: UserService) {}

    public getAllReadings = async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.params.userId;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const type = req.query.type as string;

        try {
            const result = await this.userService.getAllReadingsForUser(userId, page, limit, type as any);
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
                    readings: result.readings,
                    pagination: result.pagination,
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