const prisma = require('../../config/database');

const list = async (where, skip, take) => {
  const [items, total] = await Promise.all([
    prisma.campus_locations.findMany({ where, orderBy: { name: 'asc' }, skip, take }),
    prisma.campus_locations.count({ where }),
  ]);
  return { items, total };
};

const findOne = (where) => prisma.campus_locations.findFirst({ where });

const create = (data) => prisma.campus_locations.create({ data });

const update = (id, data) => prisma.campus_locations.update({ where: { id }, data });

const remove = (id) => prisma.campus_locations.delete({ where: { id } });

module.exports = { list, findOne, create, update, remove };
