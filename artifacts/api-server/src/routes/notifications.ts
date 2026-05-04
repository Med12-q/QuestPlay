import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable, usersTable, postsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/notifications", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const page = Number(req.query.page) || 1;
  const limit = 20;
  const offset = (page - 1) * limit;

  const notifications = await db.select().from(notificationsTable)
    .where(eq(notificationsTable.recipientId, userId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(limit).offset(offset);

  const [{ unreadCount }] = await db.select({ unreadCount: sql<number>`count(*)` }).from(notificationsTable)
    .where(eq(notificationsTable.recipientId, userId));

  const formatted = await Promise.all(notifications.map(async (n) => {
    const [actor] = await db.select().from(usersTable).where(eq(usersTable.id, n.actorId));
    let postImageUrl: string | null = null;
    if (n.postId) {
      const [post] = await db.select().from(postsTable).where(eq(postsTable.id, n.postId));
      postImageUrl = post?.imageUrl ?? null;
    }
    return {
      id: n.id,
      type: n.type,
      isRead: n.isRead,
      actor: { id: actor.id, username: actor.username, displayName: actor.displayName, avatarUrl: actor.avatarUrl ?? null, isVerified: actor.isVerified, isFollowing: false, followersCount: 0 },
      postId: n.postId ?? null,
      postImageUrl,
      commentContent: n.commentContent ?? null,
      createdAt: n.createdAt.toISOString(),
    };
  }));

  res.json({ notifications: formatted, unreadCount: Number(unreadCount), hasMore: offset + limit < notifications.length });
});

router.post("/notifications/read-all", requireAuth, async (req, res) => {
  await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.recipientId, req.session.userId!));
  res.json({ success: true, message: "All notifications marked as read" });
});

router.post("/notifications/:notificationId/read", requireAuth, async (req, res) => {
  const notificationId = Number(req.params.notificationId);
  await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.id, notificationId));
  res.json({ success: true, message: "Notification marked as read" });
});

export default router;
