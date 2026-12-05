const repository = require('./marketplace.repository');
const ApiError = require('../../utils/ApiError');

const PUBLIC_STATUSES = ['active', 'sold'];

const buildOrderBy = (sort) => {
  switch (sort) {
    case 'oldest':
      return [{ created_at: 'asc' }];
    case 'price_asc':
      return [{ price: 'asc' }, { created_at: 'desc' }];
    case 'price_desc':
      return [{ price: 'desc' }, { created_at: 'desc' }];
    default:
      return [{ created_at: 'desc' }];
  }
};

const buildBrowseWhere = (q) => {
  const where = { status: 'active' };
  if (q.category) where.category = { equals: q.category, mode: 'insensitive' };
  if (q.listing_type) where.listing_type = q.listing_type;
  if (q.condition) where.condition = q.condition;
  if (q.min_price !== undefined || q.max_price !== undefined) {
    where.price = {};
    if (q.min_price !== undefined) where.price.gte = Number(q.min_price);
    if (q.max_price !== undefined) where.price.lte = Number(q.max_price);
  }
  if (q.search) {
    where.OR = [
      { title: { contains: q.search, mode: 'insensitive' } },
      { description: { contains: q.search, mode: 'insensitive' } },
    ];
  }
  return where;
};

const list = (query, { skip, limit }) =>
  repository.findMany({
    where: buildBrowseWhere(query),
    orderBy: buildOrderBy(query.sort),
    skip,
    take: limit,
  });

// Every status is shown here, because these are the user's own listings.
const listMine = (user, query, { skip, limit }) => {
  const where = { seller_id: user.id };
  if (query.status) where.status = query.status;
  return repository.findMany({ where, orderBy: [{ created_at: 'desc' }], skip, take: limit });
};

const getById = async (user, id) => {
  const listing = await repository.findById(id);
  if (!listing) throw new ApiError(404, 'Listing not found');

  const isOwner = listing.seller_id === user.id;
  const isAdmin = user.roles.includes('admin');
  if (!PUBLIC_STATUSES.includes(listing.status) && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Listing not found');
  }
  return listing;
};

// Loads a listing and makes sure the current user owns it.
const getOwnedListing = async (user, id) => {
  const listing = await repository.findById(id);
  if (!listing) throw new ApiError(404, 'Listing not found');
  if (listing.seller_id !== user.id) {
    throw new ApiError(403, 'You can only modify your own listings');
  }
  if (listing.status === 'hidden') {
    throw new ApiError(403, 'This listing has been hidden by moderators');
  }
  return listing;
};

const priceError = () =>
  new ApiError(422, 'Validation failed', [
    { field: 'price', message: 'Price is required for sale and rent listings' },
  ]);

const createListing = async (user, input) =>
  // seller_id always comes from the verified user, never from the request body.
  repository.create({ ...input, seller_id: user.id, status: 'active' });

const updateListing = async (user, id, input) => {
  const listing = await getOwnedListing(user, id);

  const nextType = input.listing_type ?? listing.listing_type;
  const nextPrice = input.price !== undefined ? input.price : listing.price;
  if (nextType !== 'exchange' && (nextPrice === null || nextPrice === undefined)) {
    throw priceError();
  }

  return repository.update(id, input);
};

const updateListingStatus = async (user, id, status) => {
  await getOwnedListing(user, id);
  return repository.updateStatus(id, status);
};

const deleteListing = async (user, id) => {
  await getOwnedListing(user, id);
  await repository.remove(id);
};

module.exports = {
  list,
  listMine,
  getById,
  createListing,
  updateListing,
  updateListingStatus,
  deleteListing,
};