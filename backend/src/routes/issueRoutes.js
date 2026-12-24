import express from 'express';
import axios from 'axios';
import prisma from '../config/prisma.js';
import { authenticateToken, optionalAuth } from '../middleware/auth.js';
import { uploadIssueImages, resolveFileUrl } from '../middleware/upload.js';
import { getDepartmentForCategory } from '../config/departmentMap.js';

const router = express.Router();
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';
const PUBLIC_URL = process.env.BACKEND_PUBLIC_URL || 'http://localhost:5000';

// POST /api/issues (Submit issue with images -> calls ml_service -> saves to Neon)
router.post('/', optionalAuth, uploadIssueImages.array('images', 5), async (req, res) => {
  try {
    const { title, description, category, latitude, longitude, address } = req.body;
    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const imageUrls = (req.files || [])
      .map((file) => resolveFileUrl(req, file))
      .filter(Boolean);

    // Check prior complaints count if citizen is logged in
    let priorComplaintsCount = 0;
    if (req.user?.user_type === 'citizen') {
      priorComplaintsCount = await prisma.civicIssue.count({
        where: { citizen_id: req.user.id },
      });
    }

    // Call ml_service (/predict-issue)
    const mlRes = await axios.post(`${ML_SERVICE_URL}/predict-issue`, {
      text: `${title}. ${description}`,
      image_url: imageUrls[0] || null,
      has_gps_location: latitude && longitude ? 1 : 0,
      complainant_type: 'Resident',
      repeat_complainant: priorComplaintsCount > 0 ? 1 : 0,
      prior_complaints_count: priorComplaintsCount,
    });

    // Call ml_service (/predict-issue) with graceful fallback
    let ml = {};
    try {
      const mlRes = await axios.post(
        `${ML_SERVICE_URL}/predict-issue`,
        {
          text: `${title}. ${description}`,
          image_url: imageUrls[0] || null,
          has_gps_location: latitude && longitude ? 1 : 0,
          complainant_type: 'Resident',
          repeat_complainant: priorComplaintsCount > 0 ? 1 : 0,
          prior_complaints_count: priorComplaintsCount,
        },
        { timeout: 15000 }
      );
      ml = mlRes.data?.result || {};
    } catch (mlErr) {
      console.warn('ML service unavailable, using fallback values:', mlErr.message);
    }

    const finalCategory = category || ml.category || 'Other';
    const assignedDept = getDepartmentForCategory(ml.category || finalCategory);

    const issue = await prisma.civicIssue.create({
      data: {
        title,
        description,
        category: finalCategory,
        status: 'pending',
        image_urls: imageUrls,
        latitude: latitude ? parseFloat(latitude) : 0.0,
        longitude: longitude ? parseFloat(longitude) : 0.0,
        address: address || '',
        predicted_category: ml.category || null,
        category_confidence: ml.category_confidence || null,
        assigned_department: assignedDept,
        severity: ml.severity || 'Medium',
        severity_score: ml.severity_score || 2,
        severity_confidence: ml.severity_confidence || null,
        mode_used: ml.mode_used || 'text_only',
        needs_manual_review: Boolean(ml.needs_manual_review),
        citizen_id: req.user?.user_type === 'citizen' ? req.user.id : null,
      },
    });

    res.status(201).json({ data: issue });
  } catch (err) {
    console.error('Create issue error:', err?.response?.data || err);
    res.status(500).json({ error: 'Failed to process and submit civic issue' });
  }
});

// GET /api/issues (Supports ?status=pending&category=...&citizen_id=...)
router.get('/', async (req, res) => {
  try {
    const { status, category, citizen_id } = req.query;
    const where = {};
    if (status) where.status = status;
    if (category) where.category = category;
    if (citizen_id) where.citizen_id = citizen_id;

    const issues = await prisma.civicIssue.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        citizen: { select: { full_name: true, profile_photo_url: true } },
        official: { select: { full_name: true, designation: true } },
      },
    });
    res.json(issues);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch issues' });
  }
});

// GET /api/issues/:id
router.get('/:id', async (req, res) => {
  try {
    const issue = await prisma.civicIssue.findUnique({
      where: { id: req.params.id },
      include: {
        citizen: { select: { full_name: true, profile_photo_url: true } },
        official: { select: { full_name: true, designation: true } },
        comments: {
          orderBy: { created_at: 'asc' },
          include: {
            citizen: { select: { full_name: true } },
            official: { select: { full_name: true, designation: true } },
          },
        },
        votes: true,
      },
    });
    if (!issue) return res.status(404).json({ error: 'Issue not found' });
    res.json(issue);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch issue details' });
  }
});

// PATCH /api/issues/:id (Assign official or update status)
router.patch('/:id', optionalAuth, async (req, res) => {
  try {
    const { status, gov_official_id, resolution_notes } = req.body;
    const updates = {};

    if (gov_official_id !== undefined) updates.gov_official_id = gov_official_id;
    if (resolution_notes !== undefined) updates.resolution_notes = resolution_notes;
    if (status) {
      updates.status = status;
      updates.last_status_changed_at = new Date();
      updates.last_status_changed_by = req.user?.id || null;
      if (status === 'resolved' && req.user?.user_type === 'gov') {
        updates.resolved_by = req.user.id;
      }
    }

    const updated = await prisma.civicIssue.update({
      where: { id: req.params.id },
      data: updates,
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update issue' });
  }
});

// DELETE /api/issues/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.civicIssue.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete issue' });
  }
});

// POST /api/issues/:id/comments
router.post('/:id/comments', authenticateToken, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ error: 'Comment content required' });

    const comment = await prisma.issueComment.create({
      data: {
        issue_id: req.params.id,
        content: content.trim(),
        citizen_id: req.user.user_type === 'citizen' ? req.user.id : null,
        gov_official_id: req.user.user_type === 'gov' ? req.user.id : null,
      },
      include: {
        citizen: { select: { full_name: true } },
        official: { select: { full_name: true, designation: true } },
      },
    });
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ error: 'Failed to post comment' });
  }
});

// POST /api/issues/:id/votes
router.post('/:id/votes', authenticateToken, async (req, res) => {
  try {
    const { vote_type } = req.body; // "upvote" | "downvote"
    if (!['upvote', 'downvote'].includes(vote_type)) {
      return res.status(400).json({ error: 'Invalid vote_type' });
    }

    const vote = await prisma.issueVote.upsert({
      where: {
        issue_id_citizen_id: {
          issue_id: req.params.id,
          citizen_id: req.user.id,
        },
      },
      update: { vote_type },
      create: {
        issue_id: req.params.id,
        citizen_id: req.user.id,
        vote_type,
      },
    });
    res.json(vote);
  } catch (err) {
    res.status(500).json({ error: 'Failed to record vote' });
  }
});

export default router;
