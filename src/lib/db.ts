import mongoose from 'mongoose';
export async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (!process.env.MONGODB_URI)
    throw Error('Discussion database not configured');
  await mongoose.connect(process.env.MONGODB_URI);
}
