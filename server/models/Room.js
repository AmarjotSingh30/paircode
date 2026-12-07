import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    code: {
      type: String,
      default: '// Welcome to PairCode — start coding together!\n',
    },
    language: {
      type: String,
      default: 'javascript',
      trim: true,
    },
    sessionSummary: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const Room = mongoose.model('Room', roomSchema);

export default Room;