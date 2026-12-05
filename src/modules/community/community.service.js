const repository = require('./community.repository');
const ApiError = require('../../utils/ApiError');

const isAdmin = (user) => user.roles.includes('admin');
const isUniqueViolation = (err) => err && err.code === 'P2002';

// Students see posts from their own university, plus posts with no university set.
const universityScope = (user) =>
  user.university_id ? { OR: [{ university_id: user.university_id }, { university_id: null }] } : {};

const shapePost = (post) => {
  const { _count, likes, ...rest } = post;
  return {
    ...rest,
    like_count: _count.likes,
    comment_count: _count.comments,
    liked_by_me: likes.length > 0,
  };
};

const feed = async (user, query, { skip, limit }) => {
  const and = [universityScope(user)];
  if (query.author_id) and.push({ author_id: query.author_id });
  const { items, total } = await repository.findPosts({
    where: { status: 'published', AND: and },
    skip,
    take: limit,
    viewerId: user.id,
  });
  return { items: items.map(shapePost), total };
};

// Returns a post the user is allowed to see. Hidden and removed posts only show to their author and admins.
const getVisiblePost = async (user, id) => {
  const post = await repository.findPostById(id, user.id);
  if (!post) throw new ApiError(404, 'Post not found');
  if (post.status !== 'published' && post.author_id !== user.id && !isAdmin(user)) {
    throw new ApiError(404, 'Post not found');
  }
  return post;
};

// Returns a post the user can interact with (like, comment): it must be published.
const getPublishedPost = async (user, id) => {
  const post = await repository.findPostById(id, user.id);
  if (!post || post.status !== 'published') throw new ApiError(404, 'Post not found');
  return post;
};

const getPost = async (user, id) => shapePost(await getVisiblePost(user, id));

const getOwnedPost = async (user, id) => {
  const post = await repository.findPostById(id, user.id);
  if (!post) throw new ApiError(404, 'Post not found');
  if (post.author_id !== user.id) throw new ApiError(403, 'You can only modify your own posts');
  if (post.status !== 'published') throw new ApiError(403, 'This post has been removed by moderators');
  return post;
};

const createPost = async (user, input) => {
  // author_id and university_id come from the verified user, never the request body.
  const post = await repository.createPost(
    { ...input, author_id: user.id, university_id: user.university_id || null, status: 'published' },
    user.id
  );
  return shapePost(post);
};

const updatePost = async (user, id, input) => {
  await getOwnedPost(user, id);
  return shapePost(await repository.updatePost(id, input, user.id));
};

const deletePost = async (user, id) => {
  const post = await repository.findPostById(id, user.id);
  if (!post) throw new ApiError(404, 'Post not found');
  if (post.author_id !== user.id) throw new ApiError(403, 'You can only delete your own posts');
  await repository.deletePost(id);
};

// One consistent toggle: the first call likes, the next call unlikes.
const toggleLike = async (user, id) => {
  await getPublishedPost(user, id);
  try {
    return await repository.toggleLike(id, user.id);
  } catch (err) {
    // Two taps at the same moment: the other request already added the like.
    if (isUniqueViolation(err)) return { liked: true, like_count: await repository.countLikes(id) };
    throw err;
  }
};

const listComments = async (user, postId, { skip, limit }) => {
  await getVisiblePost(user, postId);
  return repository.findComments({ postId, skip, take: limit });
};

const addComment = async (user, postId, input) => {
  await getPublishedPost(user, postId);
  return repository.createComment({ post_id: postId, author_id: user.id, content: input.content });
};

const getOwnedComment = async (user, id) => {
  const comment = await repository.findCommentById(id);
  if (!comment) throw new ApiError(404, 'Comment not found');
  if (comment.author_id !== user.id) throw new ApiError(403, 'You can only modify your own comments');
  return comment;
};

const updateComment = async (user, id, input) => {
  await getOwnedComment(user, id);
  return repository.updateComment(id, { content: input.content });
};

const deleteComment = async (user, id) => {
  await getOwnedComment(user, id);
  await repository.deleteComment(id);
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
