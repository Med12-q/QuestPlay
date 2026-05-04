import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable, usersTable, followsTable } from "@workspace/db";
import { eq, or, and, desc, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { SendMessageBody, StartConversationBody } from "@workspace/api-zod";

const router = Router();

async function getConversationParticipant(conv: any, currentUserId: number) {
  const participantId = conv.user1Id === currentUserId ? conv.user2Id : conv.user1Id;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, participantId));
  const [follow] = await db.select().from(followsTable).where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, participantId)));
  const [{ followersCount }] = await db.select({ followersCount: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followingId, participantId));
  return {
    id: user.id, username: user.username, displayName: user.displayName,
    avatarUrl: user.avatarUrl ?? null, isVerified: user.isVerified,
    isFollowing: !!follow, followersCount: Number(followersCount),
  };
}

router.get("/messages/conversations", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const conversations = await db.select().from(conversationsTable)
    .where(or(eq(conversationsTable.user1Id, userId), eq(conversationsTable.user2Id, userId)))
    .orderBy(desc(conversationsTable.updatedAt));

  const formatted = await Promise.all(conversations.map(async (conv) => {
    const participant = await getConversationParticipant(conv, userId);
    const [lastMsg] = await db.select().from(messagesTable).where(eq(messagesTable.conversationId, conv.id)).orderBy(desc(messagesTable.createdAt)).limit(1);
    const [{ unreadCount }] = await db.select({ unreadCount: sql<number>`count(*)` }).from(messagesTable)
      .where(and(eq(messagesTable.conversationId, conv.id), eq(messagesTable.isRead, false)));
    return {
      id: conv.id, participant, lastMessage: lastMsg?.content ?? null,
      lastMessageAt: lastMsg?.createdAt.toISOString() ?? null, unreadCount: Number(unreadCount),
    };
  }));
  res.json(formatted);
});

router.get("/messages/conversations/:conversationId", requireAuth, async (req, res) => {
  const conversationId = Number(req.params.conversationId);
  const messages = await db.select().from(messagesTable).where(eq(messagesTable.conversationId, conversationId)).orderBy(messagesTable.createdAt);
  // Mark as read
  await db.update(messagesTable).set({ isRead: true }).where(and(eq(messagesTable.conversationId, conversationId)));
  res.json(messages.map((m) => ({ id: m.id, content: m.content, senderId: m.senderId, isRead: m.isRead, createdAt: m.createdAt.toISOString() })));
});

router.post("/messages/conversations/:conversationId/send", requireAuth, async (req, res) => {
  const conversationId = Number(req.params.conversationId);
  const parse = SendMessageBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: "Validation error" }); return; }

  const [msg] = await db.insert(messagesTable).values({ conversationId, senderId: req.session.userId!, content: parse.data.content }).returning();
  await db.update(conversationsTable).set({ updatedAt: new Date() }).where(eq(conversationsTable.id, conversationId));
  res.status(201).json({ id: msg.id, content: msg.content, senderId: msg.senderId, isRead: msg.isRead, createdAt: msg.createdAt.toISOString() });
});

router.post("/messages/start", requireAuth, async (req, res) => {
  const parse = StartConversationBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: "Validation error" }); return; }

  const [recipient] = await db.select().from(usersTable).where(eq(usersTable.username, parse.data.recipientUsername));
  if (!recipient) { res.status(404).json({ error: "User not found" }); return; }

  const currentUserId = req.session.userId!;
  const user1Id = Math.min(currentUserId, recipient.id);
  const user2Id = Math.max(currentUserId, recipient.id);

  const [existing] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.user1Id, user1Id), eq(conversationsTable.user2Id, user2Id)));

  if (existing) {
    const participant = await getConversationParticipant(existing, currentUserId);
    res.json({ id: existing.id, participant, lastMessage: null, lastMessageAt: null, unreadCount: 0 });
    return;
  }

  const [conv] = await db.insert(conversationsTable).values({ user1Id, user2Id }).returning();
  const participant = await getConversationParticipant(conv, currentUserId);
  res.status(201).json({ id: conv.id, participant, lastMessage: null, lastMessageAt: null, unreadCount: 0 });
});

export default router;
