import mongoose from 'mongoose';

const studentProfileSchema = new mongoose.Schema(
  {
    educationLevel: { type: String, trim: true, default: null },
    country: { type: String, trim: true, default: null },
    fieldOfStudy: { type: String, trim: true, default: null },
    gpaOrPercentage: { type: String, trim: true, default: null },
    targetYear: { type: Number, default: null }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    profile: { type: studentProfileSchema, default: () => ({}) }
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    profile: this.profile || {}
  };
};

export const User = mongoose.model('User', userSchema);
