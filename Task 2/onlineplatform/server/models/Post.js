const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
text: { type: String, required: true, trim: true, maxlength: 500 },
imageUrl: { type: String, default: '', trim: true },
likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

postSchema.index({ createdAt: -1 });
postSchema.virtual('likeCount').get(function () { return this.likes.length; });

postSchema.methods.toJSON = function (opts = {}) {
return {
id: this._id.toString(),
author: this.author ? (this.author.toSafeJSON ? this.author.toSafeJSON() : this.author) : null,
text: this.text,
imageUrl: this.imageUrl || null,
likeCount: this.likes.length,
likedByMe: opts.currentUserId ? this.likes.some(id => id.toString() === opts.currentUserId.toString()) : false,
commentCount: typeof opts.commentCount === 'number' ? opts.commentCount : 0,
createdAt: this.createdAt,
};
};

module.exports = mongoose.model('Post', postSchema);
