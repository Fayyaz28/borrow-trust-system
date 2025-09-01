const mongoose = require('mongoose');

const BorrowRequestSchema = new mongoose.Schema({
  item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  borrower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { 
    type: String, 
    enum: ['pending', 'approved', 'rejected', 'completed', 'cancelled'],
    default: 'pending'
  },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  totalCost: { type: Number, default: 0 },
  message: { type: String, default: '' },
  ownerRating: { type: Number, min: 1, max: 5 },
  borrowerRating: { type: Number, min: 1, max: 5 },
  ownerReview: { type: String },
  borrowerReview: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('BorrowRequest', BorrowRequestSchema);