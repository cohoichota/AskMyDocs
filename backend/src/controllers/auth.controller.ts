import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { generateTokens } from '../utils/jwt';

const prisma = new PrismaClient();

export async function register(req: Request, res: Response) {
  try {
    const { email, password, name } = req.body;
    
    if (!email || !password || !name) {
      res.status(400).json({ error: { message: 'Missing required fields' } });
      return;
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: { message: 'Email already in use' } });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    
    const user = await prisma.user.create({
      data: { email, passwordHash, name }
    });

    const { accessToken } = generateTokens(user.id);
    
    res.status(201).json({
      accessToken,
      user: { id: user.id, email: user.email, name: user.name }
    });

  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: { message: 'Invalid credentials' } });
      return;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ error: { message: 'Invalid credentials' } });
      return;
    }

    const { accessToken } = generateTokens(user.id);

    res.json({
      accessToken,
      user: { id: user.id, email: user.email, name: user.name }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function getMe(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: { message: 'Not authenticated' } });
    return;
  }
  res.json({ user: { id: req.user.id, email: req.user.email, name: req.user.name } });
}
