const prisma = require('../../config/database');

const organizerSelect = { id: true, full_name: true, avatar_path: true };
const eventInclude = {
  organizer: { select: organizerSelect },
  _count: { select: { registrations: { where: { registration_status: 'registered' } } } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.events.findMany({ where, orderBy, skip, take, include: eventInclude }),
    prisma.events.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.events.findUnique({ where: { id }, include: eventInclude });
const create = (data) => prisma.events.create({ data, include: eventInclude });
const update = (id, data) => prisma.events.update({ where: { id }, data, include: eventInclude });
const remove = (id) => prisma.events.delete({ where: { id } });

// ---- registrations -------------------------------------------------

const transaction = (fn) => prisma.$transaction(fn, { maxWait: 5000, timeout: 10000 });

// Locks the event row until the transaction ends, so two students cannot
// take the last seat at the same moment.
const lockEvent = async (id, db = prisma) => {
  const rows = await db.$queryRaw`SELECT id FROM events WHERE id = ${id}::uuid FOR UPDATE`;
  if (rows.length === 0) return null;
  return db.events.findUnique({ where: { id } });
};

const findRegistration = (eventId, studentId, db = prisma) =>
  db.event_registrations.findUnique({
    where: { event_id_student_id: { event_id: eventId, student_id: studentId } },
  });

const countRegistered = (eventId, db = prisma) =>
  db.event_registrations.count({ where: { event_id: eventId, registration_status: 'registered' } });

const createRegistration = (data, db = prisma) => db.event_registrations.create({ data });

const setRegistrationStatus = (id, registration_status, db = prisma) =>
  db.event_registrations.update({ where: { id }, data: { registration_status } });

const findRegistrationsForEvent = async ({ where, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.event_registrations.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'asc' }],
      include: {
        student: {
          select: { id: true, full_name: true, avatar_path: true, department: true, faculty: true, level: true },
        },
      },
    }),
    prisma.event_registrations.count({ where }),
  ]);
  return { items, total };
};

const findRegistrationsForStudent = async ({ where, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.event_registrations.findMany({
      where,
      skip,
      take,
      orderBy: [{ created_at: 'desc' }],
      include: {
        event: {
          select: { id: true, title: true, venue: true, start_date: true, end_date: true, status: true },
        },
      },
    }),
    prisma.event_registrations.count({ where }),
  ]);
  return { items, total };
};

module.exports = {
  findMany,
  findById,
  create,
  update,
  remove,
  transaction,
  lockEvent,
  findRegistration,
  countRegistered,
  createRegistration,
  setRegistrationStatus,
  findRegistrationsForEvent,
  findRegistrationsForStudent,
};