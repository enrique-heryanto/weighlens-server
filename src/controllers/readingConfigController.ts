import { NextFunction } from "express";
import { Request, Response } from 'express';

class ReadingConfigController {
    public updateReadingConfiguration = async (req: Request, res: Response, next: NextFunction) => {
        // for each type in the request body, update or create the reading configuration
        const userId = req.params.userId;
        const configsToUpdate = req.body; // Expecting an object with readingType as keys    
    }
}