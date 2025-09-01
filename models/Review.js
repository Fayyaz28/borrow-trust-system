const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  borrowRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'BorrowRequest' }
}, { timestamps: true });

module.exports = mongoose.model('Review', ReviewSchema);