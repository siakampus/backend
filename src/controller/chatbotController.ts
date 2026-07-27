import express, { Response, Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticateJWT } from '../middleware/auth.js';
import chatbotService from '../services/chatbotService.js';

const router: Router = express.Router();

/**
 * POST /sessions
 * Create a new chatbot session.
 * Body: { "topic": "CUSTOMER_SERVICE" | "SCHEDULING" | "COURSE_SUMMARY" }
 */
const createSession = asyncHandler(async (req: any, res: Response) => {
  const { topic } = req.body;
  if (!topic) {
    return res.status(400).json({
      success: false,
      message: 'Topic is required',
    });
  }

  const session = await chatbotService.createSession(req.user.id, topic);
  return res.status(201).json({
    success: true,
    data: session,
  });
});

/**
 * GET /sessions
 * Retrieve all chat sessions for the logged-in user.
 */
const getSessions = asyncHandler(async (req: any, res: Response) => {
  const sessions = await chatbotService.getSessions(req.user.id);
  return res.status(200).json({
    success: true,
    data: sessions,
  });
});

/**
 * GET /sessions/:sessionId/messages
 * Retrieve messages for a specific session.
 */
const getSessionMessages = asyncHandler(async (req: any, res: Response) => {
  const { sessionId } = req.params;
  if (!sessionId) {
    return res.status(400).json({
      success: false,
      message: 'sessionId parameter is required',
    });
  }

  const messages = await chatbotService.getSessionMessages(req.user.id, sessionId);
  return res.status(200).json({
    success: true,
    data: messages,
  });
});

/**
 * POST /sessions/:sessionId/messages
 * Send a message and retrieve the AI bot response.
 * Body: { "message": "hello..." }
 */
const sendMessage = asyncHandler(async (req: any, res: Response) => {
  const { sessionId } = req.params;
  const { message } = req.body;

  if (!sessionId) {
    return res.status(400).json({
      success: false,
      message: 'sessionId parameter is required',
    });
  }

  if (!message || typeof message !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'message string is required',
    });
  }

  const responseMessage = await chatbotService.sendMessage(req.user.id, sessionId, message);
  return res.status(201).json({
    success: true,
    data: responseMessage,
  });
});

/**
 * DELETE /sessions/:sessionId
 * Delete a specific chat session.
 */
const deleteSession = asyncHandler(async (req: any, res: Response) => {
  const { sessionId } = req.params;
  if (!sessionId) {
    return res.status(400).json({
      success: false,
      message: 'sessionId parameter is required',
    });
  }

  const result = await chatbotService.deleteSession(req.user.id, sessionId);
  return res.status(200).json(result);
});

/**
 * POST /summarize-material/:materialId
 * Summarize a course material document using AI.
 * Returns a cached summary when available; pass ?refresh=true (or
 * { "refresh": true } in the body) to force regeneration.
 */
const summarizeMaterial = asyncHandler(async (req: any, res: Response) => {
  const materialId = parseInt(req.params.materialId, 10);
  
  if (isNaN(materialId) || materialId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid material ID',
    });
  }

  const forceRefresh =
    req.query.refresh === 'true' ||
    req.query.refresh === '1' ||
    req.body?.refresh === true;

  const result = await chatbotService.summarizeMaterial(
    req.user.id,
    materialId,
    forceRefresh,
  );
  return res.status(200).json({
    success: true,
    data: result,
  });
});

// All endpoints require JWT authentication
router.use(authenticateJWT);

router.post('/sessions', createSession);
router.get('/sessions', getSessions);
router.get('/sessions/:sessionId/messages', getSessionMessages);
router.post('/sessions/:sessionId/messages', sendMessage);
router.delete('/sessions/:sessionId', deleteSession);
router.post('/summarize-material/:materialId', summarizeMaterial);

export default router;
