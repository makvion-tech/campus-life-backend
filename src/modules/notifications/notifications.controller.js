const service = require('./notifications.service');
const { sendSuccess } = require('../../utils/ApiResponse');

const list = async (req, res) => {
  const { items, meta } = await service.list(req.user, req.query);
  sendSuccess(res, { message: 'Notifications retrieved successfully', data: items, meta });
};

const unreadCount = async (req, res) => {
  const data = await service.unreadCount(req.user);
  sendSuccess(res, { message: 'Unread count retrieved successfully', data });
};

const markRead = async (req, res) => {
  const data = await service.markRead(req.user, req.params.id);
  sendSuccess(res, { message: 'Notification marked as read', data });
};

const markAllRead = async (req, res) => {
  const data = await service.markAllRead(req.user);
  sendSuccess(res, { message: 'All notifications marked as read', data });
};

const getPreferences = async (req, res) => {
  const data = await service.getPreferences(req.user);
  sendSuccess(res, { message: 'Notification preferences retrieved successfully', data });
};

const updatePreferences = async (req, res) => {
  const data = await service.updatePreferences(req.user, req.body.preferences);
  sendSuccess(res, { message: 'Notification preferences updated successfully', data });
};

module.exports = { list, unreadCount, markRead, markAllRead, getPreferences, updatePreferences };
