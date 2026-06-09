import { Router } from 'express';
import { authMiddleware } from '../middleware';
import * as authController from '../controllers/auth.controller';

export const authRouter = Router();

authRouter.post('/register', authController.authValidation.register, authController.register);
authRouter.post('/login', authController.authValidation.login, authController.login);
authRouter.get('/me', authMiddleware, authController.me);
