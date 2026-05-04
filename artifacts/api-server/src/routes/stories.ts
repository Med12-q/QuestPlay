import { Router } from "express";
import { db } from "@workspace/db";
import { storiesTable, storyViewsTable, usersTable, followsTable } from "@workspace/db";
import { eq, and, sql, gt, desc, inArray } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { CreateStoryBody } from "@workspace/api-zod";

const router = Router();

async function formatStory(story: any, currentUserId?: number) {
  const [author] = await db.select().from(usersTable).where(eq(usersTable.id, story.authorId));
  const [{ count: viewsCount }] = await db.select({ count: sql<number>`count(*)` }).from(storyViewsTable).where(eq(storyViewsTable.storyId, story.id));
  let isViewed = false;
  if (currentUserId) {
    const [view] = await db.select().from(storyViewsTable).where(and(eq(storyViewsTable.storyId, story.id), eq(storyViewsTable.userId, currentUserId)));
    isViewed = !!view;
  }
  return {
    id: story.id,
    mediaUrl: story.mediaUrl,
    mediaType: story.mediaType,
    caption: story.caption ?? null,
    viewsCount: Number(viewsCount),
    isViewed,
    expiresAt: story.expiresAt.toISOString(),
    createdAt: story.createdAt.toISOString(),
    author: { id: author.id, username: author.username, displayName: author.displayName, avatarUrl: author.avatarUrl ?? null, isVerified: author.isVerified, isFollowing: false, followersCount: 0 },
  };
}

router.get("/stories", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const now = new Date();

  const followingIds = await db.select({ id: followsTable.followingId }).from(followsTable).where(eq(followsTable.followerId, userId));
  const ids = [...followingIds.map((f) => f.id), userId];

  const stories = await db.select().from(storiesTable)
    .where(and(inArray(storiesTable.authorId, ids), gt(storiesTable.expiresAt, now)))
    .orderBy(desc(storiesTable.createdAt));

  // Group by author
  const groups = new Map<number, any[]>();
  for (const story of stories) {
    if (!groups.has(story.authorId)) groups.set(story.authorId, []);
    groups.get(story.authorId)!.push(story);
  }

  const result = await Promise.all([...groups.entries()].map(async ([authorId, authorStories]) => {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authorId));
    const formattedStories = await Promise.all(authorStories.map((s) => formatStory(s, userId)));
    const hasUnviewed = formattedStories.some((s) => !s.isViewed);
    return {
      user: { id: user.id, username: user.username, displayName: user.displayName, avatarUrl: user.avatarUrl ?? null, isVerified: user.isVerified, isFollowing: authorId !== userId, followersCount: 0 },
      stories: formattedStories,
      hasUnviewed,
    };
  }));

  res.json(result);
});

router.post("/stories", requireAuth, async (req, res) => {
  const parse = CreateStoryBody.safeParse(req.body);
  if (!parse.success) { res.status(400).json({ error: "Validation error" }); return; }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  const [story] = await db.insert(storiesTable).values({ ...parse.data, authorId: req.session.userId!, expiresAt }).returning();
  const formatted = await formatStory(story, req.session.userId);
  res.status(201).json(formatted);
});

router.post("/stories/:storyId/view", requireAuth, async (req, res) => {
  const storyId = Number(req.params.storyId);
  const userId = req.session.userId!;
  await db.insert(storyViewsTable).values({ storyId, userId }).onConflictDoNothing();
  res.json({ success: true, message: "Story viewed" });
});

export default router;
