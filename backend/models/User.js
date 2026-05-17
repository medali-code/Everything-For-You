const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    nom:      { type: String, required: true, trim: true },
    email:    { type: String, unique: true, required: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "vendeur", "client"],
      default: "client",
    },
    tel:     { type: String, default: null },
    adresse: { type: String, default: null },

    // ── Email OTP login (Gmail flow) ──────────────────────────
    emailLoginCode:      { type: String, default: null },
    emailLoginCodeExpiry:{ type: Date,   default: null },

    // ── Registration email verification ──────────────────────
    emailVerified:       { type: Boolean, default: false },
    emailVerifCode:      { type: String,  default: null },
    emailVerifExpiry:    { type: Date,    default: null },
  },
  { timestamps: true }
);

userSchema.virtual("id").get(function () {
  return this._id.toHexString();
});

userSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.emailLoginCode;
    delete ret.emailLoginCodeExpiry;
    delete ret.emailVerifCode;
    delete ret.emailVerifExpiry;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);