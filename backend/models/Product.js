import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['mobiles', 'laptops', 'audio', 'wearables', 'accessories'],
      required: true,
    },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    specs: { type: [String], default: [] },
    description: { type: String, default: '' },
  },
  { versionKey: false }
);

export const Product = mongoose.model('Product', productSchema);
