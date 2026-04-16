import mongoose from 'mongoose';
import File from '../models/File.js';
const MONGODB_URI = process.env.MONGODB_URI ||
    (process.env.NODE_ENV === 'test'
        ? 'mongodb://localhost:27017/backend-test'
        : 'mongodb://localhost:27017/backend');
let isConnected = false;
export async function connectToMongoDB() {
    if (isConnected) {
        return;
    }
    try {
        await mongoose.connect(MONGODB_URI);
        isConnected = true;
        console.log('✅ MongoDB connected successfully');
    }
    catch (error) {
        console.error('❌ MongoDB connection error:', error);
        throw error;
    }
}
export { File };
export default mongoose;
