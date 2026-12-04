const service = require('./events.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const registrationData = (r) => ({
  event_id: r.event_id,
  student_id: r.student_id,
  registration_status: r.registration_status,
});

const list = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.list(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Events retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getById = async (req, res) => {
  const event = await service.getById(req.user, req.params.id);
  sendSuccess(res, { message: 'Event retrieved successfully', data: event });
};

const create = async (req, res) => {
  const event = await service.createEvent(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Event created successfully', data: event });
};

const update = async (req, res) => {
  const event = await service.updateEvent(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Event updated successfully', data: event });
};

const remove = async (req, res) => {
  await service.deleteEvent(req.user, req.params.id);
  sendSuccess(res, { message: 'Event deleted successfully' });
};

const register = async (req, res) => {
  const registration = await service.register(req.user, req.params.id);
  sendSuccess(res, { statusCode: 201, message: 'Registration successful', data: registrationData(registration) });
};

const cancelRegistration = async (req, res) => {
  const registration = await service.cancelRegistration(req.user, req.params.id);
  sendSuccess(res, { message: 'Registration cancelled successfully', data: registrationData(registration) });
};

const listRegistrations = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listRegistrations(req.user, req.params.id, req.query, { skip, limit });
  sendSuccess(res, { message: 'Registrations retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const myRegistrations = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listMyRegistrations(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Your registrations retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  register,
  cancelRegistration,
  listRegistrations,
  myRegistrations,
};