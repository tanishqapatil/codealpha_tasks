const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
parentComment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null, index: true },
text: { type: String, required: true, trim: true, maxlength: 400 },
likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

commentSchema.index({ post: 1, createdAt: 1 });

commentSchema.methods.toJSON = function (opts = {}) {
return {
id: this._id.toString(),
post: this.post ? this.post.toString() : null,
author: this.author ? (this.author.toSafeJSON ? this.author.toSafeJSON() : this.author) : null,
parentComment: this.parentComment ? this.parentComment.toString() : null,
text: this.text,
likeCount: this.likes.length,
likedByMe: opts.currentUserId ? this.likes.some(id => id.toString() === opts.currentUserId.toString()) : false,
createdAt: this.createdAt,
};
};

module.exports = mongoose.model('Comment', commentSchema);
