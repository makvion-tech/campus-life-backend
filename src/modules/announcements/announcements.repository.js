const prisma = require('../../config/database');

const authorSelect = { id: true, full_name: true };

const list = async (where, skip, take) => {
  const [items, total] = await Promise.all([
    prisma.announcements.findMany({
      where,
      include: { author: { select: authorSelect } },
      orderBy: { published_at: 'desc' },
      skip,
      take,
    }),
    prisma.announcements.count({ where }),
  ]);
  return { items, total };
};

const listByCreated = async (where, skip, take) => {
  const [items, total] = await Promise.all([
    prisma.announcements.findMany({
      where,
      include: { author: { select: authorSelect } },
      orderBy: { created_at: 'desc' },
      skip,
      take,
    }),
    prisma.announcements.count({ where }),
  ]);
  return { items, total };
};

const findOne = (where) =>
  prisma.announcements.findFirst({
    where,
    include: { author: { select: authorSelect } },
  });

const create = (data) => prisma.announcements.create({ data });

const update = (id, data) => prisma.announcements.update({ where: { id }, data });

const remove = (id) => prisma.announcements.delete({ where: { id } });

module.exports = { list, listByCreated, findOne, create, update, remove };