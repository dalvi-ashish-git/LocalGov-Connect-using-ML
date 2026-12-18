import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import { profileUpload } from '../middleware/upload.js';

const router = express.Router();
const PUBLIC_URL = process.env.BACKEND_PUBLIC_URL || 'http://localhost:5000';

router.get('/me', authenticateToken, async (req, res) => {
  const citizen = await prisma.citizen.findUnique({ where: { id: req.user.id } });
  if (!citizen) return res.status(404).json({ error: 'Citizen not found' });
  const { password: _, ...safe } = citizen;
  res.json(safe);
});

router.patch('/me', authenticateToken, async (req, res) => {
  const { full_name, phone, city, state, zip_code } = req.body;
  const updated = await prisma.citizen.update({
    where: { id: req.user.id },
    data: { full_name, phone, city, state, zip_code },
  });
  const { password: _, ...safe } = updated;
  res.json(safe);
});

router.post('/me/photo', authenticateToken, profileUpload.single('photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Photo file required' });
  const photoUrl = `${PUBLIC_URL}/uploads/profiles/${req.file.filename}`;
  const updated = await prisma.citizen.update({
    where: { id: req.user.id },
    data: { profile_photo_url: photoUrl },
  });
  res.json({ profile_photo_url: updated.profile_photo_url });
});

export default router;
