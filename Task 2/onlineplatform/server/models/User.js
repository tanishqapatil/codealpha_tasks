const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
username: { type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 20, match: /^[a-z0-9_]+$/ },
email: { type: String, required: true, unique: true, lowercase: true, trim: true },
passwordHash:{ type: String, required: true },
displayName: { type: String, default: '', trim: true, maxlength: 40 },
bio: { type: String, default: '', trim: true, maxlength: 200 },
avatarUrl: { type: String, default: '' },
bannerUrl: { type: String, default: '' },
}, { timestamps: true });

userSchema.methods.toSafeJSON = function () {
return {
id: this._id.toString(),
username: this.username,
displayName: this.displayName || this.username,
bio: this.bio,
avatarUrl: this.avatarUrl,
bannerUrl: this.bannerUrl,
createdAt: this.createdAt,
};
};

module.exports = mongoose.model('User', userSchema);
