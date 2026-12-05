const repository = require('./events.repository');
const ApiError = require('../../utils/ApiError');

// Cancelled events stay visible so registered students can see the cancellation.
const PUBLIC_STATUSES = ['published', 'cancelled'];

const isAdmin = (user) => user.roles.includes('admin');

// Students see events from their own university, plus events with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const withCounts = (event) => {
  const { _count, ...rest } = event;
  const registered = _count.registrations;
  return {
    ...rest,
    registered_count: registered,
    spots_left: event.capacity == null ? null : Math.max(event.capacity - registered, 0),
  };
};

// An event has ended once its end date (or its start date, if no end date) has passed.
const hasEnded = (event) => (event.end_date || event.start_date) < new Date();

const contains = (field, value) => ({ [field]: { contains: value, mode: 'insensitive' } });

const buildBrowseWhere = (user, q) => {
  const now = new Date();
  const and = [universityScope(user)];
  const when = q.when || 'upcoming';

  if (when === 'upcoming') {
    and.push({ OR: [{ end_date: { gte: now } }, { end_date: null, start_date: { gte: now } }] });
  } else if (when === 'past') {
    and.push({ OR: [{ end_date: { lt: now } }, { end_date: null, start_date: { lt: now } }] });
  }
  if (q.from) and.push({ start_date: { gte: new Date(q.from) } });
  if (q.to) and.push({ start_date: { lte: new Date(q.to) } });
  if (q.search) {
    and.push({
      OR: [contains('title', q.search), contains('description', q.search), contains('venue', q.search)],
    });
  }
  return { status: 'published', AND: and };
};

const list = async (user, query, { skip, limit }) => {
  const when = query.when || 'upcoming';
  const direction = query.sort ? (query.sort === 'latest' ? 'desc' : 'asc') : when === 'past' ? 'desc' : 'asc';
  const { items, total } = await repository.findMany({
    where: buildBrowseWhere(user, query),
    orderBy: [{ start_date: direction }],
    skip,
    take: limit,
  });
  return { items: items.map(withCounts), total };
};

const getById = async (user, id) => {
  const event = await repository.findById(id);
  if (!event) throw new ApiError(404, 'Event not found');
  if (!PUBLIC_STATUSES.includes(event.status) && event.organizer_id !== user.id && !isAdmin(user)) {
    throw new ApiError(404, 'Event not found');
  }
  const registration = await repository.findRegistration(id, user.id);
  return {
    ...withCounts(event),
    is_registered: Boolean(registration && registration.registration_status === 'registered'),
  };
};

const getOwnedEvent = async (user, id) => {
  const event = await repository.findById(id);
  if (!event) throw new ApiError(404, 'Event not found');
  if (event.organizer_id !== user.id) throw new ApiError(403, 'You can only modify your own events');
  return event;
};

const createEvent = async (user, input) => {
  // organizer_id and university_id come from the verified user, never the request body.
  const event = await repository.create({
    ...input,
    organizer_id: user.id,
    university_id: user.university_id || null,
    status: input.status || 'published',
  });
  return withCounts(event);
};

const updateEvent = async (user, id, input) => {
  const event = await getOwnedEvent(user, id);

  const nextStart = input.start_date || event.start_date;
  const nextEnd = input.end_date !== undefined ? input.end_date : event.end_date;
  if (nextEnd && nextEnd < nextStart) {
    throw new ApiError(422, 'Validation failed', [
      { field: 'end_date', message: 'End date cannot be before the start date' },
    ]);
  }

  if (input.capacity != null) {
    const registered = await repository.countRegistered(id);
    if (input.capacity < registered) {
      throw new ApiError(409, 'Capacity cannot be lower than the ' + registered + ' students already registered');
    }
  }

  const updated = await repository.update(id, input);
  return withCounts(updated);
};

const deleteEvent = async (user, id) => {
  await getOwnedEvent(user, id);
  await repository.remove(id);
};

const register = (user, eventId) =>
  repository.transaction(async (tx) => {
    const event = await repository.lockEvent(eventId, tx);
    if (!event || (!PUBLIC_STATUSES.includes(event.status) && event.organizer_id !== user.id)) {
      throw new ApiError(404, 'Event not found');
    }
    if (event.status !== 'published') throw new ApiError(409, 'Registration is closed for this event');
    if (hasEnded(event)) throw new ApiError(409, 'This event has already ended');

    const existing = await repository.findRegistration(eventId, user.id, tx);
    if (existing && existing.registration_status === 'registered') {
      throw new ApiError(409, 'You are already registered for this event');
    }

    if (event.capacity != null) {
      const registered = await repository.countRegistered(eventId, tx);
      if (registered >= event.capacity) throw new ApiError(409, 'This event is full');
    }

    // A student who cancelled earlier is re-activated instead of creating a duplicate row.
    return existing
      ? repository.setRegistrationStatus(existing.id, 'registered', tx)
      : repository.createRegistration({ event_id: eventId, student_id: user.id }, tx);
  });

const cancelRegistration = async (user, eventId) => {
  const existing = await repository.findRegistration(eventId, user.id);
  if (!existing) throw new ApiError(404, 'You are not registered for this event');
  if (existing.registration_status === 'cancelled') {
    throw new ApiError(409, 'Your registration is already cancelled');
  }
  return repository.setRegistrationStatus(existing.id, 'cancelled');
};

const listRegistrations = async (user, eventId, query, { skip, limit }) => {
  const event = await repository.findById(eventId);
  if (!event) throw new ApiError(404, 'Event not found');
  if (event.organizer_id !== user.id && !isAdmin(user)) {
    throw new ApiError(403, 'Only the event organizer can view registrations');
  }
  const where = { event_id: eventId };
  if (query.status) where.registration_status = query.status;
  return repository.findRegistrationsForEvent({ where, skip, take: limit });
};

const listMyRegistrations = (user, query, { skip, limit }) => {
  const where = { student_id: user.id };
  if (query.status) where.registration_status = query.status;
  return repository.findRegistrationsForStudent({ where, skip, take: limit });
};

module.exports = {
  list,
  getById,
  createEvent,
  updateEvent,
  deleteEvent,
  register,
  cancelRegistration,
  listRegistrations,
  listMyRegistrations,
};