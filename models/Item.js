const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { 
    type: String, 
    required: true,
    enum: ['Tools', 'Electronics', 'Books', 'Sports', 'Home', 'Clothing', 'Other'] 
  },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  availability: { type: Boolean, default: true },
  dailyRate: { type: Number, default: 0 },
  depositAmount: { type: Number, default: 0 },
  images: [{ type: String }],
  condition: { 
    type: String, 
    enum: ['New', 'Like New', 'Good', 'Fair', 'Poor'],
    default: 'Good'
  }
}, { timestamps: true });

module.exports = mongoose.model('Item', ItemSchema);