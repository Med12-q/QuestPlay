import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, postsTable, followsTable, notificationsTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { UpdateProfileBody } from "@workspace/api-zod";

const router = Router();

async function getUserSummary(user: any, currentUserId?: number) {
  const [[followers]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followingId, user.id)),
  ]);
  let isFollowing = false;
  if (currentUserId && currentUserId !== user.id) {
    const [follow] = await db.select().from(followsTable).where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, user.id)));
    isFollowing = !!follow;
  }
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl ?? null,
    isVerified: user.isVerified,
    isFollowing,
    followersCount: Number(followers.count),
  };
}

router.get("/users/me/saved", requireAuth, async (req, res) => {
  const { savedPostsTable, likesTable, commentsTable } = await import("@workspace/db");
  const userId = req.session.userId!;
  const saved = await db.select().from(savedPostsTable).where(eq(savedPostsTable.userId, userId)).orderBy(desc(savedPostsTable.createdAt));

  const posts = await Promise.all(saved.map(async (s) => {
    const [post] = await db.select().from(postsTable).where(eq(postsTable.id, s.postId));
    if (!post) return null;
    const [[likes], [comments], [author]] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, post.id)),
      db.select({ count: sql<number>`count(*)` }).from(commentsTable).where(eq(commentsTable.postId, post.id)),
      db.select().from(usersTable).where(eq(usersTable.id, post.authorId)),
    ]);
    return {
      id: post.id, imageUrl: post.imageUrl, caption: post.caption ?? null, location: post.location ?? null,
      likesCount: Number(likes.count), commentsCount: Number(comments.count),
      isLiked: false, isSaved: true,
      author: await getUserSummary(author, userId),
      createdAt: post.createdAt.toISOString(),
    };
  }));

  const filtered = posts.filter(Boolean);
  res.json({ posts: filtered, total: filtered.length, page: 1, hasMore: false });
});

router.patch("/users/me/profile", requireAuth, async (req, res) => {
  const parse = UpdateProfileBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: "Validation error" }); return; }

  const [user] = await db.update(usersTable).set({ ...parse.data, updatedAt: new Date() }).where(eq(usersTable.id, req.session.userId!)).returning();

  const [[posts], [followers], [following]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(postsTable).where(eq(postsTable.authorId, user.id)),
    db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followingId, user.id)),
    db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followerId, user.id)),
  ]);

  res.json({
    id: user.id, username: user.username, displayName: user.displayName, email: user.email,
    bio: user.bio ?? null, avatarUrl: user.avatarUrl ?? null, websiteUrl: user.websiteUrl ?? null,
    isVerified: user.isVerified, postsCount: Number(posts.count),
    followersCount: Number(followers.count), followingCount: Number(following.count),
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/users/:username", async (req, res) => {
  const { username } = req.params;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const [[posts], [followers], [following]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(postsTable).where(eq(postsTable.authorId, user.id)),
    db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followingId, user.id)),
    db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followerId, user.id)),
  ]);

  const currentUserId = req.session.userId;
  let isFollowing = false;
  if (currentUserId && currentUserId !== user.id) {
    const [follow] = await db.select().from(followsTable).where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, user.id)));
    isFollowing = !!follow;
  }

  res.json({
    id: user.id, username: user.username, displayName: user.displayName,
    bio: user.bio ?? null, avatarUrl: user.avatarUrl ?? null, websiteUrl: user.websiteUrl ?? null,
    isVerified: user.isVerified, postsCount: Number(posts.count),
    followersCount: Number(followers.count), followingCount: Number(following.count),
    isFollowing, isOwnProfile: currentUserId === user.id,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/users/:username/posts", async (req, res) => {
  const { username } = req.params;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  const { likesTable, commentsTable } = await import("@workspace/db");
  const posts = await db.select().from(postsTable).where(eq(postsTable.authorId, user.id)).orderBy(desc(postsTable.createdAt)).limit(limit).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(postsTable).where(eq(postsTable.authorId, user.id));

  const formatted = await Promise.all(posts.map(async (p) => {
    const [[likes], [comments]] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, p.id)),
      db.select({ count: sql<number>`count(*)` }).from(commentsTable).where(eq(commentsTable.postId, p.id)),
    ]);
    return {
      id: p.id, imageUrl: p.imageUrl, caption: p.caption ?? null, location: p.location ?? null,
      likesCount: Number(likes.count), commentsCount: Number(comments.count),
      isLiked: false, isSaved: false,
      author: await getUserSummary(user, req.session.userId),
      createdAt: p.createdAt.toISOString(),
    };
  }));

  res.json({ posts: formatted, total: Number(count), page, hasMore: offset + limit < Number(count) });
});

router.get("/users/:username/followers", async (req, res) => {
  const { username } = req.params;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const followers = await db.select({ followerId: followsTable.followerId }).from(followsTable).where(eq(followsTable.followingId, user.id));
  const result = await Promise.all(followers.map(async (f) => {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, f.followerId));
    return getUserSummary(u, req.session.userId);
  }));
  res.json(result);
});

router.get("/users/:username/following", async (req, res) => {
  const { username } = req.params;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const following = await db.select({ followingId: followsTable.followingId }).from(followsTable).where(eq(followsTable.followerId, user.id));
  const result = await Promise.all(following.map(async (f) => {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, f.followingId));
    return getUserSummary(u, req.session.userId);
  }));
  res.json(result);
});

router.post("/users/:username/follow", requireAuth, async (req, res) => {
  const { username } = req.params;
  const currentUserId = req.session.userId!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  if (user.id === currentUserId) { res.status(400).json({ error: "Cannot follow yourself" }); return; }

  const [existing] = await db.select().from(followsTable).where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, user.id)));

  let following: boolean;
  if (existing) {
    await db.delete(followsTable).where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, user.id)));
    following = false;
  } else {
    await db.insert(followsTable).values({ followerId: currentUserId, followingId: user.id });
    following = true;
    await db.insert(notificationsTable).values({ type: "follow", recipientId: user.id, actorId: currentUserId }).onConflictDoNothing();
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followingId, user.id));
  res.json({ following, followersCount: Number(count) });
});

export default router;
