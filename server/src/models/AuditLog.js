import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  target: String,
  ip: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

export default mongoose.model('AuditLog', auditSchema);
