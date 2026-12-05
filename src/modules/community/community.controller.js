const service = require('./community.service');
const { sendSuccess } = require('../../utils/ApiResponse');
const { getPagination, buildMeta } = require('../../utils/pagination');

const feed = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.feed(req.user, req.query, { skip, limit });
  sendSuccess(res, { message: 'Feed retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const getPost = async (req, res) => {
  const post = await service.getPost(req.user, req.params.id);
  sendSuccess(res, { message: 'Post retrieved successfully', data: post });
};

const createPost = async (req, res) => {
  const post = await service.createPost(req.user, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Post created successfully', data: post });
};

const updatePost = async (req, res) => {
  const post = await service.updatePost(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Post updated successfully', data: post });
};

const deletePost = async (req, res) => {
  await service.deletePost(req.user, req.params.id);
  sendSuccess(res, { message: 'Post deleted successfully' });
};

const toggleLike = async (req, res) => {
  const result = await service.toggleLike(req.user, req.params.id);
  sendSuccess(res, { message: result.liked ? 'Post liked' : 'Post unliked', data: result });
};

const listComments = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await service.listComments(req.user, req.params.id, { skip, limit });
  sendSuccess(res, { message: 'Comments retrieved successfully', data: items, meta: buildMeta(page, limit, total) });
};

const addComment = async (req, res) => {
  const comment = await service.addComment(req.user, req.params.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Comment added successfully', data: comment });
};

const updateComment = async (req, res) => {
  const comment = await service.updateComment(req.user, req.params.id, req.body);
  sendSuccess(res, { message: 'Comment updated successfully', data: comment });
};

const deleteComment = async (req, res) => {
  await service.deleteComment(req.user, req.params.id);
  sendSuccess(res, { message: 'Comment deleted successfully' });
};

module.exports = {
  feed,
  getPost,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
  listComments,
  addComment,
  updateComment,
  deleteComment,
};
