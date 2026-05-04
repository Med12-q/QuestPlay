import { Router } from "express";
import { db } from "@workspace/db";
import { postsTable, usersTable, likesTable, commentsTable, savedPostsTable, followsTable } from "@workspace/db";
import { eq, desc, sql, ilike, or, and, ne } from "drizzle-orm";

const router = Router();

async function getUserSummary(user: any, currentUserId?: number) {
  const [{ followersCount }] = await db.select({ followersCount: sql<number>`count(*)` }).from(followsTable).where(eq(followsTable.followingId, user.id));
  let isFollowing = false;
  if (currentUserId && currentUserId !== user.id) {
    const [follow] = await db.select().from(followsTable).where(and(eq(followsTable.followerId, currentUserId), eq(followsTable.followingId, user.id)));
    isFollowing = !!follow;
  }
  return { id: user.id, username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl ?? null, isVerified: user.isVerified, isFollowing, followersCount: Number(followersCount) };
}

async function formatPost(post: any, userId?: number) {
  const [[likes], [comments], [author]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(likesTable).where(eq(likesTable.postId, post.id)),
    db.select({ count: sql<number>`count(*)` }).from(commentsTable).where(eq(commentsTable.postId, post.id)),
    db.select().from(usersTable).where(eq(usersTable.id, post.authorId)),
  ]);
  let isLiked = false, isSaved = false;
  if (userId) {
    const [like] = await db.select().from(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.postId, post.id)));
    const [saved] = await db.select().from(savedPostsTable).where(and(eq(savedPostsTable.userId, userId), eq(savedPostsTable.postId, post.id)));
    isLiked = !!like; isSaved = !!saved;
  }
  return {
    id: post.id, imageUrl: post.imageUrl, caption: post.caption ?? null, location: post.location ?? null,
    likesCount: Number(likes.count), commentsCount: Number(comments.count), isLiked, isSaved,
    author: await getUserSummary(author, userId),
    createdAt: post.createdAt.toISOString(),
  };
}

router.get("/explore/trending", async (req, res) => {
  const userId = req.session.userId;
  const page = Number(req.query.page) || 1;
  const limit = 20;
  const offset = (page - 1) * limit;

  const result = await db.execute(sql`
    SELECT p.*, COUNT(l.id) as likes_count
    FROM posts p
    LEFT JOIN likes l ON l.post_id = p.id
    GROUP BY p.id
    ORDER BY likes_count DESC, p.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `);
  const rows: any[] = (result as any).rows ?? Array.from(result as any) ?? [];

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(postsTable);
  const formatted = await Promise.all(rows.map((p) => formatPost({ ...p, id: p.id, authorId: p.author_id, imageUrl: p.image_url, caption: p.caption, location: p.location, createdAt: new Date(p.created_at) }, userId)));
  res.json({ posts: formatted, total: Number(count), page, hasMore: offset + limit < Number(count) });
});

router.get("/explore/search", async (req, res) => {
  const q = String(req.query.q || "");
  const userId = req.session.userId;
  if (!q) { res.json({ users: [], posts: [] }); return; }

  const users = await db.select().from(usersTable).where(or(ilike(usersTable.username, `%${q}%`), ilike(usersTable.displayName, `%${q}%`))).limit(10);
  const posts = await db.select().from(postsTable).where(ilike(postsTable.caption, `%${q}%`)).orderBy(desc(postsTable.createdAt)).limit(20);

  const formattedUsers = await Promise.all(users.map((u) => getUserSummary(u, userId)));
  const formattedPosts = await Promise.all(posts.map((p) => formatPost(p, userId)));
  res.json({ users: formattedUsers, posts: formattedPosts });
});

router.get("/explore/suggested-users", async (req, res) => {
  const userId = req.session.userId;
  let users;
  if (userId) {
    const followingIds = await db.select({ id: followsTable.followingId }).from(followsTable).where(eq(followsTable.followerId, userId));
    const excludeIds = [...followingIds.map((f) => f.id), userId];
    const result = await db.execute(sql`
      SELECT u.* FROM users u
      WHERE u.id NOT IN (${sql.join(excludeIds.map(id => sql`${id}`), sql`, `)})
      ORDER BY (SELECT COUNT(*) FROM follows WHERE following_id = u.id) DESC
      LIMIT 10
    `);
    users = (result as any).rows ?? Array.from(result as any) ?? [];
  } else {
    const result = await db.execute(sql`
      SELECT u.* FROM users u
      ORDER BY (SELECT COUNT(*) FROM follows WHERE following_id = u.id) DESC
      LIMIT 10
    `);
    users = (result as any).rows ?? Array.from(result as any) ?? [];
  }
  const formatted = await Promise.all((users as any[]).map((u) => getUserSummary({ ...u, id: u.id, avatarUrl: u.avatar_url, displayName: u.display_name, username: u.username, isVerified: u.is_verified }, userId)));
  res.json(formatted);
});

router.get("/explore/stats", async (req, res) => {
  const [totalUsers] = await db.select({ count: sql<number>`count(*)` }).from(usersTable);
  const [totalPosts] = await db.select({ count: sql<number>`count(*)` }).from(postsTable);
  const [totalLikes] = await db.select({ count: sql<number>`count(*)` }).from(likesTable);
  const todayResult = await db.execute(sql`SELECT COUNT(*) as count FROM posts WHERE created_at >= CURRENT_DATE`);
  const todayRows: any[] = (todayResult as any).rows ?? Array.from(todayResult as any) ?? [];
  const postsToday = todayRows[0] ?? {};
  res.json({ totalUsers: Number(totalUsers.count), totalPosts: Number(totalPosts.count), totalLikes: Number(totalLikes.count), postsToday: Number(postsToday.count ?? 0) });
});

export default router;
