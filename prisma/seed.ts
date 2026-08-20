import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";
import path from "path";
import { pathToFileURL } from "url";

const dbPath = path.resolve(process.cwd(), "dev.db");
const adapter = new PrismaLibSql({ url: pathToFileURL(dbPath).toString() });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = "demo@notask.app";
  const password = "demo1234";
  const hash = await bcrypt.hash(password, 12);

  let user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    await prisma.user.update({ where: { email }, data: { password: hash } });
    console.log(`✓ Demo user already exists — password reset to: ${password}`);
    return;
  }

  // Create user
  user = await prisma.user.create({
    data: { name: "Demo User", email, password: hash },
  });

  // Create workspace (ownerId required)
  const workspace = await prisma.workspace.create({
    data: {
      name: "Demo Workspace",
      icon: "🏠",
      description: "Your personal workspace",
      ownerId: user.id,
    },
  });

  // Add user as owner member
  await prisma.workspaceMember.create({
    data: { workspaceId: workspace.id, userId: user.id, role: "owner" },
  });

  // Create a welcome page
  await prisma.page.create({
    data: {
      title: "Welcome to Notask",
      icon: "👋",
      workspaceId: workspace.id,
      authorId: user.id,
      content: JSON.stringify({
        type: "doc",
        content: [
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Notask 👋" }] },
          { type: "paragraph", content: [{ type: "text", text: "This is your personal workspace. Start writing, planning, and organizing." }] },
        ],
      }),
    },
  });

  console.log(`✓ Created demo user`);
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
