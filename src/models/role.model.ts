import { Schema, type InferSchemaType, type Types } from "mongoose";
import { PERMISSIONS, WILDCARD_PERMISSION } from "@/modules/auth/permissions";
import { defineModel } from "./helpers";

const roleSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: /^[a-z][a-z0-9_]{1,48}$/,
    },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300 },
    permissions: {
      type: [{ type: String, enum: [...PERMISSIONS, WILDCARD_PERMISSION] }],
      default: [],
    },
    /** System roles are created by db:setup and cannot be deleted from the admin UI. */
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "roles" },
);

roleSchema.index({ key: 1 }, { unique: true });

export type Role = InferSchemaType<typeof roleSchema> & { _id: Types.ObjectId };
export const RoleModel = defineModel<Role>("Role", roleSchema);
