const prisma = require('../../config/database');

// Only public seller fields are returned (no email or phone).
const listingInclude = {
  images: { select: { id: true, storage_path: true } },
  seller: { select: { id: true, full_name: true, avatar_path: true } },
};

const findMany = async ({ where, orderBy, skip, take }) => {
  const [items, total] = await prisma.$transaction([
    prisma.marketplace_listings.findMany({ where, orderBy, skip, take, include: listingInclude }),
    prisma.marketplace_listings.count({ where }),
  ]);
  return { items, total };
};

const findById = (id) =>
  prisma.marketplace_listings.findUnique({ where: { id }, include: listingInclude });

// The listing and its images are created in one atomic operation.
const create = ({ images = [], ...data }) =>
  prisma.marketplace_listings.create({
    data: {
      ...data,
      images: { create: images.map((storage_path) => ({ storage_path })) },
    },
    include: listingInclude,
  });

// When "images" is provided, the old images are replaced with the new list.
const update = (id, { images, ...data }) =>
  prisma.marketplace_listings.update({
    where: { id },
    data: {
      ...data,
      ...(images !== undefined && {
        images: {
          deleteMany: {},
          create: images.map((storage_path) => ({ storage_path })),
        },
      }),
    },
    include: listingInclude,
  });

const updateStatus = (id, status) =>
  prisma.marketplace_listings.update({ where: { id }, data: { status }, include: listingInclude });

const remove = (id) => prisma.marketplace_listings.delete({ where: { id } });

module.exports = { findMany, findById, create, update, updateStatus, remove };