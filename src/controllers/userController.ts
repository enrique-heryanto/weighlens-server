import { Request, Response, NextFunction } from 'express';
import UserService from '../services/userService';

class UserController {
    constructor(private userService: UserService) {}

    public getAllReadings = async (req: Request, res: Response, next: NextFunction) => {
        const userId = req.params.userId;

        try {
            const readings = await this.userService.getAllReadingsForUser(userId);
            res.status(200).json({
                status: 'success',
                message: 'Readings retrieved successfully',
                data: {
                    readings,
                },
            });
        } catch (error) {
            next(error);
        }
    }
}

export default UserController;