import { Request, Response, NextFunction } from 'express';
import UserService from '../services/userService';

class UserController {
    constructor(private userService: UserService) {}

    public getAllReadings = async (req: Request, res: Response, next: NextFunction) => {
        
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized: User ID missing" });
        }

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
        
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized: User ID missing" });
        }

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

    public downloadReadings = async (req: Request, res: Response, next: NextFunction) => {

        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({ message: "Unauthorized: User ID missing" });
        }

        const { dataTypes, startDate, endDate, format = 'csv' } = req.body;

        try {
            const start = startDate ? new Date(startDate) : undefined;
            const end = endDate ? new Date(endDate) : undefined;

            if (start && isNaN(start.getTime())) {
                return res.status(400).json({ message: "Invalid startDate format" });
            }

            if (end && isNaN(end.getTime())) {
                return res.status(400).json({ message: "Invalid endDate format" });
            }

            // Ensure types is an array
            let types: any[] | undefined;
            if (Array.isArray(dataTypes)) {
                types = dataTypes;
            } else if (typeof dataTypes === 'string') {
                types = [dataTypes];
            }

            const readings = await this.userService.getReadingsForExport(userId, types, start, end);

            switch (format.toLowerCase()) {
                case 'csv':
                default:
                    const csv = this.convertToCSV(readings);
                    res.setHeader('Content-Type', 'text/csv');
                    res.setHeader('Content-Disposition', `attachment; filename="readings-${userId}-${new Date().toISOString().split('T')[0]}.csv"`);
                    res.send(csv);
                    break;
            }
        } catch (error) {
            next(error);
        }
    }

    private convertToCSV(data: any[]): string {
        if (!data || data.length === 0) {
            return '';
        }

        const headers = Object.keys(data[0]);
        const csvRows = [
            headers.join(','),
            ...data.map(row => {
                return headers.map(header => {
                    const value = row[header];
                    if (value instanceof Date) {
                        return value.toISOString();
                    }
                    if (value === null || value === undefined) {
                        return '';
                    }
                    const stringValue = String(value);
                    if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
                        return `"${stringValue.replace(/"/g, '""')}"`;
                    }
                    return stringValue;
                }).join(',');
            })
        ];

        return csvRows.join('\n');
    }
}

export default UserController;