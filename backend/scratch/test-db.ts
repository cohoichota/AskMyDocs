import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
dotenv.config();

console.log('DATABASE_URL:', process.env.DATABASE_URL);

const prisma = new PrismaClient();

async function test() {
  try {
    await prisma.$connect();
    console.log('Successfully connected to the database!');
    const users = await prisma.user.findMany();
    console.log('Users count:', users.length);
  } catch (error) {
    console.error('Database connection error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

test();
