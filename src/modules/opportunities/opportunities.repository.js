const prisma = require('../../config/database');

const include = {
  publisher: { select: { id: true, full_name: true, avatar_path: true } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.opportunities.findMany({ where, orderBy, skip, take, include }),
    prisma.opportunities.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) => prisma.opportunities.findUnique({ where: { id }, include });
const create = (data) => prisma.opportunities.create({ data, include });
const update = (id, data) => prisma.opportunities.update({ where: { id }, data, include });
const remove = (id) => prisma.opportunities.delete({ where: { id } });

module.exports = { findMany, findById, create, update, remove };