const prisma = require('../../config/database');
const notificationsService = require('../notifications/notifications.service');
// Only the student fields an admin needs to see
const studentSelect = {
  id: true,
  full_name: true,
  email: true,
  department: true,
  level: true,
  university_id: true,
};

const create = (data) => prisma.verification_requests.create({ data });

const findLatestByStudent = (studentId) =>
  prisma.verification_requests.findFirst({
    where: { student_id: studentId },
    orderBy: { created_at: 'desc' },
  });

// A student may not submit again while a request is pending or already approved
const findPendingOrApproved = (studentId) =>
  prisma.verification_requests.findFirst({
    where: { student_id: studentId, status: { in: ['pending', 'approved'] } },
  });

const findById = (id) =>
  prisma.verification_requests.findUnique({
    where: { id },
    include: { student: { select: studentSelect } },
  });

const list = async (where, skip, take) => {
  const [items, total] = await Promise.all([
    prisma.verification_requests.findMany({
      where,
      include: { student: { select: studentSelect } },
      orderBy: { created_at: 'desc' },
      skip,
      take,
    }),
    prisma.verification_requests.count({ where }),
  ]);
  return { items, total };
};

// Updates the request and notifies the student in ONE transaction.
// Only a request that is still "pending" can be reviewed. Returns null if it was already reviewed.
// Updates the request and notifies the student in ONE transaction.
// Only a request that is still "pending" can be reviewed. Returns null if it was already reviewed.
const review = (id, data, notification) =>
  prisma.$transaction(async (tx) => {
    const result = await tx.verification_requests.updateMany({
      where: { id, status: 'pending' },
      data,
    });
    if (result.count === 0) return null;

    await notificationsService.notify(notification, tx);
    return tx.verification_requests.findUnique({ where: { id } });
  });

module.exports = { create, findLatestByStudent, findPendingOrApproved, findById, list, review };