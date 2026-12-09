import { NextResponse } from "next/server";
import { z } from "zod";
import { assertPermission, getCurrentActor } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { authErrorResponse, readJsonBody } from "@/lib/auth/http";
import { connectToMongoDB } from "@/lib/db/mongodb";
import { prisma } from "@/lib/db/client";
import { UserProspect, UserInterest } from "@/modules/accounts/models";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertPermission(await getCurrentActor(), "admin:view_users");
    await connectToMongoDB();
    const { id } = await context.params;
    const lead = await UserProspect.findById(id).lean();
    if (!lead)
      return NextResponse.json({ message: "Lead not found" }, { status: 404 });
    return NextResponse.json(
      {
        lead,
        assignees: await prisma.user.findMany({
          where: {
            status: "ACTIVE",
            deletedAt: null,
            roleAssignments: {
              some: {
                status: "ACTIVE",
                role: { in: ["ADMIN", "SUPER_ADMIN", "SUPPORT_STAFF"] },
              },
            },
          },
          select: { id: true, fullName: true },
          take: 100,
        }),
        activity: await UserInterest.find({ userId: id })
          .sort({ createdAt: -1 })
          .limit(100)
          .lean(),
        enquiries: await prisma.enquiry.findMany({
          where: { senderId: id },
          take: 30,
          orderBy: { createdAt: "desc" },
          select: { id: true, propertyId: true, status: true, createdAt: true },
        }),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return authErrorResponse(error);
  }
}
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const actor = await getCurrentActor();
    assertPermission(actor, "admin:manage_users");
    const input = z
      .object({
        status: z
          .enum(["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "INACTIVE"])
          .optional(),
        note: z.string().trim().min(1).max(2000).optional(),
        assignedToUserId: z.string().cuid().nullable().optional(),
      })
      .strict()
      .parse(await readJsonBody(request));
    if (
      input.assignedToUserId &&
      !(await prisma.roleAssignment.findFirst({
        where: {
          userId: input.assignedToUserId,
          status: "ACTIVE",
          role: { in: ["ADMIN", "SUPER_ADMIN", "SUPPORT_STAFF"] },
          user: { status: "ACTIVE", deletedAt: null },
        },
        select: { id: true },
      }))
    )
      return NextResponse.json(
        { message: "Assign leads only to authorized internal staff." },
        { status: 400 },
      );
    await connectToMongoDB();
    const { id } = await context.params;
    const lead = await UserProspect.findByIdAndUpdate(
      id,
      {
        ...(input.status || input.assignedToUserId !== undefined
          ? {
              $set: {
                ...(input.status ? { status: input.status } : {}),
                ...(input.assignedToUserId !== undefined
                  ? { assignedToUserId: input.assignedToUserId }
                  : {}),
              },
            }
          : {}),
        ...(input.note ? { $push: { notes: input.note } } : {}),
      },
      { returnDocument: "after" },
    ).lean();
    if (!lead)
      return NextResponse.json({ message: "Lead not found" }, { status: 404 });
    await prisma.auditLog.create({
      data: {
        actorId: actor.userId!,
        action: "lead.potential.updated",
        entityType: "UserProspect",
        entityId: id,
        nextState: {
          status: input.status,
          noteAdded: Boolean(input.note),
          assignedToUserId: input.assignedToUserId,
        },
      },
    });
    return NextResponse.json({ saved: true });
  } catch (error) {
    return authErrorResponse(error);
  }
}
