import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { hashPassword, verifyPassword, requireAuth } from "../lib/auth";
import { RegisterBody, LoginBody } from "@workspace/api-zod";

const router = Router();

function formatUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio ?? null,
    avatarUrl: user.avatarUrl ?? null,
    websiteUrl: user.websiteUrl ?? null,
    isVerified: user.isVerified,
    postsCount: 0,
    followersCount: 0,
    followingCount: 0,
    createdAt: user.createdAt.toISOString(),
  };
}

async function getUserWithCounts(userId: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) return null;

  const result = await db.execute(sql`
    SELECT
      (SELECT COUNT(*) FROM posts WHERE author_id = ${userId}) as posts_count,
      (SELECT COUNT(*) FROM follows WHERE following_id = ${userId}) as followers_count,
      (SELECT COUNT(*) FROM follows WHERE follower_id = ${userId}) as following_count
  `);
  const counts = (result as any).rows?.[0] ?? result[0] ?? {};

  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio ?? null,
    avatarUrl: user.avatarUrl ?? null,
    websiteUrl: user.websiteUrl ?? null,
    isVerified: user.isVerified,
    postsCount: Number((counts as any).posts_count ?? 0),
    followersCount: Number((counts as any).followers_count ?? 0),
    followingCount: Number((counts as any).following_count ?? 0),
    createdAt: user.createdAt.toISOString(),
  };
}

router.post("/auth/register", async (req, res) => {
  const parse = RegisterBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Validation error", message: parse.error.message });
    return;
  }
  const { username, displayName, email, password, bio } = parse.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing) {
    res.status(400).json({ error: "Username taken", message: "This username is already in use" });
    return;
  }

  const [existingEmail] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existingEmail) {
    res.status(400).json({ error: "Email taken", message: "This email is already in use" });
    return;
  }

  const passwordHash = await hashPassword(password);
  const [user] = await db.insert(usersTable).values({ username, displayName, email, passwordHash, bio }).returning();

  req.session.userId = user.id;
  res.status(201).json({ user: formatUser(user), message: "Welcome to SnapQuest Pro!" });
});

router.post("/auth/login", async (req, res) => {
  const parse = LoginBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Validation error", message: parse.error.message });
    return;
  }
  const { username, password } = parse.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials", message: "Username or password is incorrect" });
    return;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials", message: "Username or password is incorrect" });
    return;
  }

  req.session.userId = user.id;
  const userWithCounts = await getUserWithCounts(user.id);
  res.json({ user: userWithCounts, message: "Welcome back!" });
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true, message: "Logged out" });
  });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  const user = await getUserWithCounts(req.session.userId!);
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

export { getUserWithCounts };
export default router;
