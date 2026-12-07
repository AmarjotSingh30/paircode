import mongoose from 'mongoose';

const aiInteractionSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    triggeredBy: {
      type: String,
      required: true,
      trim: true,
    },
    actionType: {
      type: String,
      required: true,
      enum: ['Debug', 'Explain', 'Refactor', 'Chat', 'Summary'],
    },
    prompt: {
      type: String,
      required: true,
    },
    response: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const AIInteraction = mongoose.model('AIInteraction', aiInteractionSchema);

export default AIInteraction;