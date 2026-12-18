import express from 'express';
import prisma from '../config/prisma.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const officials = await prisma.govOfficial.findMany({
    orderBy: { full_name: 'asc' },
    select: { id: true, email: true, full_name: true, designation: true, department: true },
  });
  res.json(officials);
});

router.get('/stats', async (_req, res) => {
  const issues = await prisma.civicIssue.findMany({
    select: { status: true, category: true, created_at: true },
  });
  res.json(issues);
});

export default router;
