const express = require('express');
const controller = require('./community.controller');
const validate = require('../../middleware/validate');
const { authenticate, requireProfile } = require('../../middleware/authenticate');
const {
  createPostSchema,
  updatePostSchema,
  commentSchema,
  postIdParamSchema,
  commentIdParamSchema,
  feedQuerySchema,
  commentsQuerySchema,
} = require('./community.validation');

// Mounted at /posts
const postsRoutes = express.Router();
postsRoutes.use(authenticate, requireProfile);

postsRoutes.get('/', validate({ query: feedQuerySchema }), controller.feed);
postsRoutes.get('/:id', validate({ params: postIdParamSchema }), controller.getPost);
postsRoutes.post('/', validate({ body: createPostSchema }), controller.createPost);
postsRoutes.patch('/:id', validate({ params: postIdParamSchema, body: updatePostSchema }), controller.updatePost);
postsRoutes.delete('/:id', validate({ params: postIdParamSchema }), controller.deletePost);

postsRoutes.post('/:id/like', validate({ params: postIdParamSchema }), controller.toggleLike);
postsRoutes.get(
  '/:id/comments',
  validate({ params: postIdParamSchema, query: commentsQuerySchema }),
  controller.listComments
);
postsRoutes.post('/:id/comments', validate({ params: postIdParamSchema, body: commentSchema }), controller.addComment);

// Mounted at /comments
const commentsRoutes = express.Router();
commentsRoutes.use(authenticate, requireProfile);

commentsRoutes.patch('/:id', validate({ params: commentIdParamSchema, body: commentSchema }), controller.updateComment);
commentsRoutes.delete('/:id', validate({ params: commentIdParamSchema }), controller.deleteComment);

module.exports = { postsRoutes, commentsRoutes };
