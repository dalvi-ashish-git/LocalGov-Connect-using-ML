import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register (Citizen signup)
router.post('/register', async (req, res) => {
  try {
    const { email, password, full_name } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const existing = await prisma.citizen.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const citizen = await prisma.citizen.create({
      data: {
        email,
        password: hashedPassword,
        full_name: full_name || 'Anonymous',
        auth_provider: 'email',
      },
    });

    const token = signToken({ id: citizen.id, email: citizen.email, user_type: 'citizen' });
    const { password: _, ...safeUser } = citizen;
    res.status(201).json({ token, user: { ...safeUser, user_type: 'citizen' } });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login (Citizen or Gov Official)
router.post('/login', async (req, res) => {
  try {
    const { email, password, user_type = 'citizen' } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (user_type === 'gov') {
      const official = await prisma.govOfficial.findUnique({ where: { email } });
      if (!official || !(await bcrypt.compare(password, official.password))) {
        return res.status(401).json({ error: 'Invalid official credentials' });
      }
      const token = signToken({ id: official.id, email: official.email, user_type: 'gov' });
      const { password: _, ...safeOfficial } = official;
      return res.json({ token, user: { ...safeOfficial, user_type: 'gov' } });
    }

    // Citizen login
    const citizen = await prisma.citizen.findUnique({ where: { email } });
    if (!citizen || !citizen.password || !(await bcrypt.compare(password, citizen.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken({ id: citizen.id, email: citizen.email, user_type: 'citizen' });
    const { password: _, ...safeCitizen } = citizen;
    res.json({ token, user: { ...safeCitizen, user_type: 'citizen' } });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/me (Get current logged-in user)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    if (req.user.user_type === 'gov') {
      const official = await prisma.govOfficial.findUnique({ where: { id: req.user.id } });
      if (!official) return res.status(404).json({ error: 'Official not found' });
      const { password: _, ...safeOfficial } = official;
      return res.json({ user: { ...safeOfficial, user_type: 'gov' } });
    }

    const citizen = await prisma.citizen.findUnique({ where: { id: req.user.id } });
    if (!citizen) return res.status(404).json({ error: 'Citizen not found' });
    const { password: _, ...safeCitizen } = citizen;
    res.json({ user: { ...safeCitizen, user_type: 'citizen' } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user session' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, new_password, user_type = 'citizen' } = req.body;
    if (!email || !new_password) {
      return res.status(400).json({ error: 'Email and new password are required' });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const hashedPassword = await bcrypt.hash(new_password, 10);

    if (user_type === 'gov') {
      const official = await prisma.govOfficial.findUnique({ where: { email } });
      if (!official) {
        return res.status(404).json({ error: 'No official account found with that email' });
      }
      await prisma.govOfficial.update({
        where: { email },
        data: { password: hashedPassword },
      });
      return res.json({ message: 'Official password updated successfully!' });
    }

    const citizen = await prisma.citizen.findUnique({ where: { email } });
    if (!citizen) {
      return res.status(404).json({ error: 'No citizen account found with that email' });
    }
    await prisma.citizen.update({
      where: { email },
      data: { password: hashedPassword },
    });
    res.json({ message: 'Password updated successfully! You can now log in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

export default router;
