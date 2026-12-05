const prisma = require('../../config/database');

// Only public student fields are returned (no email or phone).
const include = {
  student: {
    select: { id: true, full_name: true, avatar_path: true, department: true, faculty: true, level: true },
  },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.roommate_listings.findMany({ where, orderBy, skip, take, include }),
    prisma.roommate_listings.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.roommate_listings.findUnique({ where: { id }, include });
const findActiveByStudent = (studentId) =>
  prisma.roommate_listings.findFirst({ where: { student_id: studentId, status: 'active' } });
const create = (data) => prisma.roommate_listings.create({ data, include });
const update = (id, data) => prisma.roommate_listings.update({ where: { id }, data, include });
const remove = (id) => prisma.roommate_listings.delete({ where: { id } });

module.exports = { findMany, findById, findActiveByStudent, create, update, remove };