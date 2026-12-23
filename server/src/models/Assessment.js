import mongoose from 'mongoose';
import { decrypt } from '../utils/crypto.js';

const assessmentSchema = new mongoose.Schema({
  recordId: { type: String, unique: true, index: true },
  student: {
    name: { type: String, required: true, index: true },
    nameLower: { type: String, index: true },
    gradeLevel: String,
    dateOfBirth: String,
    gender: String,
    schoolName: String,
  },
  // Sensitive free text is stored AES-256-GCM encrypted (see utils/crypto.js)
  teacherEnc: { name: String, classNamePeriod: String, classTime: String, contact: String },
  commentsEnc: String,
  doctorNotesEnc: String,
  assessmentDate: { type: String, required: true, index: true },
  observationPeriod: { value: Number, unit: String },
  medicationStatus: String,
  language: String,
  responses: { type: Map, of: Number, required: true },
  scores: { type: Map, of: Number },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
}, { timestamps: true });

assessmentSchema.methods.toClient = function () {
  const o = this.toObject({ flattenMaps: true });
  const t = o.teacherEnc || {};
  return {
    id: String(o._id),
    recordId: o.recordId,
    student: o.student,
    teacher: {
      name: decrypt(t.name), classNamePeriod: decrypt(t.classNamePeriod),
      classTime: decrypt(t.classTime), contact: decrypt(t.contact),
    },
    comments: decrypt(o.commentsEnc),
    doctorNotes: decrypt(o.doctorNotesEnc),
    assessmentDate: o.assessmentDate,
    observationPeriod: o.observationPeriod,
    medicationStatus: o.medicationStatus,
    language: o.language,
    responses: o.responses,
    scores: o.scores,
    enteredBy: o.enteredBy,
    reviewedBy: o.reviewedBy,
    reviewedAt: o.reviewedAt,
    createdAt: o.createdAt,
  };
};

export default mongoose.model('Assessment', assessmentSchema);
