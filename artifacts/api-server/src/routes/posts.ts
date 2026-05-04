import { Router } from "express";
import { db } from "@workspace/db";
import { postsTable, likesTable, savedPostsTable, commentsTable, usersTable, followsTable, notificationsTable } from "@workspace/db";
import { eq, desc, sql, and, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { CreatePostBody, CreateCommentBody } from "@workspace/api-zod";

const router = Router();

async function formatPost(post: any, userId: number | undefined) {
  const [[likes], [saves], [comments], [author]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, post.id)),
    db.select({ count: sql<number>`count(*)` }).from(savedPostsTable).where(eq(savedPostsTable.postId, post.id)),
    db.select({ count: sql<number>`count(*)` }).from(commentsTable).where(eq(commentsTable.postId, post.id)),
    db.select().from(usersTable).where(eq(usersTable.id, post.authorId)),
  ]);

  let isLiked = false;
  let isSaved = false;
  let isFollowing = false;

  if (userId) {
    const [like] = await db.select().from(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.postId, post.id)));
    const [saved] = await db.select().from(savedPostsTable).where(and(eq(savedPostsTable.userId, userId), eq(savedPostsTable.postId, post.id)));
    isLiked = !!like;
    isSaved = !!saved;
    if (author) {
      const [follow] = await db.select().from(followsTable).where(and(eq(followsTable.followerId, userId), eq(followsTable.followingId, author.id)));
      isFollowing = !!follow;
    }
  }

  return {
    id: post.id,
    imageUrl: post.imageUrl,
    caption: post.caption ?? null,
    location: post.location ?? null,
    likesCount: Number(likes.count),
    commentsCount: Number(comments.count),
    isLiked,
    isSaved,
    author: {
      id: author.id,
      username: author.username,
      displayName: author.displayName,
      avatarUrl: author.avatarUrl ?? null,
      isVerified: author.isVerified,
      isFollowing,
      followersCount: 0,
    },
    createdAt: post.createdAt.toISOString(),
  };
}

async function formatPosts(posts: any[], userId: number | undefined) {
  return Promise.all(posts.map((p) => formatPost(p, userId)));
}

router.get("/posts/feed", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  const followingIds = await db.select({ id: followsTable.followingId }).from(followsTable).where(eq(followsTable.followerId, userId));
  const ids = [...followingIds.map((f) => f.id), userId];

  const posts = await db.select().from(postsTable).where(inArray(postsTable.authorId, ids)).orderBy(desc(postsTable.createdAt)).limit(limit).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(postsTable).where(inArray(postsTable.authorId, ids));

  const formatted = await formatPosts(posts, userId);
  res.json({ posts: formatted, total: Number(count), page, hasMore: offset + limit < Number(count) });
});

router.get("/posts", async (req, res) => {
  const userId = req.session.userId;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  const posts = await db.select().from(postsTable).orderBy(desc(postsTable.createdAt)).limit(limit).offset(offset);
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(postsTable);

  const formatted = await formatPosts(posts, userId);
  res.json({ posts: formatted, total: Number(count), page, hasMore: offset + limit < Number(count) });
});

router.post("/posts", requireAuth, async (req, res) => {
  const parse = CreatePostBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Validation error", message: parse.error.message });
    return;
  }
  const { imageUrl, caption, location } = parse.data;
  const [post] = await db.insert(postsTable).values({ imageUrl, caption, location, authorId: req.session.userId! }).returning();
  const formatted = await formatPost(post, req.session.userId);
  res.status(201).json(formatted);
});

router.get("/posts/:postId", async (req, res) => {
  const postId = Number(req.params.postId);
  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId));
  if (!post) { res.status(404).json({ error: "Not found" }); return; }
  const formatted = await formatPost(post, req.session.userId);
  res.json(formatted);
});

router.delete("/posts/:postId", requireAuth, async (req, res) => {
  const postId = Number(req.params.postId);
  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId));
  if (!post || post.authorId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  await db.delete(postsTable).where(eq(postsTable.id, postId));
  res.json({ success: true, message: "Post deleted" });
});

router.post("/posts/:postId/like", requireAuth, async (req, res) => {
  const postId = Number(req.params.postId);
  const userId = req.session.userId!;
  const [existing] = await db.select().from(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.postId, postId)));

  let liked: boolean;
  if (existing) {
    await db.delete(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.postId, postId)));
    liked = false;
  } else {
    await db.insert(likesTable).values({ userId, postId });
    liked = true;
    // Notify post author
    const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId));
    if (post && post.authorId !== userId) {
      await db.insert(notificationsTable).values({ type: "like", recipientId: post.authorId, actorId: userId, postId }).onConflictDoNothing();
    }
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, postId));
  res.json({ liked, likesCount: Number(count) });
});

router.post("/posts/:postId/save", requireAuth, async (req, res) => {
  const postId = Number(req.params.postId);
  const userId = req.session.userId!;
  const [existing] = await db.select().from(savedPostsTable).where(and(eq(savedPostsTable.userId, userId), eq(savedPostsTable.postId, postId)));

  if (existing) {
    await db.delete(savedPostsTable).where(and(eq(savedPostsTable.userId, userId), eq(savedPostsTable.postId, postId)));
    res.json({ saved: false });
  } else {
    await db.insert(savedPostsTable).values({ userId, postId });
    res.json({ saved: true });
  }
});

// Comments
router.get("/posts/:postId/comments", async (req, res) => {
  const postId = Number(req.params.postId);
  const comments = await db.select().from(commentsTable).where(eq(commentsTable.postId, postId)).orderBy(desc(commentsTable.createdAt));

  const formatted = await Promise.all(comments.map(async (c) => {
    const [author] = await db.select().from(usersTable).where(eq(usersTable.id, c.authorId));
    return {
      id: c.id,
      content: c.content,
      createdAt: c.createdAt.toISOString(),
      author: { id: author.id, username: author.username, displayName: author.displayName, avatarUrl: author.avatarUrl ?? null, isVerified: author.isVerified, isFollowing: false, followersCount: 0 },
    };
  }));
  res.json(formatted);
});

router.post("/posts/:postId/comments", requireAuth, async (req, res) => {
  const postId = Number(req.params.postId);
  const parse = CreateCommentBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: "Validation error" }); return; }

  const [comment] = await db.insert(commentsTable).values({ content: parse.data.content, authorId: req.session.userId!, postId }).returning();
  const [author] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId!));

  // Notify post author
  const [post] = await db.select().from(postsTable).where(eq(postsTable.id, postId));
  if (post && post.authorId !== req.session.userId) {
    await db.insert(notificationsTable).values({ type: "comment", recipientId: post.authorId, actorId: req.session.userId!, postId, commentContent: parse.data.content }).onConflictDoNothing();
  }

  res.status(201).json({
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    author: { id: author.id, username: author.username, displayName: author.displayName, avatarUrl: author.avatarUrl ?? null, isVerified: author.isVerified, isFollowing: false, followersCount: 0 },
  });
});

router.delete("/comments/:commentId", requireAuth, async (req, res) => {
  const commentId = Number(req.params.commentId);
  const [comment] = await db.select().from(commentsTable).where(eq(commentsTable.id, commentId));
  if (!comment || comment.authorId !== req.session.userId) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  await db.delete(commentsTable).where(eq(commentsTable.id, commentId));
  res.json({ success: true, message: "Comment deleted" });
});

export default router;
