
import mongoose, { Schema, Document } from 'mongoose';

export interface IPostHistory extends Document {
  pillar: string;
  content: string;
  platform: string;
  timestamp: Date;
}

const PostHistorySchema: Schema = new Schema({
  pillar: { type: String, required: true },
  content: { type: String, required: true },
  platform: { type: String, required: true }, // 'twitter' | 'linkedin'
  timestamp: { type: Date, default: Date.now },
});

// Prevent model overwrite in serverless environment
const PostHistory = mongoose.models.PostHistory || mongoose.model<IPostHistory>('PostHistory', PostHistorySchema);

export default PostHistory;
